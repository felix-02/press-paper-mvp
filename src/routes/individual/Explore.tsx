import { useState } from "react";
import { Link } from "react-router-dom";
import { Building2, Compass, Plus, ChevronRight, SearchX } from "lucide-react";
import { PageHeader } from "@/components/dashboard/Panels";
import { AppShell } from "@/components/shells/AppShell";
import { useReader } from "@/components/reader/ReaderSession";
import { InstitutionRow, Suggestions, topicsByOrg } from "@/components/reader/Institutions";
import { Back, Empty, ExploreLink, Loading, Retry } from "@/components/reader/UI";
import { Paged } from "@/components/reader/Feed";
import { Filter, ReleaseBrowser, SearchBox, useFilters } from "@/components/reader/Filters";
import { countLabel, normal, tagsOf, useReaderFeed } from "@/lib/reader";
import { categoryCounts } from "@/lib/readerFilters";
import { groups, parentOf, topGroups, topicId, topicLink, topicMatches, topicName } from "@/lib/useCategories";
import { usePageTitle } from "@/lib/usePageTitle";
import { useAppStore } from "@/store/useAppStore";

export function Explore() {
  usePageTitle("Explore");
  const { directory, details } = useReader();
  const [initial] = useState(() => useAppStore.getState().followedSlugs);
  const following = useAppStore(s => s.followedSlugs);
  const { params, change } = useFilters();
  const feed = useReaderFeed(params.get("q") ? "search" : "explore");
  const id = topicId(params.get("category") ?? "");
  const group = parentOf(id);
  const category = group ? id : undefined;
  const tabs = topGroups(details.interests);
  if (group && !tabs.includes(group.id)) tabs.push(group.id);
  const topics = topicsByOrg(directory, feed.releases);
  const orgs = directory.filter(org => !initial.has(org.slug));
  const { interests } = details;
  const rows = category ? feed.releases : feed.releases.filter(r => !following.has(r.institutionSlug));
  const search = params.get("q");
  const selected = category ? [category] : interests;
  const results = search ? feed.releases : !selected.length ? rows :
    rows.filter(r => tagsOf(r).some(tag => selected.some(t => topicMatches(t,tag))));
  const choose = (id:string) => change("category",[id],true);
  return <AppShell kind="individual">
    <PageHeader title="Explore" icon={Compass} actions={!interests.length &&
      <Link to="/profile?edit=interests" className="pp-btn pp-btn-outline"><Plus size={16} />Add Interests</Link>} />
    <div className="rd-pills rd-main-topics">
      <button aria-pressed={!group} onClick={() => choose("")}>For You</button>
      {tabs.map(c => <button key={c} aria-pressed={group?.id === c} onClick={() => choose(c)}>{topicName(c)}</button>)}
      <Link to="/explore/categories">All Categories <ChevronRight size={15} /></Link>
    </div>
    {group && <div className="rd-pills rd-sub-topics">
      {[group,...group.items].map(c => <button key={c.id} aria-pressed={id === c.id} onClick={() => choose(c.id)}>
        {c === group && "All "}{c.name}</button>)}
    </div>}
    {feed.loading ? <Loading /> : feed.error ? <Retry retry={feed.retry} /> : <>
      {!search && <Suggestions orgs={orgs} details={details} topics={topics} category={category} limit={4} />}
      {category && !results.length && !search ? <Empty icon={Compass} title="No Releases Yet" /> :
        <ReleaseBrowser mode="explore" rows={results} />}
    </>}
  </AppShell>;
}

export function AllCategories() {
  usePageTitle("All Categories");
  const [query,setQuery] = useState("");
  const matches = (name:string) => normal(name).includes(normal(query));
  const results = groups.map(g => ({...g,items:g.items.filter(t => matches(t.name))}))
    .filter(g => matches(g.name) || g.items.length);
  return <AppShell kind="individual">
    <Back label="Explore" to={window.history.state?.idx > 0 ? undefined : "/explore"} />
    <PageHeader icon={Compass} title="All Categories" />
    <div className="rd-index-search"><SearchBox value={query} set={setQuery} placeholder="Search categories..." /></div>
    {results.length ? <div className="rd-topic-index">{results.map(g => <section key={g.id} className="pp-card">
      <h2><Link to={topicLink(g.id)}>{g.name}</Link></h2>
      {g.items.map(t => <Link key={t.id} to={topicLink(t.id)}>{t.name}</Link>)}
    </section>)}</div> : <Empty title="No Matching Categories" icon={SearchX} />}
  </AppShell>;
}

export function Directory({ following = false }: { following?: boolean }) {
  const title = following ? "Following" : "Institutions to Follow";
  usePageTitle(title);
  const { directory } = useReader();
  const [initial] = useState(() => useAppStore.getState().followedSlugs);
  const { params, change } = useFilters();
  const feed = useReaderFeed(following ? "ids" : "explore");
  const search = params.get("q") ?? "";
  const chosen = params.getAll("category").map(topicId);
  const topics = topicsByOrg(directory, feed.releases);
  const all = directory.filter(org => initial.has(org.slug) === following);
  const counts = categoryCounts(all.map(org => topics.get(org.slug) ?? []));
  const rows = all.filter(org => following || (normal(org.name).includes(normal(search)) &&
    (!chosen.length || chosen.some(c => [...topics.get(org.slug) ?? []].some(t => topicMatches(c,t)))))).sort((a,b) => a.name.localeCompare(b.name));
  return <AppShell kind="individual">
    <Back to={following ? "/profile" : "/explore" + (chosen.length === 1 ? "?category=" + encodeURIComponent(chosen[0]) : "")} label={following ? "Profile" : "Explore"} />
    <PageHeader title={title} icon={Building2} actions={!following && <span className="rd-count">{countLabel(rows.length,"Institution")}</span>} />
    {!following && <div className="rd-filters rd-directory-filters">
      <SearchBox placeholder="Search institutions..." value={search} set={s => change("q",[s])} />
      <Filter field="category" counts={counts} />
    </div>}
    {feed.loading ? <Loading /> : feed.error ? <Retry retry={feed.retry} /> : !rows.length ?
      <Empty icon={Building2} title={following ? "Not Following Anyone Yet" : "No Matching Institutions"}>{following && <ExploreLink />}</Empty> :
      <div className="pp-card rd-rows"><Paged key={params.toString()} step={50} total={rows.length}>
        {limit => rows.slice(0,limit).map(org => <InstitutionRow key={org.slug} institution={org} />)}
      </Paged></div>}
  </AppShell>;
}
