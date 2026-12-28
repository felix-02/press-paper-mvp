import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Bookmark, Check, ChevronDown, ChevronUp, Compass, FileText, ListChecks, Search, X } from "lucide-react";
import type { Release } from "@/types";
import { PageHeader } from "@/components/dashboard/Panels";
import { groups, topicId, topicName } from "@/lib/useCategories";
import { countLabel, normal } from "@/lib/reader";
import { releaseFilters, fields, dates, names, type Field } from "@/lib/readerFilters";
import { releaseTypeChoices } from "@/lib/useReleaseTypes";
import { useReader } from "./ReaderSession";
import { Feed } from "./Feed";
import { Empty, ExploreLink, NoMatches, usePopup } from "./UI";

export function useFilters() {
  const [params, set] = useSearchParams();
  function change(key: string, values: string[], clearSearch = false) {
    const next = new URLSearchParams(params);
    next.delete(key);
    if (clearSearch) next.delete("q");
    for (const value of values) if (value) next.append(key, value);
    set(next,{ replace:true });
  }
  function clear(keepCategory = false) {
    const next = new URLSearchParams(params);
    for (const key of ["q", ...fields,"date"]) if (key !== "category" || !keepCategory) next.delete(key);
    set(next,{ replace:true });
  }
  return { params, change, clear };
}
export function SearchBox({ placeholder, value, set }: { placeholder: string; value: string; set: (s:string) => void }) {
  return <label className="pp-input rd-search"><Search size={16} />
    <input aria-label={placeholder} placeholder={placeholder} value={value} onChange={e => set(e.target.value)} />
  </label>;
}
export function Filter({ field, options = [], counts }: { field: Field | "date" | "sort"; options?: string[]; counts?: Map<string,number> }) {
  const { params, change } = useFilters();
  const { open, ref, set } = usePopup();
  const [search, find] = useState("");
  const category = field === "category";
  const chosen = params.getAll(field).map(category ? topicId : v => v);
  const multiple = field !== "sort" && field !== "date";
  const title = multiple ? "All " + names[field] : field === "date" ? dates[0] : "Sort By";
  const selected = chosen.length > 0 && field !== "sort";
  const matches = (value: string) => chosen.some(v => normal(v) === normal(value));
  const label = multiple && chosen.length > 1 ? chosen.length+" "+names[field] :
    category && chosen.length ? topicName(chosen[0]) : options.find(matches) ?? chosen[0] ?? (multiple ? title : options[0]);
  const Chevron = open ? ChevronUp : ChevronDown;
  return <div ref={ref} className="rd-popup rd-filter" data-active={selected}>
    <button aria-expanded={open} aria-label={title} onClick={() => { set(!open); find(""); }}>
      {field === "sort" && <span>Sort By</span>}<strong>{label}</strong>{(!selected || (category && open)) && <Chevron size={15} />}
    </button>
    {selected && !(category && open) && <button aria-label={"Clear " + title} onClick={() => { change(field,[]); set(false); }}><X size={15} /></button>}
    {open && <div className="rd-options">
      {field === "institution" && <SearchBox value={search} set={find} placeholder="Find an institution..." />}
      {category && <SearchBox value={search} set={find} placeholder="Find a category..." />}
      {category ? groups.map(group => {
        const items = [group,...group.items].filter(item => counts?.has(item.id) && normal(item.name).includes(normal(search)));
        if (!items.length) return null;
        return <section className="rd-topic-options" key={group.id}>
          <h4>{group.name}</h4>
          {items.map(({id,name}) => <label key={id}>
            <input type="checkbox" checked={chosen.includes(id)}
              onChange={() => change(field,chosen.includes(id) ? chosen.filter(v => v !== id) : [...chosen,id])} />
            <span>{name}</span><small>{counts?.get(id)}</small>
          </label>)}
        </section>;
      }) : options.filter(s => normal(s).includes(normal(search))).map((value,index) => {
        const checked = matches(value) || (!multiple && !chosen.length && index === 0);
        return multiple ? <label key={value}>
          <input type="checkbox" checked={checked} onChange={() => change(field,checked
            ? chosen.filter(v => normal(v) !== normal(value)) : [...chosen,value])} />
          <span>{value}</span><small>{counts?.get(normal(value)) ?? 0}</small>
        </label> : <button key={value} aria-pressed={checked} onClick={() => {
          change(field,index ? [value] : []); set(false);
        }}><span>{value}</span>{checked && <Check size={15} />}</button>;
      })}
    </div>}
  </div>;
}

type BrowserProps = {
  rows: Release[];
  mode: "explore" | "institution" | "saved" | "watchlist";
  name?: string; listId?: string; types?: string[] | null; platformTypes?: string[];
};
export function ReleaseBrowser({ rows, mode, name, listId, types, platformTypes }: BrowserProps) {
  const platform = useReader()?.platform ?? platformTypes ?? [];
  const { params, change, clear } = useFilters();
  const explore = mode === "explore";
  const institution = mode === "institution";
  const saved = mode === "saved";
  const library = saved || mode === "watchlist";
  const available = releaseTypeChoices(platform).options;
  // Even active custom labels belong under Other in reader filters (guide 8.7).
  const catalogue = types?.length ? types.filter(name => available.some(t => normal(t) === normal(name))) : available;
  const filters = new URLSearchParams(params);
  if (explore) filters.delete("category");
  const { matches, counts, active } = releaseFilters(rows, filters, catalogue, !institution);
  const typeNames = institution ? catalogue : catalogue.filter(t => counts.type.has(normal(t))).sort((a,b) => a.localeCompare(b));
  const type = <Filter field="type" options={[...typeNames,"Other"]} counts={counts.type} />;
  const date = <Filter field="date" options={dates} />;
  const category = <Filter field="category" counts={counts.category} />;
  const institutions = [...new Set(rows.map(r => r.institutionName || r.institutionSlug))].sort((a,b) => a.localeCompare(b));
  const search = <SearchBox placeholder={institution ? "Search "+name+"’s releases..." : saved ? "Search saved releases..." : "Search this watchlist..."}
    value={params.get("q") ?? ""} set={value => change("q",[value])} />;
  return <>
    {library && <PageHeader icon={saved ? Bookmark : ListChecks} title={saved ? "Saved" : name!} actions={
      <><span className="rd-count">{active && matches.length + " of "}{countLabel(rows.length,"Release")}</span>
        {active && <button className="pp-btn pp-btn-outline" onClick={() => clear()}>Clear Filters</button>}</>} />}
    {!rows.length && !active ? <Empty icon={institution ? FileText : saved ? Bookmark : listId ? ListChecks : Compass}
      title={institution ? "No Releases Yet" : saved ? "No Saved Releases" : listId ? "No Releases in This Watchlist" : "No Releases Yet"}>
      {library && <ExploreLink />}</Empty> :
      <>
        <div className={"rd-filters rd-"+mode+"-filters"}>
          {explore ? <><h2>Latest Releases</h2>{type}{date}</> :
            institution ? <>{search}{type}{category}{date}</> :
            <>{search}<Filter field="sort" options={[saved ? "Recently Saved" : "Recently Added","Newest Release","Oldest Release"]} />
              {category}<Filter field="institution" options={institutions} counts={counts.institution} />{type}{date}</>}
        </div>
        {matches.length ? <Feed releases={matches} indexed={explore && !params.get("q")} follow={explore} listId={listId} /> : <NoMatches clear={() => clear(explore)} />}
      </>}
  </>;
}
