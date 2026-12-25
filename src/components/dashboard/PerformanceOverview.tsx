import { useSearchParams } from "react-router-dom";
import { Eye } from "lucide-react";
import { LineChart } from "@/components/charts/LineChart";
import type { InstitutionStats } from "@/lib/useInstitutionStats";
import { Panel } from "./Panels";

const RANGES = [
  { tab: "Today", days: 1, label: "Today" },
  { tab: "3D", days: 3, label: "Last 3 Days" },
  { tab: "7D", days: 7, label: "Last 7 Days" },
  { tab: "1M", days: 30, label: "Last 30 Days" },
  { tab: "6M", days: 180, label: "Last 6 Months" },
  { tab: "12M", days: 365, label: "Last 12 Months" },
];

export function usePerformanceRange(defaultDays: 30 | 365) {
  const [params, setParams] = useSearchParams();
  const requested = Number(params.get("range"));
  const range = RANGES.find(({ days }) => days === requested)
    ?? RANGES.find(({ days }) => days === defaultDays)!;
  return {
    ...range,
    select(days: number) {
      const next = new URLSearchParams(params);
      next.set("range", String(days));
      setParams(next);
    },
  };
}

// Keep every daily data point. Position ticks against the actual dates returned
// by Supabase, including when the browser is in a different time zone.
export function viewAxisLabels(series: InstitutionStats["viewSeries"], days: number) {
  if (days <= 30) return series.map(({ day }) => String(Number(day.slice(-2))));
  const labels = series.map(() => "");
  const months = new Map<string, number>();
  series.forEach(({ day }, index) => {
    const month = day.slice(0, 7);
    if (!months.has(month)) months.set(month, index);
  });
  const format = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
  for (const [month, index] of [...months].slice(days === 365 ? -12 : -6)) {
    labels[index] = format.format(new Date(month + "-01T00:00:00Z"));
  }
  return labels;
}

export function PerformanceOverview({ series, range, height }: {
  series: InstitutionStats["viewSeries"];
  range: ReturnType<typeof usePerformanceRange>;
  height: number;
}) {
  const values = series.map(({ views }) => views);
  const tabs = (
    <div className="pp-range-tabs" role="group" aria-label="Time range">
      {RANGES.map(({ tab, days, label }) => (
        <button key={days} type="button" title={label} aria-pressed={range.days === days} onClick={() => range.select(days)}>
          {tab}
        </button>
      ))}
    </div>
  );

  return (
    <Panel title="Performance Overview" action={tabs}>
      {values.some((n) => n > 0) ? (
        <>
          <LineChart
            series={[{ data: values, color: "var(--series-1)" }]}
            xLabels={viewAxisLabels(series, range.days)}
            yMax={Math.max(10, Math.ceil(Math.max(...values) * 1.25))}
            height={height}
            formatY={n => String(Math.round(n))}
          />
          <div className="pp-view-legend">Views ({range.label})</div>
        </>
      ) : (
        <div style={{ height, display: "grid", placeItems: "center", textAlign: "center", color: "var(--text-muted)" }}>
          <div>
            <Eye size={26} aria-hidden="true" style={{ display: "block", margin: "0 auto 8px", opacity: 0.4 }} />
            <div style={{ fontSize: 13.5 }}>No view data for this period yet.</div>
            <div style={{ fontSize: 12.5, marginTop: 2 }}>Views appear here once people read your published releases.</div>
          </div>
        </div>
      )}
    </Panel>
  );
}
