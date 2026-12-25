import { describe, expect, it } from "vitest";
import { viewAxisLabels } from "./PerformanceOverview";

const series = Array.from({ length: 365 }, (_, index) => ({
  day: new Date(Date.UTC(2026, 10, 25 - 364 + index)).toISOString().slice(0, 10),
  views: index,
}));

describe("performance timeline", () => {
  it("labels each of the last twelve months once, without dropping daily positions", () => {
    const labels = viewAxisLabels(series, 365);
    expect(labels).toHaveLength(365);
    expect(labels.filter(Boolean)).toEqual(["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]);
    expect(labels[series.findIndex(({ day }) => day === "2026-01-01")]).toBe("Jan");
  });

  it("uses six monthly labels for 6M and actual day numbers on short ranges", () => {
    expect(viewAxisLabels(series.slice(-180), 180).filter(Boolean)).toEqual(["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]);
    expect(viewAxisLabels(series.slice(-3), 3)).toEqual(["23", "24", "25"]);
    expect(viewAxisLabels(series.slice(-1), 1)).toEqual(["25"]);
  });
});
