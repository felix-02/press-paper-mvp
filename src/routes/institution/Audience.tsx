import { Users } from "lucide-react";
import { AppShell } from "@/components/shells/AppShell";
import { PageHeader, MetricCard, type Metric } from "@/components/dashboard/Panels";
import { useInstitutionStats } from "@/lib/useInstitutionStats";
import { formatCount } from "@/lib/releaseMap";
import { usePageTitle } from "@/lib/usePageTitle";
import { MetricCardSkeleton } from "@/components/primitives/Skeleton";

export function Audience() {
  usePageTitle("Audience");
  const stats = useInstitutionStats();
  if (stats.error) {
    return (
      <AppShell kind="institution">
        <PageHeader title="Audience" icon={Users} />
        <div className="pp-card" role="alert" style={{ padding: 30, textAlign: "center", color: "var(--text-secondary)" }}>{stats.error} Refresh the page to try again.</div>
      </AppShell>
    );
  }

  if (!stats.loaded) {
    return (
      <AppShell kind="institution">
        <PageHeader title="Audience" icon={Users} />
        <div role="status" aria-label="Loading audience data" className="pp-metrics-grid" style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 14 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <MetricCardSkeleton key={i} />
          ))}
        </div>
      </AppShell>
    );
  }

  const avgViews = stats.releaseCount ? Math.round(stats.totalViews / stats.releaseCount) : 0;

  const metrics: Metric[] = [
    { label: "Total Followers", value: formatCount(stats.followers), delta: "All Time", positive: true, color: "var(--series-1)" },
    { label: "Releases", value: String(stats.releaseCount), delta: `${stats.publishedCount} Published`, positive: true, color: "var(--series-2)" },
    { label: "Total Views", value: formatCount(stats.totalViews), delta: "All Time", positive: true, color: "var(--series-3)" },
    { label: "Comments", value: formatCount(stats.totalComments), delta: "All Time", positive: true, color: "var(--series-4)" },
    { label: "Avg. Views / Release", value: formatCount(avgViews), delta: "Across All", positive: true, color: "var(--series-5)" },
  ];

  return (
    <AppShell kind="institution">
      <PageHeader title="Audience" icon={Users} />

      <div className="pp-metrics-grid" style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 14, marginBottom: 18 }}>
        {metrics.map((m) => (
          <MetricCard key={m.label} metric={m} />
        ))}
      </div>
    </AppShell>
  );
}
