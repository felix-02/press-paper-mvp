-- Website forms and privacy. Apply once after 0031, before deploying the functions.
-- A request is also the suppression record until an explicit Get Updates submission.
create table if not exists public.unsubscribe_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email=btrim(email) and length(email) between 3 and 254),
  segment_id text,
  requested_at timestamptz not null default now(),
  status text not null default 'Waiting' check (status in ('Waiting','Done')),
  completed_at timestamptz,
  rejoined_at timestamptz,
  check ((status='Done')=(completed_at is not null))
);
create unique index if not exists one_open_suppression on public.unsubscribe_requests(lower(email))
  where rejoined_at is null;
alter table public.unsubscribe_requests enable row level security;
revoke all on public.unsubscribe_requests from public,anon,authenticated;
grant select on public.unsubscribe_requests to service_role;
alter table public.early_access_subscribers add column if not exists rejoined_at timestamptz;

-- Keep opt-outs and pending removal jobs from 0031. Existing links do not expire.
drop trigger if exists queue_unsubscribe on public.early_access_subscribers;
insert into public.unsubscribe_requests(id,email,segment_id,requested_at,status,completed_at)
select s.id,s.email,s.segment_id,s.unsubscribed_at,
       case when j.sent_at is null then 'Waiting' else 'Done' end,j.sent_at
from public.early_access_subscribers s
left join public.form_mail_jobs j on j.submission_id=s.id and j.audience='unsubscribe'
where s.unsubscribed_at is not null and not exists (
  select 1 from public.unsubscribe_requests r where lower(r.email)=s.email and r.rejoined_at is null
) on conflict do nothing;

create or replace function public.request_unsubscribe(p_token uuid, p_email text, p_segment text)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  address text := lower(btrim(p_email));
  request_id uuid;
  segment text;
begin
  if not exists(select 1 from public.early_access_subscribers where unsubscribe_token=p_token)
    then return null; end if;
  perform pg_advisory_xact_lock(hashtextextended(address,0));
  select id into request_id from public.unsubscribe_requests
    where lower(email)=address and rejoined_at is null;
  if found then return request_id; end if;
  update public.early_access_subscribers set unsubscribed_at=now()
    where email=address returning segment_id into segment;
  insert into public.unsubscribe_requests(email,segment_id)
    values(btrim(p_email),coalesce(segment,p_segment)) returning id into request_id;
  insert into public.form_mail_jobs(kind,submission_id,audience)
    values ('updates',request_id,'unsubscribe');
  return request_id;
end;
$$;

-- Always check suppression before sending list mail, including retried receipts.
create or replace function public.updates_blocked(p_email text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.unsubscribe_requests
    where lower(email)=lower(btrim(p_email)) and rejoined_at is null)
$$;

-- Only the public Get Updates action can lift a previous suppression. Preserve
-- the original link, renew the signup time and issue fresh mail idempotency keys.
create or replace function public.join_updates(p_id uuid, p_email text, p_segment text)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  address text := lower(btrim(p_email));
  old_id uuid;
  suppressed boolean;
begin
  perform pg_advisory_xact_lock(hashtextextended(address,0));
  select id into old_id from public.early_access_subscribers where email=address;
  suppressed := public.updates_blocked(address);
  if old_id is not null and not suppressed then return null; end if;
  if suppressed then
    update public.form_mail_jobs j set sent_at=now(),last_error=null
      from public.unsubscribe_requests r where r.id=j.submission_id and j.audience='unsubscribe'
        and lower(r.email)=address and r.rejoined_at is null and j.sent_at is null;
    update public.unsubscribe_requests set rejoined_at=now()
      where lower(email)=address and rejoined_at is null;
  end if;
  if old_id is null then
    insert into public.early_access_subscribers(id,email,segment_id,rejoined_at)
      values(p_id,address,p_segment,case when suppressed then now() end);
    return p_id;
  end if;
  update public.early_access_subscribers set unsubscribed_at=null,rejoined_at=now(),created_at=now(),
    segment_id=p_segment where id=old_id;
  insert into public.form_mail_jobs(kind,submission_id,audience)
    values ('updates',old_id,'staff'),('updates',old_id,'receipt')
    on conflict(kind,submission_id,audience) do update set
      id=gen_random_uuid(),sent_at=null,last_error=null,last_attempt=null,next_attempt=now();
  return old_id;
