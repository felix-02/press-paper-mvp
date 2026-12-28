import { Back, Loading, Retry } from "@/components/reader/UI";
import { Byline, Metrics, PreviewButtons, Save, Tags } from "@/components/release/ReleaseCard";
import { WatchlistButton } from "@/components/reader/Watchlists";
import { Follow } from "@/components/reader/Institutions";
import { ReaderFiles } from "@/components/reader/ReaderFiles";
import { AskCard, useAssistant } from "@/components/reader/Assistant";
import { useCallback, useMemo, useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Download,
  Sparkles,
  Languages,
  MessageSquare,
  Eye,
  Paperclip,
  Printer,
} from "lucide-react";
import { AppShell } from "@/components/shells/AppShell";
import { InstitutionMark } from "@/components/brand/InstitutionMark";
import { TypeBadge } from "@/components/release/ReleaseTypeBadge";
import { ReleaseFileList, ReleaseGallery, useReleaseFileUrls } from "@/components/release/ReleaseFiles";
import { Verified } from "@/components/primitives/Bits";
import type { Release } from "@/types";
import { useAppStore } from "@/store/useAppStore";
import { supabase, isSupabaseConfigured, type ReleaseRow } from "@/lib/supabase";
import { releaseInstitution, rowToRelease } from "@/lib/releaseMap";
import { useAiSummary } from "@/lib/useAiSummary";
import { track } from "@/lib/analytics";
import { ShareMenu } from "@/components/common/ShareMenu";
import { CommentThread } from "@/components/release/CommentThread";
import { EditedBadge, ReactionBar } from "@/components/release/ReleaseExtras";
import { TagList } from "@/components/common/TagList";
import { LanguageMenu } from "@/components/common/LanguageMenu";
import { AddToWatchlist } from "@/components/common/AddToWatchlist";
import { mapPostHtml, PostLanguageContext, usePostTranslation } from "@/lib/postTranslation";
import { postLanguageCode } from "@/data/languages";
import { useReleaseEngagement } from "@/lib/useReleaseEngagement";
import { isReleaseUuid, releaseShareUrl } from "@/lib/releaseUrls";
import { sanitizeRichText } from "@/lib/sanitizeHtml";
import { formatAsset } from "@/lib/releaseAssets";
import { useReaderShellKind } from "@/lib/useReaderShellKind";
import { useAuth } from "@/auth/AuthProvider";
import { usePageTitle } from "@/lib/usePageTitle";
import type { PublicInstitutionRow } from "@/lib/usePublicInstitutions";

function plainText(value: string | null | undefined): string {
  return (value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function Section({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} style={{ marginTop: 30, scrollMarginTop: 20 }}>
      <h2 style={{ fontSize: 18, fontWeight: 700, letterSpacing: "0", marginBottom: 12 }}>{title}</h2>
      {children}
    </section>
  );
}

function countFromLabel(value: string): number {
  const amount = Number.parseFloat(value.replace(/[^0-9.]/g, "")) || 0;
  if (/k/i.test(value)) return Math.round(amount * 1_000);
  if (/m/i.test(value)) return Math.round(amount * 1_000_000);
  return Math.round(amount);
}

function RailPanel({ title, icon, children, accent, id }: { title: string; icon?: React.ReactNode; children: React.ReactNode; accent?: string; id?: string }) {
  return (
    <section id={id} className="pp-card" style={{ padding: 16, scrollMarginTop: 20 }}>
      <h3 style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14.5, fontWeight: 600, marginBottom: 12, color: accent ?? "var(--text)" }}>
        {icon}
        {title}
      </h3>
      {children}
    </section>
  );
}

type LookupState =
  | { id: string; status: "loading" }
  | { id: string; status: "resolved"; release: Release }
  | { id: string; status: "not-found" }
  | { id: string; status: "error" };

