import { useState } from "react";
import { Link } from "react-router-dom";
import { Building2, Compass, Plus } from "lucide-react";
import { PageHeader } from "@/components/dashboard/Panels";
import { AppShell } from "@/components/shells/AppShell";
import { useReader } from "@/components/reader/ReaderSession";
import { InstitutionRow, localTo, Suggestions, topicsByOrg } from "@/components/reader/Institutions";
import { Back, Empty, ExploreLink, Loading, Retry } from "@/components/reader/UI";
import { Paged } from "@/components/reader/Feed";
import { Filter, ReleaseBrowser, SearchBox, useFilters } from "@/components/reader/Filters";
import { countLabel, normal, tagsOf, useReaderFeed } from "@/lib/reader";
import { useCategories } from "@/lib/useCategories";
import { usePageTitle } from "@/lib/usePageTitle";
import { useAppStore } from "@/store/useAppStore";

export function Explore() {
  usePageTitle("Explore");
  const { directory, details } = useReader();
  const [initial] = useState(() => useAppStore.getState().followedSlugs);
  const following = useAppStore(s => s.followedSlugs);
  const categories = useCategories();
  const { params, change } = useFilters();
  const feed = useReaderFeed(params.get("q") ? "search" : "explore");
  const category = categories.find(c => normal(c) === normal(params.get("category") ?? ""));
  const topics = topicsByOrg(directory, feed.releases);
  const orgs = directory.filter(org => !initial.has(org.slug));
  const interests = new Set(details.interests.map(normal));
  const local = new Set(directory.filter(org => localTo(org,details)).map(org => org.slug));
  const rows = feed.releases.filter(r => !following.has(r.institutionSlug));
  const byInterest = (r: typeof rows[number]) => tagsOf(r).some(t => interests.has(normal(t)));
  const search = params.get("q");
  const results = search ? feed.releases : category ? rows.filter(r => tagsOf(r).some(t => normal(t) === normal(category))) :
    interests.size ? [...rows.filter(byInterest), ...rows.filter(r => !byInterest(r) && local.has(r.institutionSlug))] : rows;
  return <AppShell kind="individual">
    <PageHeader title="Explore" icon={Compass} actions={!interests.size &&
      <Link to="/profile?edit=interests" className="pp-btn pp-btn-outline"><Plus size={16} />Add Interests</Link>} />
    <div className="rd-pills">{["For You",...categories].map((c,index) => <button key={c} aria-pressed={category ? category === c : !index}
      onClick={() => change("category", index ? [normal(c)] : [], true)}>{c}</button>)}</div>
    {feed.loading ? <Loading /> : feed.error ? <Retry retry={feed.retry} /> : <>
      {!search && <Suggestions orgs={orgs} details={details} topics={topics} category={category} limit={4} />}
      {category && !results.length && !search ? <Empty icon={Compass} title={"No " + category + " Releases Yet"} /> :
        <ReleaseBrowser mode="explore" rows={results} />}
    </>}
  </AppShell>;
}

export function Directory({ following = false }: { following?: boolean }) {
  const title = following ? "Following" : "Institutions to Follow";
  usePageTitle(title);
  const { directory } = useReader();
  const [initial] = useState(() => useAppStore.getState().followedSlugs);
  const { params, change } = useFilters();
  const categories = useCategories();
  const feed = useReaderFeed(following ? "ids" : "explore");
  const search = params.get("q") ?? "";
  const chosen = params.getAll("category").map(normal);
  const topics = topicsByOrg(directory, feed.releases);
  const all = directory.filter(org => initial.has(org.slug) === following);
  const counts = new Map(categories.map(c => [normal(c), all.filter(org => topics.get(org.slug)?.has(normal(c))).length]));
  const rows = all.filter(org => following || (normal(org.name).includes(normal(search)) &&
    (!chosen.length || chosen.some(c => topics.get(org.slug)?.has(c))))).sort((a,b) => a.name.localeCompare(b.name));
  return <AppShell kind="individual">
    <Back to={following ? "/profile" : "/explore" + (chosen.length === 1 ? "?category=" + encodeURIComponent(chosen[0]) : "")} label={following ? "Profile" : "Explore"} />
    <PageHeader title={title} icon={Building2} actions={!following && <span className="rd-count">{countLabel(rows.length,"Institution")}</span>} />
    {!following && <div className="rd-filters rd-directory-filters">
      <SearchBox placeholder="Search institutions..." value={search} set={s => change("q",[s])} />
      <Filter field="category" options={categories} counts={counts} />
    </div>}
    {feed.loading ? <Loading /> : feed.error ? <Retry retry={feed.retry} /> : !rows.length ?
      <Empty icon={Building2} title={following ? "Not Following Anyone Yet" : "No Matching Institutions"}>{following && <ExploreLink />}</Empty> :
      <div className="pp-card rd-rows"><Paged key={params.toString()} step={50} total={rows.length}>
        {limit => rows.slice(0,limit).map(org => <InstitutionRow key={org.slug} institution={org} />)}
      </Paged></div>}
  </AppShell>;
}