end;
$$;

create or replace function public.complete_unsubscribe() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  update public.unsubscribe_requests set status='Done',completed_at=new.sent_at where id=new.submission_id;
  return new;
end;
$$;
drop trigger if exists complete_unsubscribe on public.form_mail_jobs;
create trigger complete_unsubscribe after update of sent_at on public.form_mail_jobs
  for each row when (new.audience='unsubscribe' and old.sent_at is null and new.sent_at is not null)
  execute function public.complete_unsubscribe();
revoke all on function public.complete_unsubscribe() from public,anon,authenticated;

create or replace function public.claim_form_mail(p_submission_id uuid default null)
returns table(job_id uuid,kind text,audience text,payload jsonb)
language sql security definer set search_path='' as $$
  with due as (
    select j.id from public.form_mail_jobs j
    where j.sent_at is null and j.next_attempt<=now()
      and (p_submission_id is null or j.submission_id=p_submission_id)
    order by j.next_attempt,j.audience limit 10 for update skip locked
  ), claimed as (
    update public.form_mail_jobs j set last_attempt=now(),next_attempt=now()+interval '10 minutes'
    from due where j.id=due.id returning j.*
  )
  select c.id,c.kind,c.audience,
    case c.kind
      when 'contact' then (select to_jsonb(m) from public.contact_messages m where m.id=c.submission_id)
      when 'updates' then case when c.audience='unsubscribe' then
        (select jsonb_build_object('email',lower(r.email),'segment_id',r.segment_id,'cancelled',r.rejoined_at is not null)
          from public.unsubscribe_requests r where r.id=c.submission_id)
        else (select to_jsonb(s) from public.early_access_subscribers s where s.id=c.submission_id) end
      else (select to_jsonb(r) from public.institution_requests r where r.id=c.submission_id)
    end
  from claimed c order by c.next_attempt,c.audience
$$;
revoke all on function public.claim_form_mail(uuid) from public, anon, authenticated;
grant execute on function public.claim_form_mail(uuid) to service_role;

-- Aggregate only. Never insert an event per visit, an IP address or a device ID.
create table if not exists public.website_visit_totals (
  visit_day date not null,
  page text not null check (length(page) between 1 and 60),
  referring_site text not null check (length(referring_site)<=253),
  device text not null check (device in ('phone','computer')),
  visits bigint not null default 1,
  primary key(visit_day,page,referring_site,device)
);
create or replace function public.count_website_visit(p_page text,p_site text,p_device text)
returns void language sql security definer set search_path='' as $$
  insert into public.website_visit_totals as v(visit_day,page,referring_site,device)
  values ((now() at time zone 'Europe/London')::date,p_page,p_site,p_device)
  on conflict (visit_day,page,referring_site,device) do update set visits=v.visits+1
$$;

-- The opaque revocation token is never sent to the analytics provider.
create table if not exists public.website_consents (
  visitor_id uuid primary key default gen_random_uuid(),
  revoke_token uuid unique not null default gen_random_uuid(),
  version text not null,
  accepted_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  deletion_requested_at timestamptz
);
alter table public.website_consents enable row level security;
alter table public.website_visit_totals enable row level security;
revoke all on public.website_consents,public.website_visit_totals from public,anon,authenticated;
grant select,insert,update on public.website_consents to service_role;
grant select on public.website_visit_totals to service_role;
revoke all on function public.request_unsubscribe(uuid,text,text), public.updates_blocked(text),
  public.join_updates(uuid,text,text), public.count_website_visit(text,text,text) from public,anon,authenticated;
grant execute on function public.request_unsubscribe(uuid,text,text), public.updates_blocked(text),
  public.join_updates(uuid,text,text), public.count_website_visit(text,text,text) to service_role;
