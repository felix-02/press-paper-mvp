import type { Release } from "@/types";
import { newest, normal, tagsOf } from "./reader";

export const dates = ["Any Date","Last 7 Days","Last 30 Days","Last 12 Months"];
export type Field = "category" | "institution" | "type";
export const fields = ["category","institution","type"] as const;
export const names = {category:"Categories",institution:"Institutions",type:"Types"};

export function releaseFilters(rows: Release[], params: URLSearchParams, types: string[], includeInstitution: boolean, now = new Date()) {
  const search = normal(params.get("q") ?? "");
  const date = params.get("date");
  const since = new Date(now);
  if (date === dates[3]) since.setUTCFullYear(since.getUTCFullYear()-1);
  else if (date === dates[1] || date === dates[2]) since.setUTCDate(since.getUTCDate() - (date === dates[1] ? 7 : 30));
  else since.setTime(0);
  const typeMap = new Map(types.map(t => [normal(t), t]));
  const choices = fields.map(f => new Set(params.getAll(f).map(normal)));
  const counts = { category: new Map<string,number>(), institution: new Map<string,number>(), type: new Map<string,number>() };
  const matches = rows.filter(r => {
    const values = [tagsOf(r), [r.institutionName || r.institutionSlug], [typeMap.get(normal(r.type)) ?? "Other"]];
    const stamp = r.createdAt ?? 0;
    let match = stamp >= since.getTime();
    fields.forEach((field,i) => {
      const options = new Set(values[i].map(normal));
      for (const v of options) counts[field].set(v,(counts[field].get(v) ?? 0)+1);
      if (choices[i].size && !Array.from(options).some(v => choices[i].has(v))) match = false;
    });
    return match && (!search || [r.heading,r.subheading,r.body?.replace(/<[^>]+>/g," ") ?? "",includeInstitution ? r.institutionName ?? "" : ""]
      .some(s => normal(s).includes(search)));
  });
  const sort = params.get("sort");
  if (sort === "Newest Release") matches.sort(newest);
  if (sort === "Oldest Release") matches.sort((a,b) => (a.createdAt ?? 0)-(b.createdAt ?? 0) || a.id.localeCompare(b.id));
  return { counts, matches, active: !!(search || date || choices.some(c => c.size)) };
}
