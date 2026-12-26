import { useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { AppShell } from "@/components/shells/AppShell";
import { ReleaseBrowser } from "@/components/reader/Filters";
import { Loading, Retry } from "@/components/reader/UI";
import { useAppStore } from "@/store/useAppStore";
import { usePageTitle } from "@/lib/usePageTitle";
import { useReaderFeed } from "@/lib/reader";
import { isReleaseUuid } from "@/lib/releaseUrls";

export function Saved() {
  usePageTitle("Saved");
  const [params] = useSearchParams();
  if (params.get("tab")?.toLowerCase() === "watchlists") return <Navigate replace to="/watchlists" />;
  return <SavedReleases />;
}

function SavedReleases() {
  // A removed bookmark is undoable until the next visit.
  const [ids] = useState(() => [...useAppStore.getState().savedIds].reverse());
  return <AppShell kind="individual"><Library ids={ids} /></AppShell>;
}

export function Library({ ids, name, listId }: { ids: string[]; name?: string; listId?: string }) {
  // A removal should only remove that row, without replacing the rest with a loader.
  const [initial] = useState(() => new Set(ids));
  const requested = ids.every(id => initial.has(id)) ? [...initial] : ids;
  const feed = useReaderFeed("ids", requested.filter(isReleaseUuid));
  const byId = new Map(feed.releases.map(r => [r.id, r]));
  const rows = ids.flatMap(id => byId.get(id) ?? []);
  return feed.loading ? <Loading /> : feed.error ? <Retry retry={feed.retry} /> :
    <ReleaseBrowser rows={rows} mode={listId ? "watchlist" : "saved"} name={name} listId={listId} />;
}
