import { BarChart3 } from "lucide-react";
import { AppShell } from "@/components/shells/AppShell";
import { PageHeader, Panel, MetricCard, BarRow, LegendRow, type Metric } from "@/components/dashboard/Panels";
import { PerformanceOverview, usePerformanceRange } from "@/components/dashboard/PerformanceOverview";
import { Donut } from "@/components/charts/Donut";
import { useInstitutionStats } from "@/lib/useInstitutionStats";
import { formatCount } from "@/lib/releaseMap";
import { usePageTitle } from "@/lib/usePageTitle";
import { MetricCardSkeleton, Skeleton } from "@/components/primitives/Skeleton";

export function Analytics() {
  usePageTitle("Analytics");
  const range = usePerformanceRange(365);
  const stats = useInstitutionStats(range.days);
  if (stats.error) {
    return (
      <AppShell kind="institution">
        <PageHeader title="Analytics" icon={BarChart3} />
        <div className="pp-card" role="alert" style={{ padding: 30, textAlign: "center", color: "var(--text-secondary)" }}>{stats.error} Refresh the page to try again.</div>
      </AppShell>
    );
  }

  if (!stats.loaded) {
    return (
      <AppShell kind="institution">
        <PageHeader title="Analytics" icon={BarChart3} />
        <div role="status" aria-label="Loading analytics">
          <div className="pp-metrics-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 18 }}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <MetricCardSkeleton key={i} />
            ))}
          </div>
          <div className="pp-card" style={{ padding: 18 }}>
            <Skeleton w={180} h={15} style={{ marginBottom: 18 }} />
            <Skeleton w="100%" h={250} r={10} />
          </div>
        </div>
      </AppShell>
    );
  }

  const avgViews = stats.releaseCount ? Math.round(stats.totalViews / stats.releaseCount) : 0;

  const metrics: Metric[] = [
    { label: "Total Views", value: formatCount(stats.totalViews), delta: "All Time", positive: true, color: "var(--series-1)" },
    { label: "Comments", value: formatCount(stats.totalComments), delta: "All Time", positive: true, color: "var(--series-2)" },
    { label: "Releases", value: String(stats.releaseCount), delta: `${stats.publishedCount} Published`, positive: true, color: "var(--series-3)" },
    { label: "Followers", value: formatCount(stats.followers), delta: "All Time", positive: true, color: "var(--series-4)" },
    { label: "Avg. Views / Release", value: formatCount(avgViews), delta: "Across All", positive: true, color: "var(--series-5)" },
    { label: `Views (${range.label})`, value: formatCount(stats.rangeViews), delta: "Selected Range", positive: true, color: "var(--series-1)" },
  ];

  // Real content-type performance (group published releases by type, sum views).
  const typePerf = (() => {
    const byType = new Map<string, number>();
    stats.releases.forEach((r) => byType.set(r.type, (byType.get(r.type) ?? 0) + (r.views ?? 0)));
    const max = Math.max(1, ...byType.values());
    return [...byType.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([type, v], i) => ({ type, views: formatCount(v), pct: Math.round((v / max) * 100), color: `var(--series-${(i % 5) + 1})` }));
  })();

  // Real engagement split: views vs comments.
  const totalEng = stats.totalViews + stats.totalComments;
  const engagement = [
    { label: "Views", value: formatCount(stats.totalViews), pct: totalEng ? Math.round((stats.totalViews / totalEng) * 100) : 0, color: "var(--series-1)" },
    { label: "Comments", value: formatCount(stats.totalComments), pct: totalEng ? Math.round((stats.totalComments / totalEng) * 100) : 0, color: "var(--series-2)" },
  ];

  // Real top releases by views.
  const topReleases = [...stats.releases].sort((a, b) => (b.views ?? 0) - (a.views ?? 0)).slice(0, 6);
  const maxTopViews = Math.max(1, ...topReleases.map((r) => r.views ?? 0));

  return (
    <AppShell kind="institution">
      <PageHeader
        title="Analytics"
        icon={BarChart3}
        actions={
          <span style={{ fontSize: 13, color: "var(--text-muted)", alignSelf: "center" }}>
            {range.label}
          </span>
        }
      />

      <div className="pp-metrics-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 18 }}>
        {metrics.map((m) => (
          <MetricCard key={m.label} metric={m} />
        ))}
      </div>

      <div style={{ marginBottom: 18 }}>
        <PerformanceOverview series={stats.viewSeries} range={range} height={250} />
      </div>

      <div className="pp-responsive-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 18 }}>
        <Panel title="Content Type Performance">
          {typePerf.length === 0 ? (
            <div style={{ fontSize: 13.5, color: "var(--text-muted)", padding: "8px 0" }}>No releases yet.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 15 }}>
              {typePerf.map((c) => (
                <BarRow key={c.type} label={c.type} value={c.views} pct={c.pct} color={c.color} />
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Engagement Breakdown">
          {totalEng === 0 ? (
            <div style={{ height: 150, display: "grid", placeItems: "center", textAlign: "center", color: "var(--text-muted)" }}>
              <div style={{ fontSize: 13, maxWidth: 260 }}>No engagement has been recorded yet. Views and comments will appear after people interact with published releases.</div>
            </div>
          ) : (
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 22 }}>
              <Donut
                segments={engagement.map((e) => ({ pct: e.pct, color: e.color }))}
                size={150}
                thickness={24}
                centerTop={formatCount(totalEng)}
                centerBottom="Total"
              />
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 11 }}>
                {engagement.map((e) => (
                  <LegendRow key={e.label} color={e.color} label={e.label} value={e.value} />
                ))}
              </div>
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Top Releases by Views">
        {topReleases.length === 0 ? (
          <div style={{ fontSize: 13.5, color: "var(--text-muted)", padding: "8px 0" }}>No releases yet.</div>
        ) : (
          <div className="pp-responsive-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px 36px" }}>
            {topReleases.map((r) => (
              <BarRow key={r.id} label={r.heading} value={formatCount(r.views ?? 0)} pct={Math.round(((r.views ?? 0) / maxTopViews) * 100)} color="var(--series-1)" />
            ))}
          </div>
        )}
      </Panel>
    </AppShell>
  );
}
