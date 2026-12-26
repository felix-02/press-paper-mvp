import { useState } from "react";
import { House } from "lucide-react";
import { PageHeader } from "@/components/dashboard/Panels";
import { AppShell } from "@/components/shells/AppShell";
import { Feed } from "@/components/reader/Feed";
import { useReader } from "@/components/reader/ReaderSession";
import { Suggestions, topicsByOrg } from "@/components/reader/Institutions";
import { ExploreLink, Loading, Retry } from "@/components/reader/UI";
import { useRealtimeReleases } from "@/lib/useRealtimeReleases";
import { newest, useReaderFeed } from "@/lib/reader";
import { usePageTitle } from "@/lib/usePageTitle";
import { useAppStore } from "@/store/useAppStore";

export function Home() {
  usePageTitle("Home");
  const { directory, details } = useReader();
  const followed = useAppStore(s => s.followedSlugs);
  const [discover] = useState(() => !directory.some(org => followed.has(org.slug)));
  const feed = useReaderFeed(discover ? "explore" : "following", discover ? [] : [...followed]);
  const { buffered } = useRealtimeReleases({
    enabled: !discover, ready: !!feed.data, visibleIds: new Set(feed.releases.map(r => r.id)),
  });
  const releases = [...buffered, ...feed.releases].filter(r => followed.has(r.institutionSlug)).sort(newest);
  return <AppShell kind="individual">
    <PageHeader title="Home" icon={House} />
    {feed.loading ? <Loading /> : feed.error ? <Retry retry={feed.retry} /> : discover ?
      <Suggestions orgs={directory} details={details} topics={topicsByOrg(directory,feed.releases)} limit={8} /> :
      <Feed indexed releases={releases} large
        end={<div className="rd-end">You’re Up to Date<ExploreLink /></div>} />}
  </AppShell>;
}
