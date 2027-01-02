-- The institution dashboard filters by slug and reads the follower count.
-- The SELECT policy in 0002 also needs an explicit grant on newer projects.
grant select (slug, followers_count) on table public.institution_stats to authenticated;
