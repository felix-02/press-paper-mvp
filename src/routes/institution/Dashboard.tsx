import { Link } from "react-router-dom";
import { LayoutDashboard, Eye, MessageSquare, Plus, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/shells/AppShell";
import { PageHeader, Panel, MetricCard } from "@/components/dashboard/Panels";
import { MetricCardSkeleton, Skeleton } from "@/components/primitives/Skeleton";
import { StatusPill, MediaThumb } from "@/components/dashboard/ReleaseBits";
import { TypeBadge } from "@/components/release/ReleaseTypeBadge";
import { rowToRelease, formatCount } from "@/lib/releaseMap";
import { ukDate } from "@/lib/reader";
import { useInstitutionStats } from "@/lib/useInstitutionStats";
import { useOrg } from "@/lib/useOrg";
import { usePageTitle } from "@/lib/usePageTitle";

export function Dashboard() {
  usePageTitle("Dashboard");
  const stats = useInstitutionStats(0);
  const org = useOrg();
  const recent = stats.releases.slice(0,4).map(rowToRelease);
  const metrics = [
    { label:"Published", value:String(stats.publishedCount) },
    { label:"Total Views", value:formatCount(stats.totalViews) },
    { label:"Followers", value:formatCount(stats.followers) },
    { label:"Comments", value:formatCount(stats.totalComments) },
  ];
  return <AppShell kind="institution" maxWidth={false}>
    <PageHeader title="Dashboard" icon={LayoutDashboard} actions={org.can.publish &&
      <Link to="/inst/publish" className="pp-btn pp-btn-primary"><Plus size={16} />New Release</Link>} />
    {stats.error ? <div className="pp-card pp-card-pad" role="alert">{stats.error} Refresh the page to try again.</div> : <>
      <div className="pp-metrics-grid pp-workspace-metrics pp-dashboard-stats">
        {metrics.map(m => stats.loaded ?
          <MetricCard key={m.label} metric={{...m,delta:"All Time",positive:true,color:"var(--text)"}} /> :
          <MetricCardSkeleton key={m.label} />)}
      </div>
      <Panel title="Recent Releases" action={!!recent.length &&
        <Link to="/inst/releases" className="pp-link-muted">View All <ChevronRight size={14} /></Link>}>
        {!stats.loaded ? <Skeleton w="100%" h={140} /> : !recent.length ?
          <div style={{display:"grid",placeItems:"center",minHeight:172,fontSize:14,color:"var(--text-muted)"}}>No Releases Yet</div> :
          <div className="pp-recent-list" style={{display:"grid",gridTemplateColumns:"minmax(0,1fr)",gap:16}}>
      {recent.map((r) => (
        <div key={r.id} className="pp-recent-row">
          {r.extras?.files.some(f => f.kind === "image" || f.kind === "video") && <MediaThumb release={r} w={84} h={58} />}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 5 }}>
              <TypeBadge type={r.type} />
              <StatusPill status={r.status} />
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {r.heading}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>{ukDate(r.createdAt ?? "").replace(", ", " at ")}</div>
          </div>
          <div className="pp-recent-counts">
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5, color: "var(--text-muted)" }}>
              <Eye size={14} /> {r.views}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5, color: "var(--text-muted)" }}>
              <MessageSquare size={14} /> {r.comments}
            </span>
          </div>
        </div>
      ))}

          </div>}
      </Panel>
    </>}
  </AppShell>;
}
