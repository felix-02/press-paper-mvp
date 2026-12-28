import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { activeTopic, groups, parentOf, sortedTopics, toggleTopic, topicId, topicMatches, topicName, topGroups } from "./useCategories";
import { categoryCounts } from "./readerFilters";
import kinds from "@/data/institutionKinds.json";

describe("shared topic catalogue",()=>{
  it("keeps all 415 subjects unique and in sync with the server",()=>{
    const all = groups.flatMap(g=>[g,...g.items]);
    expect(groups).toHaveLength(30);
    expect(all).toHaveLength(415);
    expect(kinds).toHaveLength(24);
    expect(new Set(all.map(t=>t.id)).size).toBe(415);
    expect(new Set(all.map(t=>t.name.toLowerCase())).size).toBe(415);
    const migration = readFileSync(new URL("../../supabase/migrations/0029_topic_catalogue.sql",import.meta.url),"utf8");
    for (const t of all) {
      expect(migration).toContain("('"+t.id+"', '"+t.name.replaceAll("'","''")+"', ");
      expect(topicId(t.name.toUpperCase())).toBe(t.id);
      expect(topicName(t.id)).toBe(t.name);
    }
  });
  it("preserves unmapped historic labels for display only",()=>{
    expect(topicName("Custom legacy")).toBe("Custom legacy");
    expect(activeTopic("Custom legacy")).toBe(false);
    expect(categoryCounts([["Custom legacy"]]).size).toBe(0);
  });
  it("matches in one direction, including the eight original categories",()=>{
    expect(topicMatches("Energy","Power Cuts")).toBe(true);
    expect(topicMatches("power-cuts","Energy")).toBe(false);
    expect(parentOf("RAIL")?.id).toBe("transport");
    expect(topGroups([])).toHaveLength(8);
    expect(topGroups([]).every(activeTopic)).toBe(true);
    expect(topGroups([...topGroups([]),"rail","buses"])).toEqual(["economy","education","energy","environment","government","transport"]);
  });
  it("keeps siblings, replaces a parent and avoids double counting",()=>{
    const values = toggleTopic(["energy","transport"],"buses");
    expect(values).toEqual(["buses","energy"]);
    expect(toggleTopic([...values,"rail"],"transport")).toEqual(["energy","transport"]);
    expect(sortedTopics(["buses","Buses"])).toEqual(["buses"]);
    const counts=categoryCounts([["rail","buses"],["Transport"],["Buses"],["power-cuts"]]);
    expect(counts.get("transport")).toBe(3);
    expect(counts.get("buses")).toBe(2);
    expect(counts.has("energy")).toBe(false);
  });
});