function ReaderMessage({
  kind,
  title,
  body,
  onRetry,
}: {
  kind: "institution" | "individual";
  title: string;
  body: string;
  onRetry?: () => void;
}) {
  const navigate = useNavigate();
  return (
    <AppShell kind={kind} maxWidth={760}>
      <div className="pp-card" style={{ minHeight: 320, display: "grid", placeItems: "center", padding: 32, textAlign: "center" }}>
        <div>
          <AlertCircle size={32} color="var(--text-muted)" style={{ marginBottom: 12 }} />
          <h1 style={{ fontSize: 20, fontWeight: 700 }}>{title}</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: 14, lineHeight: 1.6, marginTop: 8 }}>{body}</p>
          <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 20 }}>
            {onRetry && (
              <button type="button" onClick={onRetry} className="pp-btn pp-btn-primary">
                Try again
              </button>
            )}
            <button type="button" onClick={() => navigate(kind === "institution" ? "/inst" : "/home")} className="pp-btn pp-btn-ghost">
              Back to {kind === "institution" ? "dashboard" : "home"}
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export function FullRelease() {
  const { id = "" } = useParams();
  const shellKind = useReaderShellKind();
  const [retryKey, setRetryKey] = useState(0);
  const [lookup, setLookup] = useState<LookupState>({ id: "", status: "loading" });

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !isReleaseUuid(id)) return;
    let active = true;
    setLookup({ id, status: "loading" });
    supabase
      .from("release_details")
      .select("*")
      .eq("id", id)
      .eq("status", "Published")
      .eq("moderation_status", "active")
      .eq("institution_verified", true)
      .maybeSingle()
      .then(
        ({ data, error }) => {
          if (!active) return;
          if (error) {
            setLookup({ id, status: "error" });
          } else if (data) {
            setLookup({ id, status: "resolved", release: rowToRelease(data as ReleaseRow) });
          } else {
            setLookup({ id, status: "not-found" });
          }
        },
        () => {
          if (active) setLookup({ id, status: "error" });
        }
      );
    return () => {
      active = false;
    };
  }, [id, retryKey]);

  if (!isSupabaseConfigured || !supabase || !isReleaseUuid(id)) {
    return (
      <ReaderMessage
        kind={shellKind}
        title="Release not found"
        body="This release does not exist or is no longer available."
      />
    );
  }

  const current = lookup.id === id ? lookup : { id, status: "loading" as const };
  if (current.status === "loading") {
    if (shellKind === "individual") return <AppShell kind="individual"><Loading /></AppShell>;
    return (
      <AppShell kind={shellKind} maxWidth={1080}>
        <div style={{ minHeight: "60vh", display: "grid", placeItems: "center" }} role="status" aria-label="Loading release">
          <div style={{ width: 28, height: 28, borderRadius: 999, border: "3px solid var(--surface-3)", borderTopColor: "var(--blue)", animation: "pp-spin 0.8s linear infinite" }} />
        </div>
      </AppShell>
    );
  }
  if (current.status === "error") {
    if (shellKind === "individual") return <AppShell kind="individual"><Retry retry={() => setRetryKey(n => n+1)} /></AppShell>;
    return (
      <ReaderMessage
        kind={shellKind}
        title="Couldn't load this release"
        body="Check your connection and try again."
        onRetry={() => setRetryKey((value) => value + 1)}
      />
    );
  }
  if (current.status === "not-found") {
    return (
      <ReaderMessage
        kind={shellKind}
        title="Release not found"
        body="This release does not exist, is unpublished, or is no longer available."
      />
    );
  }
  return <ReleaseDetail key={current.release.id} release={current.release} shellKind={shellKind} />;
}

