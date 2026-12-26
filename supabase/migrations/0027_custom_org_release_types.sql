-- Keep the active types for Publish. The ordered options also include paused
-- types for the editor and Releases filter. Remember removed platform names so
-- new catalogue entries can still appear without restoring removed ones.
alter table public.org_release_types
  add column if not exists type_options text[],
  add column if not exists removed_types text[] not null default '{}';

create or replace function public.valid_org_type_names(names text[])
returns boolean language sql immutable strict set search_path = pg_catalog as $$
  select coalesce(array_ndims(names), 1) = 1
    and cardinality(names) = count(distinct key)
  from (
    select lower(trim(regexp_replace(name, '[[:space:]]+', ' ', 'g'))) as key
    from unnest(names) as entries(name)
    where length(name) between 1 and 80
  ) normalized
  where key not in ('', 'other', 'all types');
$$;
revoke execute on function public.valid_org_type_names(text[]) from public, anon;
grant execute on function public.valid_org_type_names(text[]) to authenticated;

-- Legacy rows with no ordered list still use the platform catalogue. The
-- existing non-empty check on types and member read policy remain in force.
alter policy org_release_types_owner on public.org_release_types
  with check (
    public.org_role(institution_slug, auth.uid()) = 'owner'
    and public.valid_org_type_names(types)
    and types <@ coalesce(type_options, array(select name from public.platform_release_types))
    and public.valid_org_type_names(removed_types)
    and (
      (type_options is null and cardinality(removed_types) = 0)
      or (
        type_options is not null
        and public.valid_org_type_names(type_options)
        and not (type_options && removed_types)
      )
    )
  );
