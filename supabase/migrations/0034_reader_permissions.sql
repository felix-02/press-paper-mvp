-- Reader tables created before explicit Data API grants became necessary.
-- Existing RLS policies still enforce ownership, account status and visibility.
grant select, insert (user_id, release_id), delete
  on table public.saved_releases to authenticated;
grant select, insert (follower, institution_slug), delete
  on table public.follows to authenticated;

-- The watchlist RPCs run with the caller's privileges. touch_watchlist updates last_used_at.
grant select, insert (user_id, name), update (name, last_used_at), delete
  on table public.watchlists to authenticated;
grant select, insert (watchlist_id, release_id), delete
  on table public.watchlist_items to authenticated;

-- The comment thread reads the full row. Deletion was granted in 0018.
grant select, insert (release_id, author, author_name, body, parent_id)
  on table public.comments to authenticated;
