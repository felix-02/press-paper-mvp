import { topicId, topicMatches } from "@/lib/useCategories";
import { useReader } from "./ReaderSession";
import { Link } from "react-router-dom";
import { InstitutionMark } from "@/components/brand/InstitutionMark";
import { Verified } from "@/components/primitives/Bits";
import { useAppStore } from "@/store/useAppStore";
import type { Institution } from "@/types";
import type { Organisation, ReaderDetails } from "./ReaderSession";
import { normal, tagsOf } from "@/lib/reader";
import type { Release } from "@/types";

export function Follow({ slug }: { slug: string }) {
  const following = useAppStore(s => s.followedSlugs.has(slug));
  const toggle = useAppStore(s => s.toggleFollow);
  if (!useReader()) return <button className="pp-btn pp-btn-outline rd-follow" aria-disabled="true">Follow</button>;
  return <button className="pp-btn pp-btn-outline rd-follow" aria-pressed={following}
    onClick={() => toggle(slug)}>{following ? "Following" : "Follow"}</button>;
}

export function InstitutionRow({ institution: org, tile = false }: { institution: Institution; tile?: boolean }) {
  return <div className={tile ? "rd-org-tile pp-card" : "rd-org-row"}>
    <Link to={"/institution/" + org.slug}>
      <InstitutionMark institution={org} size={tile ? 54 : 40} />
      <div><strong>{org.name} {org.verified && <Verified size={14} />}</strong><span>{org.category}</span></div>
    </Link>
    <Follow slug={org.slug} />
  </div>;
}

export function localTo(org: Institution | undefined, details: ReaderDetails) {
  const city = details.place_name?.split(",")[0];
  return !!city && normal(org?.location?.split(",")[0] ?? "") === normal(city);
}
export function topicsByOrg(directory: Organisation[], releases: Release[]) {
  const map = new Map(directory.map(org => [org.slug, new Set<string>()]));
  for (const release of releases) {
    for (const tag of tagsOf(release)) map.get(release.institutionSlug)?.add(topicId(tag));
  }
  return map;
}

export function Suggestions({ orgs, details, topics, category, limit }: {
  orgs: Organisation[]; details: ReaderDetails; topics: Map<string, Set<string>>; category?: string; limit: number;
}) {
  const matches = (org:Organisation, id:string) => [...topics.get(org.slug) ?? []].some(tag => topicMatches(id,tag));
  const rank = (org: Organisation) => category ? 0 : details.interests.some(c => matches(org,c)) ? 2 : Number(localTo(org, details));
  const picks = orgs.filter(org => !category || matches(org,category))
    .sort((a,b) => rank(b) - rank(a) || b.followersCount - a.followersCount || a.name.localeCompare(b.name)).slice(0, limit);
  if (!picks.length) return null;
  return <section className="rd-suggestions">
    <div className="rd-between"><h2>Institutions to Follow</h2>
      <Link className="pp-btn pp-btn-outline" to={"/explore/institutions" + (category ? "?category=" + encodeURIComponent(normal(category)) : "")}>See All</Link>
    </div>
    <div className="rd-tiles">{picks.map(org => <InstitutionRow key={org.slug} institution={org} tile />)}</div>
  </section>;
}
