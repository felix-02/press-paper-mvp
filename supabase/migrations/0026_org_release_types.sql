-- A missing preference means the organisation uses the full platform catalogue.
-- These choices configure the publisher. They never change existing releases.
create table if not exists public.org_release_types (
  institution_slug text primary key,
  types text[] not null check (cardinality(types) > 0 and array_ndims(types) = 1)
);

alter table public.org_release_types enable row level security;
revoke all on public.org_release_types from public, anon, authenticated;
grant select, insert, update on public.org_release_types to authenticated;

drop policy if exists org_release_types_read on public.org_release_types;
create policy org_release_types_read on public.org_release_types
  for select to authenticated
  using (public.is_org_member(institution_slug, auth.uid()));

drop policy if exists org_release_types_owner on public.org_release_types;
create policy org_release_types_owner on public.org_release_types
  for all to authenticated
  using (public.org_role(institution_slug, auth.uid()) = 'owner')
  with check (
    public.org_role(institution_slug, auth.uid()) = 'owner'
    and types <@ array(
      select name from public.platform_release_types
      where lower(name) not in ('other', 'all types')
    )
  );
