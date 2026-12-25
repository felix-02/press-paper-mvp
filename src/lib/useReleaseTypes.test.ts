import { describe, expect, it } from "vitest";
import { matchesReleaseType, releaseTypeChoices } from "./useReleaseTypes";

describe("workspace release types", () => {
  it("uses the default order and keeps the one-off option out of Profile", () => {
    const { types } = releaseTypeChoices(["Other", "Consultation", "Announcement", "Publication", "Statistics & Research"]);
    expect(types).toEqual(["Announcement", "Publication", "Consultation", "Statistics & Research"]);
  });

  it("uses the owner's selection without reclassifying earlier releases", () => {
    const { options, types } = releaseTypeChoices(["Announcement", "Publication", "Report"], ["Publication"]);
    expect(types).toEqual(["Publication"]);
    expect(matchesReleaseType("Announcement", "Announcement", options)).toBe(true);
    expect(matchesReleaseType("Announcement", "Other", options)).toBe(false);
    expect(matchesReleaseType("Report", "Other", options)).toBe(false);
    expect(matchesReleaseType("Guidance Update", "Other", options)).toBe(true);
    expect(matchesReleaseType("Guidance Update", "All Types", options)).toBe(true);
    expect(matchesReleaseType("Guidance Update", "Publication", options)).toBe(false);
  });

  it("keeps the publisher usable if a saved type leaves the catalogue", () => {
    expect(releaseTypeChoices(["Announcement"], ["Retired"]).types).toEqual(["Announcement"]);
    expect(releaseTypeChoices([]).types[0]).toBe("Announcement");
  });
});
