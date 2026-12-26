import { describe, expect, it } from "vitest";
import { matchesReleaseType, releaseTypeChoices, releaseTypeError, releaseTypePreference } from "./useReleaseTypes";

describe("workspace release types", () => {
  it("uses the default order and keeps the one-off option out of Profile", () => {
    const { types } = releaseTypeChoices(["Other", "Consultation", "Announcement", "Publication", "Statistics & Research"]);
    expect(types).toEqual(["Announcement", "Publication", "Consultation", "Statistics & Research"]);
  });

  it("keeps unselected types in the filter for existing workspace preferences", () => {
    const { options, types } = releaseTypeChoices(["Announcement", "Publication", "Report"], { types: ["Publication"] });
    expect(types).toEqual(["Publication"]);
    expect(matchesReleaseType("Announcement", "Announcement", options)).toBe(true);
    expect(matchesReleaseType("Announcement", "Other", options)).toBe(false);
    expect(matchesReleaseType("Report", "Other", options)).toBe(false);
    expect(matchesReleaseType("Guidance Update", "Other", options)).toBe(true);
    expect(matchesReleaseType("Guidance Update", "All Types", options)).toBe(true);
    expect(matchesReleaseType("Guidance Update", "Publication", options)).toBe(false);
  });

  it("keeps the publisher usable if a saved type leaves the catalogue", () => {
    expect(releaseTypeChoices(["Announcement"], { types: ["Retired"] }).types).toEqual(["Announcement"]);
    expect(releaseTypeChoices([]).types[0]).toBe("Announcement");
  });

  const platform = ["Announcement", "Publication", "Consultation"];
  it("keeps custom and paused types in order when saved and reloaded", () => {
    const draft = {
      options: [...platform, "Service Update", "Report"],
      types: ["Announcement", "Publication", "Report"],
    };
    const saved = releaseTypePreference(platform, draft);
    const list = releaseTypeChoices(platform, saved);
    expect(list).toEqual(draft);
    expect(matchesReleaseType("Consultation", "Other", list.options)).toBe(false);
    expect(matchesReleaseType("Service Update", "Service Update", list.options)).toBe(true);
    expect(matchesReleaseType("Service Update", "Other", list.options)).toBe(false);
  });

  it("groups removed types in Other and restores historical matches when re-added", () => {
    const options = ["Publication", "Report"];
    const saved = releaseTypePreference(platform, { options, types: options });
    const removed = releaseTypeChoices([...platform, "New platform type"], saved);
    expect(removed.options).toEqual([...options, "New platform type"]);
    expect(matchesReleaseType("Consultation", "Other", removed.options)).toBe(true);
    const restored = [...options, "consultation"];
    const list = releaseTypeChoices(platform, releaseTypePreference(platform, { options: restored, types: restored }));
    expect(list.options).toEqual(restored);
    expect(list.types).toEqual(restored);
    expect(matchesReleaseType("Consultation", "Other", list.options)).toBe(false);
    expect(matchesReleaseType("Consultation", "consultation", list.options)).toBe(true);
  });

  it("allows a workspace to replace every default and later remove a custom type", () => {
    const saved = releaseTypePreference(platform, { options: ["Service Update", "Report"], types: ["Report"] });
    const next = releaseTypeChoices(platform, saved);
    expect(next.types).toEqual(["Report"]);
    expect(next.options).toEqual(["Service Update", "Report"]);
    const updated = releaseTypePreference(platform, { options: ["Report"], types: ["Report"] });
    expect(matchesReleaseType("Service Update", "Other", releaseTypeChoices(platform, updated).options)).toBe(true);
  });

  it("rejects duplicates, blanks and reserved filter options regardless of case and spacing", () => {
    const options = ["Service Update"];
    for (const name of [" other ", "ALL  types", " ", "  SERVICE   update "]) {
      expect(releaseTypeError(name, options)).toBeTruthy();
    }
    expect(releaseTypeError("New type", options)).toBeNull();
    expect(releaseTypeChoices(["Other", "All Types", "Report", "report"]).options).toEqual(["Report"]);
  });
});
