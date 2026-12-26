-- Individual workspace. Existing releases, profile fields and activity history are preserved.
create table if not exists public.release_categories (
  name text primary key check (length(trim(name)) between 1 and 80)
);
insert into public.release_categories(name) values ('Economy'), ('Education'), ('Energy'),
  ('Environment'), ('Government'), ('Health'), ('Infrastructure'), ('Technology')
on conflict do nothing;
alter table public.release_categories enable row level security;
revoke all on public.release_categories from public, anon, authenticated;
grant select on public.release_categories to authenticated;
drop policy if exists category_read on public.release_categories;
create policy category_read on public.release_categories for select to authenticated using (true);

-- These fields are deliberately separate from the public institutional directory.
create table if not exists public.reader_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  birth_year integer check (birth_year between 1000 and 9999),
  place_code text check (place_code ~ '^[0-9]{1,12}$'),
  place_name text check (length(place_name) between 1 and 200),
  profession text check (profession in ('Business & Finance','Construction & Trades','Education',
    'Health & Social Care','Public Services','Retail & Hospitality','Student','Retired',
    'Not Working','Other','Prefer Not to Say')),
  interests text[] not null default '{}',
  check ((place_code is null) = (place_name is null))
);
alter table public.reader_preferences enable row level security;
revoke all on public.reader_preferences from public, anon, authenticated;
grant select, insert, update on public.reader_preferences to authenticated;
drop policy if exists own_preferences on public.reader_preferences;
create policy own_preferences on public.reader_preferences for all to authenticated
  using (user_id = auth.uid() and public.is_account_active(auth.uid()))
  with check (user_id = auth.uid() and public.is_account_active(auth.uid())
    and exists (select 1 from public.profiles where id=auth.uid() and role='individual')
    and interests <@ array(select name from public.release_categories));

create or replace function public.reader_details()
returns table(username text, created_at timestamptz, birth_year integer, place_code text,
  place_name text, profession text, interests text[])
language sql stable security invoker set search_path=public as $$
  select p.username, p.created_at, r.birth_year, r.place_code, r.place_name, r.profession,
    coalesce(r.interests, '{}'::text[])
  from public.profiles p left join public.reader_preferences r on r.user_id=p.id
  where p.id=auth.uid() and p.role='individual' and p.account_status='active'
$$;

-- Validate before writing. Both tables are changed in the same transaction.
create or replace function public.save_reader_details(
  p_name text, p_username text, p_year integer, p_code text, p_place text, p_profession text
) returns void language plpgsql security invoker set search_path=public as $$
begin
  if nullif(trim(p_name),'') is null or length(trim(p_name)) > 80
      or p_year not between extract(year from current_date)-100 and extract(year from current_date)-13
      or (p_username is not null and lower(p_username) !~ '^[a-z0-9_]{3,30}$') then
    raise exception 'Invalid details';
  end if;
  update public.profiles set full_name=trim(p_name), username=lower(p_username)
    where id=auth.uid() and role='individual' and account_status='active';
  if not found then raise exception 'Unavailable'; end if;
  insert into public.reader_preferences(user_id,birth_year,place_code,place_name,profession)
    values(auth.uid(),p_year,p_code,p_place,p_profession)
    on conflict (user_id) do update set birth_year=excluded.birth_year,
      place_code=excluded.place_code, place_name=excluded.place_name, profession=excluded.profession;
end;
$$;

-- Only verified, active public organisations. The public type list never includes owner data.
create or replace function public.reader_directory()
returns table(slug text, name text, website text, location text, description text, category text,
  verified boolean, followers_count bigint, releases_count bigint, avatar_url text, types text[])
language sql stable security definer set search_path=public as $$
  select m.institution_slug, coalesce(nullif(trim(p.institution_name), ''), m.institution_slug),
    p.org_website, p.org_location, p.org_description, nullif(trim(p.org_category), ''), true,
    coalesce((select s.followers_count::bigint from public.institution_stats s where s.slug=m.institution_slug),0),
    (select count(*) from public.releases r where r.institution_slug=m.institution_slug
      and r.status='Published' and r.moderation_status='active'), p.avatar_url, t.types
  from public.org_members m join public.profiles p on p.id=m.user_id
  left join public.org_release_types t on t.institution_slug=m.institution_slug
  where m.role='owner' and m.status='active' and p.role='institution'
    and p.institution_slug=m.institution_slug and p.verification_status='verified'
    and p.account_status='active' and public.is_account_active(auth.uid())
  order by lower(p.institution_name), m.institution_slug
$$;

alter table public.watchlists add column if not exists last_used_at timestamptz;
-- Keep any pre-existing long or duplicate names intact until explicitly renamed.
create or replace function public.check_reader_watchlist()
returns trigger language plpgsql security invoker set search_path=public as $$
begin
  if tg_op='UPDATE' and new.name=old.name then return new; end if;
  new.name := trim(new.name);
  if length(new.name) not between 1 and 40 then raise exception 'Invalid name'; end if;
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));
  if exists(select 1 from public.watchlists w where w.user_id=new.user_id
      and lower(trim(w.name))=lower(new.name) and w.id<>new.id) then
    raise exception 'Duplicate watchlist' using errcode='23505';
  end if;
  new.last_used_at := now();
  return new;
