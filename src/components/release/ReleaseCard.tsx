import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bookmark, Plus, Eye, FileText, MessageCircleQuestion, MessageSquare, Music, Sparkles, Trash2 } from "lucide-react";
import { InstitutionMark } from "@/components/brand/InstitutionMark";
import { Verified } from "@/components/primitives/Bits";
import { WatchlistButton } from "@/components/reader/Watchlists";
import { useReader } from "@/components/reader/ReaderSession";
import { useAssistant } from "@/components/reader/Assistant";
import { Follow } from "@/components/reader/Institutions";
import { useAppStore } from "@/store/useAppStore";
import { releaseInstitution } from "@/lib/releaseMap";
import { releasePath } from "@/lib/releaseUrls";
import { countLabel, tagsOf, ukDate } from "@/lib/reader";
import { activeTopic, topicLink } from "@/lib/useCategories";
import type { Release } from "@/types";
import { ReleaseGallery, useReleaseFileUrls } from "./ReleaseFiles";

export function Save({ id }: { id: string }) {
  const saved = useAppStore(s => s.savedIds.has(id));
  const toggle = useAppStore(s => s.toggleSaved);
  return <button aria-pressed={saved} onClick={() => toggle(id)}>
    <Bookmark size={15} fill={saved ? "currentColor" : "none"} />{saved ? "Saved" : "Save"}
  </button>;
}

export function Byline({ release: r, compact = false }: { release: Release; compact?: boolean }) {
  const org = releaseInstitution(r);
  const reader = useReader();
  const source = reader?.directory.find(i => i.slug === org.slug);
  return <div className={"rd-byline" + (compact ? " rd-inline" : "")}>
    <Link to={"/institution/" + org.slug}>
      <InstitutionMark institution={source ?? org} size={compact ? 18 : 42} />
      <strong>{source?.name ?? org.name}</strong>
      {org.verified && <Verified size={compact ? 12 : 15} />}
    </Link>
    <time>{compact && "· "}{ukDate(r.createdAt ?? "").replace(", "," at ")}</time>
  </div>;
}

export function Tags({ release, linked = true }: { release: Release; linked?: boolean }) {
  const reader = useReader();
  return <div className="rd-tags"><span>{release.type}</span>
    {tagsOf(release).map(tag => {
      return linked && reader && activeTopic(tag)
        ? <Link key={tag} to={topicLink(tag)}>{tag}</Link>
        : <span key={tag}>{tag}</span>;
    })}
  </div>;
}

export function Metrics({ release: r }: { release: Release }) {
  const { pathname } = useLocation();
  const reader = useReader();
  return <div className="rd-metrics"><span aria-label={r.views + " views"}><Eye size={15} />{r.views}</span>
    <Link state={reader ? null : {publicPreview:true}} replace={pathname === releasePath(r.id)} aria-label={r.comments + " comments"} to={releasePath(r.id)+"#comments"}><MessageSquare size={15} />{r.comments}</Link>
  </div>;
}

export function PreviewButtons({ ai = false }: {ai?:boolean}) {
  return <>
    <button aria-disabled="true"><Bookmark size={15} />Save</button>
    <button aria-disabled="true"><Plus size={15} />Watchlist</button>
    {ai && <>
      <button aria-disabled="true"><Sparkles size={15} />AI Summary</button>
      <button aria-disabled="true"><MessageCircleQuestion size={16} />Ask AI</button>
    </>}
  </>;
}

export function ReleaseCard({ release: r, variant = "small", follow, listId }: {
  release: Release; variant?: "large" | "small" | "saved"; follow?: boolean; listId?: string;
}) {
  const large = variant === "large";
  const navigate = useNavigate();
  const reader = useReader();
  const assistant = useAssistant();
  const files = r.extras?.files ?? [];
  const media = files.filter(f => f.kind === "image" || f.kind === "video");
  const urls = useReleaseFileUrls(large ? media : media.slice(0,1));
  const audio = files.filter(f => f.kind === "audio").length;
  const docs = files.filter(f => f.kind === "document").length;
  const path = releasePath(r.id);
  const state = reader ? null : {publicPreview:true};
  return <article className={"pp-card rd-release " + (large ? "rd-large" : "rd-small")}
    onClick={e => {
      if (!(e.target as Element).closest("button,a,input,video,label,.rd-popup,.rd-metrics") && !window.getSelection()?.toString()) navigate(path,{state});
    }}>
    {!!media.length && <ReleaseGallery files={large ? media : media.slice(0,1)} scene="none" urls={urls} reader />}
    <div className="rd-copy">
      {large && <Byline release={r} />}
      <div className="rd-between">
        <Tags release={r} />
        {follow && <Follow slug={r.institutionSlug} />}
        {listId && <button aria-label={"Remove " + r.heading + " From Watchlist"} onClick={() => reader.toggle(listId, r.id)}><Trash2 size={16} /></button>}
      </div>
      <h3><Link to={path} state={state}>{r.heading}</Link></h3>
      {!large && <Byline release={r} compact />}
      {large && r.subheading && <p>{r.subheading}</p>}
      {large && (audio > 0 || docs > 0) && <div className="rd-file-counts">
        {audio > 0 && <span><Music size={14} />{audio} Audio</span>}
        {docs > 0 && <span><FileText size={14} />{countLabel(docs,"Document")}</span>}
      </div>}
      <footer className="rd-card-footer">
        <Metrics release={r} />
        <div className="rd-buttons">{reader ? <>
          <Save id={r.id} /><WatchlistButton release={r.id} />
          <button onClick={() => assistant.open(r, true)}><Sparkles size={15} />AI Summary</button>
          <button onClick={() => assistant.open(r)}><MessageCircleQuestion size={16} />Ask AI</button>
        </> : <PreviewButtons ai />}</div>
      </footer>
    </div>
  </article>;
}
