import { useState, type ReactNode } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { Globe, MapPin, Tag } from "lucide-react";
import { AppShell } from "@/components/shells/AppShell";
import { InstitutionMark } from "@/components/brand/InstitutionMark";
import { DetailRows } from "@/components/common/DetailRows";
import { Verified } from "@/components/primitives/Bits";
import { Tabs } from "@/components/primitives/Tabs";
import { Back, Loading, Retry } from "@/components/reader/UI";
import { useReader } from "@/components/reader/ReaderSession";
import { Follow } from "@/components/reader/Institutions";
import { ReleaseBrowser } from "@/components/reader/Filters";
import { useReaderFeed } from "@/lib/reader";
import { usePageTitle } from "@/lib/usePageTitle";
import { useAppStore } from "@/store/useAppStore";
import { externalUrlLabel, safeExternalUrl } from "@/lib/externalUrl";

export function ReaderInstitution() {
  const { slug = "" } = useParams();
  const { directory } = useReader();
  const institution = directory.find(org => org.slug === slug);
  const followed = useAppStore(s => s.followedSlugs.has(slug));
  const [initial] = useState(followed);
  const feed = useReaderFeed("organisation",[slug]);
  const [params,set] = useSearchParams();
  const about = params.get("tab")?.toLowerCase() === "about";
  usePageTitle(institution?.name ?? "Institution");
  if (!institution) return <AppShell kind="individual"><Back /><Retry retry={() => window.location.reload()} /></AppShell>;
  const website = safeExternalUrl(institution.website);
  const followers = Math.max(0,institution.followersCount + Number(followed) - Number(initial));
  const releases = feed.loading || feed.error ? institution.releasesCount : feed.releases.length;
  const rows: [string,ReactNode][] = [
    ["Description",institution.description],["Category",institution.category],["Headquarters",institution.location],
    ["Website", website && <a href={website} target="_blank" rel="noopener noreferrer">{institution.website}</a>],
  ];
  return <AppShell kind="individual">
    <Back />
    <section className="pp-card pp-org-profile-summary rd-summary">
          <InstitutionMark institution={institution} size={96} shape="square" />
          <div className="pp-org-profile-identity">
            <div className="pp-org-profile-name">
              <h2>{institution.name}</h2>
              {institution.verified && <Verified size={19} />}
            </div>
            <div className="pp-org-profile-facts">
              {institution.category && <span><Tag size={14} aria-hidden="true" />{institution.category}</span>}
              {institution.location && <span><MapPin size={14} aria-hidden="true" />{institution.location}</span>}
              {website && (
                <a href={website} target="_blank" rel="noopener noreferrer">
                  <Globe size={14} aria-hidden="true" />{externalUrlLabel(website)}
                </a>
              )}
            </div>
        <div className="pp-org-profile-logo-action"><Follow slug={slug} /></div>
      </div>
      <div className="rd-counts">
        <div><strong>{followers}</strong>{followers === 1 ? "Follower" : "Followers"}</div>
        <div><strong>{releases}</strong>{releases === 1 ? "Release" : "Releases"}</div>
      </div>
    </section>
    <Tabs tabs={["Releases","About"]} active={about ? "About" : "Releases"} onChange={tab => {
      const next = new URLSearchParams(params);
      if (tab === "About") next.set("tab","about"); else next.delete("tab");
      set(next,{replace:true});
    }} style={{ marginBottom: 18 }} />
    {about ? <div className="pp-card rd-about">
      <DetailRows className="pp-org-profile-details" rows={rows.filter(([,value]) => value)} />
    </div> : feed.loading ? <Loading /> : feed.error ? <Retry retry={feed.retry} /> :
      <ReleaseBrowser rows={feed.releases} mode="institution" name={institution.name} types={institution.types} />}
  </AppShell>;
}