function ReleaseDetail({ release, shellKind }: { release: Release; shellKind: "institution" | "individual" }) {
  const { profile: authProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const preview = shellKind === "institution" && location.state?.publicPreview === true;
  const readerLayout = shellKind === "individual" || preview;
  const i = releaseInstitution(release);
  const [publicAvatarUrl, setPublicAvatarUrl] = useState<string>();

  useEffect(() => {
    if (release.institutionAvatarUrl || !release.institutionSlug || !supabase) return;
    let active = true;
    void supabase.rpc("public_institution", { p_slug: release.institutionSlug }).then(({ data }) => {
      if (active) setPublicAvatarUrl((data as PublicInstitutionRow[] | null)?.[0]?.avatar_url || undefined);
    });
    return () => { active = false; };
  }, [release.institutionSlug, release.institutionAvatarUrl]);

  const [lang, setLang] = useState<string>("English");
  const [attachmentsOpen, setAttachmentsOpen] = useState(false);
  const releaseFiles = release?.extras?.files ?? [];
  const fileUrls = useReleaseFileUrls(releaseFiles);
  const attachments = releaseFiles.filter(file => file.kind === "document");
  const [commentDelta, setCommentDelta] = useState(0);

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.slice(1);
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
  }, [location.hash]);

  const saved = useAppStore((s) => s.savedIds.has(release.id));
  const toggleSaved = useAppStore((s) => s.toggleSaved);
  const following = useAppStore((s) => s.followedSlugs.has(i.slug));
  const isOwnInstitution = authProfile?.role === "institution" && authProfile.institution_slug === i.slug;
  const toggleFollow = useAppStore((s) => s.toggleFollow);
  const pushToast = useAppStore((s) => s.pushToast);

  // Rich bodies are reduced to the editor's small allowlist. Plain bodies remain
  // plain React text, so they cannot be interpreted as markup.
  const bodyIsHtml = !!release.body && /<[a-z][\s\S]*>/i.test(release.body);
  const safeBody = useMemo(
    () => (bodyIsHtml && release.body ? sanitizeRichText(release.body) : ""),
    [bodyIsHtml, release.body]
  );
  const plainBody = !bodyIsHtml ? release.body?.trim() ?? "" : "";
  const authoredText = useMemo(() => plainText(release.body), [release.body]);
  const hasRichBody = bodyIsHtml && !!safeBody.trim();
  const richSources = useMemo(() => {
    const texts: string[] = [];
    if (safeBody) mapPostHtml(safeBody, source => {
      texts.push(source);
      return source;
    });
    return texts;
  }, [safeBody]);

  // AI is server-generated from the database release. The only fallback is the
  // publisher-authored subheading; no client-side summary copy is invented.
  const helper = useAssistant();
  const legacy = useAiSummary(release, release.subheading.trim(), authoredText || release.subheading, !readerLayout);
  const points = helper?.summaries[release.id];
  const ai = !readerLayout ? legacy : {
    summary: points?.join("\n") || release.subheading.trim(), isAi: !!points?.length, loading: false
  };
  const postSources = useMemo(() => readerLayout
    ? [release.heading, release.subheading, plainBody, ai.summary, ...richSources]
    : [
    release.heading, release.subheading, release.type, release.time, plainBody, ai.summary,
    ...release.tags, ...richSources,
    ...(release.extras?.files.flatMap(file => [
      file.alt ?? "", file.transcript ?? "", file.kind === "audio" || file.kind === "document" ? formatAsset(file) : "",
    ]) ?? []),
  ], [release, ai.summary, plainBody, richSources, readerLayout]);
  const translationFailed = useCallback((description: string) => {
    pushToast({ title: "Couldn't translate", description, variant: "error" });
    setLang("English");
  }, [pushToast]);
  const { text, addTexts, translating, translated } = usePostTranslation(lang, postSources, translationFailed, !readerLayout);
  const loadingTranslation = translating && !translated;
  const title = text(release.heading);
  const subtitle = text(release.subheading);
  const overview = text(plainBody) || subtitle;
  const summary = text(ai.summary);
  const displayedBody = useMemo(() => translated && safeBody ? mapPostHtml(safeBody, text) : safeBody, [safeBody, text, translated]);
  usePageTitle(title);

  // Real, per-release engagement (views counter + real comment count).
  const eng = useReleaseEngagement(
    release.id,
    countFromLabel(release.views),
    countFromLabel(release.comments), !preview
  );
  const commentsLabel = commentDelta > 0
    ? ((eng.isLiveComments ? eng.comments : countFromLabel(release.comments)) + commentDelta).toLocaleString()
    : eng.isLiveComments ? eng.comments.toLocaleString() : release.comments;

  // Count a view once per release: analytics for all, DB counter for real ones.
  const viewedRef = useRef<string | null>(null);
  useEffect(() => {
    if (preview || viewedRef.current === release.id) return;
    viewedRef.current = release.id;
    track("release_viewed", { id: release.id, type: release.type });
  }, [release.id, preview]);

  const onSave = () => {
    const now = toggleSaved(release.id);
    pushToast({ title: text(now ? "Saved" : "Removed from saved"), variant: now ? "success" : "info" });
  };

  const shareUrl = releaseShareUrl(release);

  const downloadRelease = () => {
    const body = hasRichBody ? plainText(displayedBody) : text(plainBody);
    const content = [title, subtitle, body].filter(Boolean).join("\n\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${release.heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "presspaper-release"}.txt`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };
  const goBack = () => {
    const historyIndex = (window.history.state as { idx?: number } | null)?.idx;
    if (typeof historyIndex === "number" && historyIndex > 0) navigate(-1);
    else navigate(shellKind === "institution" ? "/inst" : "/home");
  };

  if (readerLayout) {
    const metrics = { ...release, views: eng.views.toLocaleString(), comments: commentsLabel };
    return <AppShell kind={shellKind} maxWidth={false}>
      <Back />
      <div className="rd-post-layout pp-post-reader">
        <article className="rd-post pp-card">
          <div className="rd-post-top">
            <div className="rd-between"><Byline release={release} /><Follow slug={i.slug} /></div>
            <Tags release={release} linked />
            <div lang={postLanguageCode(lang)} dir="auto">
              <h1>{title}</h1>{subtitle && <p>{subtitle}</p>}
            </div>
            <ReleaseGallery files={releaseFiles} urls={fileUrls} scene="none" reader />
            <div className="rd-post-actions pp-release-action-bar">
              {preview ? <PreviewButtons /> : <><Save id={release.id} /><WatchlistButton release={release.id} /></>}
              <ShareMenu url={shareUrl} title={title} reader />
              <button className="pp-btn pp-btn-outline" onClick={downloadRelease}><Download size={15} />Download</button>
              <button className="pp-btn pp-btn-outline" onClick={() => window.print()}><Printer size={15} />Print</button>
              <Metrics release={metrics} />
            </div>
          </div>
          <div className="rd-post-body">
            {(hasRichBody || plainBody) && <section id="overview"><h2>Overview</h2>
              <div lang={postLanguageCode(lang)} dir="auto">{hasRichBody ?
                <div className="pp-prose" dangerouslySetInnerHTML={{ __html: displayedBody }} /> :
                <p style={{whiteSpace:"pre-wrap"}}>{text(plainBody)}</p>}</div>
            </section>}
            <ReaderFiles files={releaseFiles} urls={fileUrls} />
            <ReactionBar releaseId={release.id} />
            <section id="comments"><h2>Comments</h2>
              <CommentThread releaseId={release.id} onCommentPosted={() => setCommentDelta(n => n+1)} />
            </section>
          </div>
        </article>
        <aside className="rd-post-rail">
          {summary && <section className="pp-card"><h2><Sparkles size={17} />{ai.isAi ? "AI Summary" : "Summary"}</h2>
            <div dir="auto" lang={postLanguageCode(lang)}>{ai.isAi ?
              <ul>{summary.split("\n").map((point,n) => <li key={n}>{point}</li>)}</ul> : summary}</div>
          </section>}
          {!preview && <AskCard release={release} />}
          <section className="pp-card"><h2><Languages size={18} />Translate</h2>
            <LanguageMenu reader value={lang} onChange={setLang} busy={loadingTranslation} />
          </section>
        </aside>
      </div>
    </AppShell>;
  }

  return (
    <AppShell kind={shellKind} maxWidth={1180}>
      <PostLanguageContext.Provider value={{ text, addTexts }}>
      <div className="pp-post-reader" lang={translated ? postLanguageCode(lang) : "en"} dir="auto">
      <button
        type="button"
        onClick={goBack}
        className="pp-link-muted"
        style={{ marginBottom: 18, fontSize: 13.5 }}
      >
        <ArrowLeft size={15} /> {text("Back")}
      </button>

      <div className="pp-reader-layout" style={{ display: "flex", gap: 28, alignItems: "flex-start" }}>
        <div className="pp-reader-main" style={{ flex: 1, minWidth: 0 }}>
      {/* institution + actions */}
      <div className="pp-release-heading-row" style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div className="pp-release-identity pp-release-publisher-line" style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
          <Link
            to={`/institution/${encodeURIComponent(i.slug)}`}
            aria-label={text("View {name} profile", { name: i.name })}
            style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}
          >
            <InstitutionMark institution={{ ...i, avatarUrl: i.avatarUrl ?? publicAvatarUrl }} size={44} />
            <div style={{ minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 15, fontWeight: 600 }}>{i.name}</span>
                {i.verified && <Verified size={14} label={text("Verified")} />}
              </div>
              <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginTop: 1 }}>{text(release.time)}</div>
            </div>
          </Link>
          {!isOwnInstitution && (
            <button
              type="button"
              onClick={() => toggleFollow(i.slug)}
              style={{ alignSelf: "flex-start", marginTop: 5, fontSize: 12.5, color: following ? "var(--text-muted)" : "var(--blue)", fontWeight: 600 }}
            >
              · {text(following ? "Following" : "Follow")}
            </button>
          )}
        </div>
      </div>

      {/* title */}
      <div style={{ marginTop: 18 }}>
        <TypeBadge type={release.type} label={text(release.type)} />
        <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: "0", lineHeight: 1.15, marginTop: 12 }}>{title}</h1>
        <p style={{ fontSize: 16, color: "var(--text-secondary)", lineHeight: 1.55, marginTop: 12, maxWidth: 720 }}>{subtitle}</p>

        {/* live engagement + tags */}
        <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 16, flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--text-muted)" }}>
            <Eye size={15} /> {eng.isLiveViews ? eng.views.toLocaleString(postLanguageCode(lang)) : release.views} {text((eng.isLiveViews ? eng.views : Number(release.views)) === 1 ? "view" : "views")}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--text-muted)" }}>
            <MessageSquare size={15} /> {commentsLabel} {text(commentsLabel === "1" ? "comment" : "comments")}
          </span>
          {(release.tags.length > 0 || release.extraTags) && <TagList tags={release.tags} max={5} extra={release.extraTags} />}
          <EditedBadge release={release} />
        </div>
      </div>

      {/* media gallery */}
      <div style={{ marginTop: 22 }}>
        <ReleaseGallery files={releaseFiles} urls={fileUrls} scene={release.scene} />

        <div id="release-actions" className="pp-card pp-release-action-bar" style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 14, padding: 10, scrollMarginTop: 20 }}>
          <button type="button" onClick={onSave} className={saved ? "pp-btn pp-btn-ghost" : "pp-btn pp-btn-outline"}>
            <Bookmark size={15} fill={saved ? "var(--blue)" : "none"} color={saved ? "var(--blue)" : "currentColor"} />
            {text(saved ? "Saved" : "Save")}
          </button>
          <AddToWatchlist releaseId={release.id} />
          <ShareMenu url={shareUrl} title={title} />
          {attachments.length > 0 && (
            <button type="button" onClick={() => setAttachmentsOpen((open) => !open)} className="pp-btn pp-btn-outline" aria-expanded={attachmentsOpen}>
              <Paperclip size={15} /> {text("Attachments ({count})", { count: attachments.length })}
            </button>
          )}
          <button type="button" onClick={downloadRelease} className="pp-btn pp-btn-outline">
            <Download size={15} /> {text("Download")}
          </button>
          <button type="button" onClick={() => window.print()} className="pp-btn pp-btn-outline">
            <Printer size={15} /> {text("Print")}
          </button>
        </div>

        <ReleaseFileList files={releaseFiles.filter(file => file.kind === "audio" || (attachmentsOpen && file.kind === "document"))} urls={fileUrls} />
      </div>

          {/* release body */}
          <Section title={text("Overview")}>
            {hasRichBody ? (
              <div className="pp-prose" dangerouslySetInnerHTML={{ __html: displayedBody }} />
            ) : overview ? (
              <p style={{ fontSize: 15, color: "var(--text-secondary)", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{overview}</p>
            ) : (
              <p style={{ fontSize: 14, color: "var(--text-muted)" }}>{text("No body content was provided for this release.")}</p>
            )}
          </Section>

          {/* reactions */}
          <div style={{ marginTop: 26 }}>
            <ReactionBar releaseId={release.id} />
          </div>

          {/* comments */}
          <Section id="comments" title={text("Comments")}>
            <CommentThread releaseId={release.id} canModerate={isOwnInstitution} onCommentPosted={() => setCommentDelta((count) => count + 1)} />
          </Section>
        </div>

        {/* rail */}
        <aside className="pp-reader-rail" style={{ width: 330, flexShrink: 0, display: "flex", flexDirection: "column", gap: 16, position: "sticky", top: 0 }}>
          {/* translate */}
          <RailPanel title={text("Translate")} icon={<Languages size={16} color="var(--text-muted)" />}>
            <LanguageMenu
              value={lang}
              onChange={setLang}
              busy={loadingTranslation}
            />
          </RailPanel>

          {/* AI summary */}
          <RailPanel id="ai-summary" title={text(ai.isAi ? "AI Summary" : "Summary")} icon={<Sparkles size={16} color="var(--purple)" />} accent="var(--text)">
            {(ai.loading && !translated) || loadingTranslation ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {[100, 92, 70].map((w) => (
                  <div key={w} style={{ height: 11, width: `${w}%`, borderRadius: 4, background: "linear-gradient(90deg, var(--surface-2), var(--surface-3), var(--surface-2))", backgroundSize: "200% 100%", animation: "pp-shimmer 1.2s ease-in-out infinite" }} />
                ))}
                <span style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 4, display: "flex", alignItems: "center", gap: 6 }}>
                  <Sparkles size={11} /> {text(loadingTranslation ? "Translating…" : "Summarising…")}
                </span>
              </div>
            ) : (
              <>
                <p style={{ fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.65 }}>
                  {summary || text("No summary is available for this release.")}
                </p>
                <div style={{ fontSize: 11, color: "var(--text-faint)", marginTop: 10, display: "flex", alignItems: "center", gap: 6 }}>
                  <Sparkles size={11} /> {text(ai.isAi ? "AI-generated. Verify important information." : "Source summary")}
                </div>
              </>
            )}
          </RailPanel>
        </aside>
      </div>
      </div>
      </PostLanguageContext.Provider>
    </AppShell>
  );
}
