import { describe, expect, it } from "vitest";
import type { ReleaseRow } from "./supabase";
import { collectRows, countLabel, newest, published, readerRelease, tagsOf, ukDate } from "./reader";
import { releaseTypeChoices } from "./useReleaseTypes";
import { currentUKYear } from "./ukYear";
import { releaseFilters } from "./readerFilters";

const row: ReleaseRow = {
  id: "a", owner: "owner", institution_slug: "council", institution_name: "Town Council",
  heading: "Energy news", subheading: "Local policy", body: "<b>wind</b> farms",
  status: "Published", moderation_status: "active", institution_verified: true,
  type: "Announcement", scene: "none", created_at: "2025-05-21T08:30:00Z",
  published_at: "2026-12-26T09:30:00Z", extras: { categories: ["Health", "Energy"], files: [] },
};
const releases = [
  readerRelease({ ...row, id: "b", published_at: "2026-01-01T00:00:00Z", type: "Custom" }),
  readerRelease(row),
  readerRelease({ ...row, id: "c", institution_name: "Trust", extras: null }),
];
const filter = (query: string) => releaseFilters(releases, new URLSearchParams(query),
  ["Announcement", "Consultation"], true, new Date("2026-12-27T12:00:00Z"));

describe("reader release lists", () => {
  it("uses the current UK year for the website", () => {
    expect(currentUKYear(new Date("2026-12-31T23:59:59Z"))).toBe("2026");
    expect(currentUKYear(new Date("2027-01-01T00:00:00Z"))).toBe("2027");
  });

  it("counts paused and custom profile types while keeping removed and one-off types under Other", () => {
    const { options } = releaseTypeChoices(["Announcement","Publication","Consultation"],{
      type_options:["Custom","Unused","Consultation"],types:["Consultation"],removed_types:["Announcement"]
    });
    expect(options).toEqual(["Custom","Unused","Consultation","Publication"]);
    const rows = [...releases,readerRelease({...row,id:"other",type:"Other"})];
    const { counts,matches } = releaseFilters(rows,new URLSearchParams("type=Other"),options,false);
    expect(counts.type.get("custom")).toBe(1);
    expect(counts.type.get("other")).toBe(3);
    expect(matches.map(r => r.type)).toEqual(["Announcement","Announcement","Other"]);
  });

  it("uses UK publishing time, including summer time, and stable id ties", () => {
    expect(ukDate("2026-07-04T23:20:00Z")).toBe("5 Jul 2026, 00:20");
    expect(ukDate(releases[1].createdAt!)).toBe("26 Dec 2026, 09:30");
    expect([...releases].reverse().sort(newest).map(r => r.id)).toEqual(["a", "c", "b"]);
    expect([0,1,2].map(n => countLabel(n,"Release"))).toEqual(["0 Releases","1 Release","2 Releases"]);
  });
  it("never infers a tag from copy and excludes private or removed rows", () => {
    expect(tagsOf(releases[2])).toEqual([]);
    expect(releases[2].tags).toEqual([]);
    expect(published(row)).toBe(true);
    expect(published({ ...row, status: "Scheduled" })).toBe(false);
    expect(published({ ...row, status: "Draft" })).toBe(false);
    expect(published({ ...row, moderation_status: "archived" })).toBe(false);
    expect(published({ ...row, institution_verified: false })).toBe(false);
  });
  it("combines different filters, accepts any checked option, and keeps full counts", () => {
    const result = filter("q=wind&category=Education&category=health&institution=Town+Council&date=Last+7+Days");
    expect(result.matches.map(r => r.id)).toEqual(["a"]);
    expect(result.counts.category.get("energy")).toBe(2);
    expect(result.counts.type.get("other")).toBe(1);
    expect(filter("type=Other").matches.map(r => r.id)).toEqual(["b"]);
  });
  it("preserves saved and list order until a publication sort is selected", () => {
    expect(filter("").matches.map(r => r.id)).toEqual(["b", "a", "c"]);
    expect(filter("sort=Newest+Release").matches.map(r => r.id)).toEqual(["a", "c", "b"]);
    expect(filter("sort=Oldest+Release").active).toBe(false);
  });
  it("reads across server row limits and rejects incomplete results", async () => {
    const page = (a:number,b:number) => Promise.resolve({ data:[1,2,3,4,5].slice(a,b+1),error:null });
    await expect(collectRows(page,2)).resolves.toEqual([1,2,3,4,5]);
    await expect(collectRows(async () => ({ data:null, error:Error("failed") }))).rejects.toThrow("failed");
  });
});
