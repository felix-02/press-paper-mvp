-- Run after 0030. Existing release reactions and activity history are retained.
revoke all on table public.release_reactions from public, anon, authenticated;
revoke execute on function public.release_reaction_counts(uuid) from public, anon, authenticated;

-- Filter before paginating. Preserve both RPC result shapes for older clients.
create or replace function public.get_my_activity(
  p_limit integer default 31,
  p_before_at timestamptz default null,
  p_before_id uuid default null
)
returns table (
  id uuid, event_type text, target_type text, target_id text, created_at timestamptz,
  release_id text, watchlist_id text, page_path text, reaction text
)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.event_type, e.target_type, e.target_id, e.created_at,
         case when e.target_type in ('release', 'watchlist_item') then e.target_id
              when e.target_type = 'comment' then e.metadata ->> 'release_id' end,
         case when e.target_type = 'watchlist' then e.target_id
              when e.target_type = 'watchlist_item' then e.metadata ->> 'watchlist_id' end,
         case when e.event_type = 'page_viewed' then e.metadata ->> 'path' end,
         null::text
  from public.user_activity_events e
  where e.actor_id = (select auth.uid()) and (select public.is_account_active(auth.uid()))
    and e.event_type not like 'reaction.%'
    and (p_before_at is null or (e.created_at, e.id) < (p_before_at, p_before_id))
    -- Comment posts also have a transactional event. Release row updates include
    -- automatic view and comment counters, so use the named publishing events.
    and e.event_type not in ('comment_posted', 'release.update')
  order by e.created_at desc, e.id desc
  limit least(greatest(coalesce(p_limit, 31), 1), 100);
$$;

create or replace function public.admin_list_activity(
  p_limit integer default 200,
  p_offset integer default 0
)
returns table(
  event_id uuid,
  actor_id uuid,
  actor_email text,
  actor_name text,
  actor_role text,
  event_type text,
  target_type text,
  target_id text,
  metadata jsonb,
  created_at timestamptz
)
language plpgsql
security definer
stable
set search_path = public
as $$
begin
  perform public.require_platform_admin();
  return query
    select e.id, e.actor_id, u.email::text, p.full_name, p.role,
           e.event_type, e.target_type, e.target_id, e.metadata, e.created_at
    from public.user_activity_events e
    left join public.profiles p on p.id = e.actor_id
    left join auth.users u on u.id = e.actor_id
    where e.event_type not like 'reaction.%'
    order by e.created_at desc
    limit least(greatest(coalesce(p_limit, 200), 1), 500)
    offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

-- Readers need the ordered profile options, including paused ones. Keep the
-- editor table private and use the directory's existing visibility rules.
create or replace function public.reader_release_types(p_slug text) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('type_options',t.type_options,'types',t.types,'removed_types',t.removed_types)
  from public.org_release_types t where t.institution_slug=p_slug
    and exists(select 1 from public.reader_directory() d where d.slug=p_slug)
$$;
revoke all on function public.reader_release_types(text) from public, anon;
grant execute on function public.reader_release_types(text) to authenticated;

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  -- The former random generator used 1000 through 9999 and kept no ledger.
  -- Reserve those codes permanently. Padding must never truncate a longer code.
  serial_number bigint generated always as identity (minvalue 0 start with 0),
  reference text generated always as ('PP-' || case when serial_number < 1000
    then lpad(serial_number::text,4,'0') else (serial_number+9000)::text end) stored unique,
  origin text not null check (origin in ('website','individual','institution')),
  name text not null,
  email text not null,
  subject text,
  message text not null check (length(message) between 1 and 5000),
  created_at timestamptz not null default now()
);

create table if not exists public.early_access_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email=lower(email)),
  segment_id text,
  unsubscribe_token uuid unique not null default gen_random_uuid(),
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now()
);

-- One durable job per recipient. Keep personal data in the original record.
create table if not exists public.form_mail_jobs (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('contact','updates','account','brochure')),
  submission_id uuid not null,
  audience text not null check (audience in ('receipt','staff','unsubscribe')),
  next_attempt timestamptz not null default now(),
  last_attempt timestamptz,
  sent_at timestamptz,
  last_error text,
  unique(kind,submission_id,audience)
);
create index if not exists pending_form_mail on public.form_mail_jobs(next_attempt) where sent_at is null;
alter table public.contact_messages enable row level security;
alter table public.early_access_subscribers enable row level security;
alter table public.form_mail_jobs enable row level security;
revoke all on public.contact_messages, public.early_access_subscribers, public.form_mail_jobs
  from public, anon, authenticated;
revoke all on sequence public.contact_messages_serial_number_seq from public, anon, authenticated;
grant usage on sequence public.contact_messages_serial_number_seq to service_role;
grant select, insert on public.contact_messages, public.early_access_subscribers to service_role;
grant update (unsubscribed_at) on public.early_access_subscribers to service_role;
grant select, update on public.form_mail_jobs to service_role;

create or replace function public.queue_form_mail() returns trigger
language plpgsql security definer set search_path='' as $$
declare form_kind text := tg_argv[0];
begin
  if tg_op='UPDATE' then
    insert into public.form_mail_jobs(kind,submission_id,audience)
      values ('updates',new.id,'unsubscribe') on conflict do nothing;
  else
    if tg_table_name='institution_requests' then form_kind := new.kind; end if;
    insert into public.form_mail_jobs(kind,submission_id,audience)
      values (form_kind,new.id,'receipt'), (form_kind,new.id,'staff');
  end if;
  return new;
end;
$$;
revoke all on function public.queue_form_mail() from public, anon, authenticated;

drop trigger if exists queue_form_mail on public.contact_messages;
create trigger queue_form_mail after insert on public.contact_messages
  for each row execute function public.queue_form_mail('contact');
drop trigger if exists queue_form_mail on public.institution_requests;
create trigger queue_form_mail after insert on public.institution_requests
  for each row execute function public.queue_form_mail();
drop trigger if exists queue_form_mail on public.early_access_subscribers;
create trigger queue_form_mail after insert on public.early_access_subscribers
  for each row execute function public.queue_form_mail('updates');
drop trigger if exists queue_unsubscribe on public.early_access_subscribers;
create trigger queue_unsubscribe after update of unsubscribed_at on public.early_access_subscribers
  for each row when (old.unsubscribed_at is null and new.unsubscribed_at is not null)
  execute function public.queue_form_mail('updates');

-- Continue the previous retry queue without sending historical confirmations.
insert into public.form_mail_jobs(kind,submission_id,audience)
  select kind,id,'staff' from public.institution_requests where notified_at is null
  on conflict do nothing;

-- Lease a batch atomically so an overlapping cron and POST never pick up the
-- same mail. An interrupted worker releases its lease automatically.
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
      when 'updates' then (select to_jsonb(s) from public.early_access_subscribers s where s.id=c.submission_id)
      else (select to_jsonb(r) from public.institution_requests r where r.id=c.submission_id)
    end
  from claimed c order by c.next_attempt,c.audience
$$;
revoke all on function public.claim_form_mail(uuid) from public, anon, authenticated;
grant execute on function public.claim_form_mail(uuid) to service_role;
