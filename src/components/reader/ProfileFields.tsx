import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { usePopup } from "./UI";

export const professions = ["Business & Finance","Construction & Trades","Education","Health & Social Care","Public Services",
  "Retail & Hospitality","Student","Retired","Not Working","Other","Prefer Not to Say"];
export const years = Array.from({length:88},(_,i) => new Date().getFullYear()-13-i);
type Place = { name:string; code:string };
let dataset: Promise<Place[]> | undefined;
function places() {
  dataset ??= fetch("/uk-places.tsv").then(async res => {
    if (!res.ok) throw Error("Place list unavailable");
    const text = await res.text();
    return text.trim().split("\n").map(line => {
      const [code,name] = line.split("\t"); return {code,name};
    });
  }).catch(error => { dataset = undefined; throw error; });
  return dataset;
}

export function Town({ value, onChange, invalid }: { value:string; onChange:(name:string,code:string|null) => void; invalid:boolean }) {
  const [rows,setRows] = useState<Place[]>([]);
  const [index,highlight] = useState(0);
  const { ref,open,set } = usePopup();
  useEffect(() => {
    if (open) void places().then(setRows,()=>setRows([]));
  },[open]);
  const query = value.trim().toLowerCase();
  const matches = query ? rows.filter(p => p.name.toLowerCase().startsWith(query)).slice(0,8) : [];
  function pick(place:Place) { onChange(place.name,place.code); set(false); }
  return <div className="rd-popup rd-town" ref={ref}>
    <input id="place" className="pp-input" autoComplete="off" value={value} role="combobox" aria-controls="towns"
      aria-activedescendant={open && matches[index] ? "town-"+index : undefined} aria-expanded={open}
      aria-invalid={invalid} onFocus={() => set(true)}
      onChange={e => { onChange(e.target.value,null); set(true); highlight(0); }}
      onKeyDown={e => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault(); set(true);
          highlight(Math.max(0,Math.min(matches.length-1,index+(e.key === "ArrowDown"?1:-1))));
        }
        if (open && e.key === "Enter" && matches[index]) { e.preventDefault(); pick(matches[index]); }
      }} />
    <MapPin size={16} />
    {open && !!matches.length && <div className="rd-options" role="listbox" id="towns">
      {matches.map((place,i) => <button type="button" role="option" aria-selected={index===i} key={place.code} id={"town-"+i}
        onClick={() => pick(place)}>{place.name}</button>)}
    </div>}
  </div>;
}
