-- Public request forms are separate from authentication. The service key
-- is only used by the server. No application account can read the inbox.
create table if not exists public.institution_requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('account','brochure')),
  institution text not null check (length(trim(institution)) between 1 and 254),
  category text not null,
  website text,
  name text not null check (length(trim(name)) between 1 and 254),
  email text not null,
  created_at timestamptz not null default now(),
  notified_at timestamptz,
  last_attempt timestamptz,
  check ((kind='account' and website is not null) or (kind='brochure' and website is null))
);
create index if not exists pending_request_emails on public.institution_requests (last_attempt nulls first) where notified_at is null;
alter table public.institution_requests enable row level security;
revoke all on public.institution_requests from public,anon,authenticated;
grant insert,select,update on public.institution_requests to service_role;

create table if not exists public.request_limits (
  visitor text primary key,
  start_time timestamptz not null,
  attempts int not null
);
alter table public.request_limits enable row level security;
revoke all on public.request_limits from public,anon,authenticated;

create or replace function public.allow_public_request(visitor_key text) returns boolean
language plpgsql security definer set search_path='' as $$
declare
  allowed boolean;
begin
  delete from public.request_limits where start_time < now()-interval '15 minutes';
  insert into public.request_limits as limits (visitor,start_time,attempts) values(visitor_key,now(),1)
    on conflict(visitor) do update set attempts=limits.attempts+1 where limits.attempts<8
    returning true into allowed;
  return coalesce(allowed,false);
end;
$$;
revoke all on function public.allow_public_request(text) from public,anon,authenticated;
grant execute on function public.allow_public_request(text) to service_role;

-- Keep Supabase email signups enabled for invited accounts only. Authorisation
-- still happens through the normal confirmed-email acceptance functions.
create or replace function public.require_signup_invitation() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  token_digest text;
begin
  -- Preserve the privileged, SQL-only bootstrap_accounts script.
  if current_setting('role',true)='postgres'
    or (session_user in ('postgres','supabase_admin') and current_setting('role',true)='none') then
    return new;
  end if;
  token_digest := encode(sha256(convert_to(new.raw_user_meta_data->>'invite_token','UTF8')),'hex');
  new.raw_user_meta_data := new.raw_user_meta_data - 'invite_token';
  if not exists (
    select 1 from public.platform_invites i where i.token_hash=token_digest
      and i.consumed_at is null and i.expires_at>now() and lower(i.email)=lower(new.email)
    union all
    select 1 from public.org_invites i where i.token_hash=token_digest
      and i.status='pending' and i.consumed_at is null and i.expires_at>now() and lower(i.email)=lower(new.email)
  ) then
    raise exception 'A valid invitation is required.' using errcode='42501';
  end if;
  return new;
end;
$$;
revoke all on function public.require_signup_invitation() from public,anon,authenticated;
drop trigger if exists presspaper_signup_guard on auth.users;
create trigger presspaper_signup_guard before insert on auth.users
  for each row execute function public.require_signup_invitation();