end;
$$;
drop trigger if exists reader_watchlist_name on public.watchlists;
create trigger reader_watchlist_name before insert or update of name on public.watchlists
  for each row execute function public.check_reader_watchlist();

create or replace function public.touch_watchlist(list_id uuid)
returns void language sql security invoker set search_path=public as $$
  update public.watchlists set last_used_at=now() where id=list_id and user_id=auth.uid()
$$;

create or replace function public.reader_watchlist_used()
returns trigger language plpgsql security invoker set search_path=public as $$
begin
  perform public.touch_watchlist(case when tg_op='DELETE' then old.watchlist_id else new.watchlist_id end);
  return null;
end;
$$;
drop trigger if exists reader_item_used on public.watchlist_items;
create trigger reader_item_used after insert or delete on public.watchlist_items
  for each row execute function public.reader_watchlist_used();

create or replace function public.reader_watchlists()
returns table(id uuid, name text, items text[])
language sql stable security invoker set search_path=public as $$
  select w.id,w.name,coalesce(array_agg(i.release_id order by i.created_at desc, i.release_id)
    filter(where i.release_id is not null),'{}'::text[])
  from public.watchlists w left join public.watchlist_items i
    on i.watchlist_id=w.id and public.is_public_release_id(i.release_id)
  where w.user_id=auth.uid() group by w.id
  order by greatest(w.last_used_at,w.created_at,max(i.created_at)) desc, w.id
$$;

create or replace function public.create_reader_watchlist(list_name text, initial_release text default null)
returns uuid language plpgsql security invoker set search_path=public as $$
declare created uuid;
begin
  insert into public.watchlists(user_id,name) values(auth.uid(),list_name) returning id into created;
  if initial_release is not null then
    insert into public.watchlist_items(watchlist_id,release_id) values(created,initial_release);
  end if;
  return created;
end;
$$;

revoke execute on function public.reader_details(), public.reader_directory(), public.reader_watchlists(),
  public.save_reader_details(text,text,integer,text,text,text), public.touch_watchlist(uuid),
  public.create_reader_watchlist(text,text), public.check_reader_watchlist(), public.reader_watchlist_used()
  from public, anon;
grant execute on function public.reader_details(), public.reader_directory(), public.reader_watchlists(),
  public.save_reader_details(text,text,integer,text,text,text), public.touch_watchlist(uuid),
  public.create_reader_watchlist(text,text) to authenticated;

-- Optional Ask AI service. No trigger or provider call runs on the publishing path.
-- A trusted worker can prepare each public version once and cache the result.
create table if not exists public.reader_ai_material (
  release_id uuid primary key references public.releases(id) on delete cascade,
  source_version timestamptz not null,
  documents jsonb not null default '[]' check(jsonb_typeof(documents)='array'),
  transcripts jsonb not null default '[]' check(jsonb_typeof(transcripts)='array'),
  summary text[] not null default '{}',
  suggestions text[] not null default '{}'
);
alter table public.reader_ai_material enable row level security;
revoke all on public.reader_ai_material from public,anon,authenticated;
grant select,insert,update on public.reader_ai_material to service_role;

create or replace view public.reader_ai_pending as
  select r.id, greatest(r.created_at,r.published_at,r.last_edited_at) as source_version,
    r.heading,r.subheading,r.body,r.extras
  from public.release_details r left join public.reader_ai_material a on a.release_id=r.id
  where r.status='Published' and r.moderation_status='active' and r.institution_verified
    and a.source_version is distinct from greatest(r.created_at,r.published_at,r.last_edited_at);
revoke all on public.reader_ai_pending from public,anon,authenticated;
grant select on public.reader_ai_pending to service_role;

create table if not exists public.reader_ai_daily (
  user_id uuid primary key references auth.users(id) on delete cascade,
  day date not null,
  used integer not null
);
alter table public.reader_ai_daily enable row level security;
revoke all on public.reader_ai_daily from public,anon,authenticated;

-- Only the caller's own counter is used. The caller cannot supply the limit.
create or replace function public.reader_ai_context(release_id uuid, ask boolean)
returns table(summary text[], suggestions text[], source_version timestamptz, allowed boolean)
language plpgsql security definer set search_path=public as $$
declare
  today date := (now() at time zone 'Europe/London')::date;
  daily_limit integer := coalesce(nullif(current_setting('app.reader_questions_per_day',true),'')::integer,30);
begin
  if not exists (select 1 from public.profiles where id=auth.uid() and role='individual' and account_status='active')
    then return; end if;
  select a.summary,a.suggestions,a.source_version into summary,suggestions,source_version
    from public.reader_ai_material a join public.release_details r on r.id=a.release_id
    where r.id=$1 and r.status='Published' and r.moderation_status='active' and r.institution_verified
      and a.source_version=greatest(r.created_at,r.published_at,r.last_edited_at);
  if not found then return; end if;
  allowed := true;
  if ask then
    insert into public.reader_ai_daily as d(user_id,day,used)
      select auth.uid(),today,1 where daily_limit>0
      on conflict(user_id) do update set day=today,used=case when d.day=today then d.used+1 else 1 end
      where d.day<>today or d.used<daily_limit;
    allowed := found;
  end if;
  return next;
end;
$$;
revoke all on function public.reader_ai_context(uuid,boolean) from public,anon;
grant execute on function public.reader_ai_context(uuid,boolean) to authenticated;
