import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowLeft, Check, ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { activeTopic, groups, parentOf, sortedTopics, toggleTopic, topicName, type Topic } from "@/lib/useCategories";
import { FieldError, Window, usePopup } from "@/components/reader/UI";
import { MAX_CATEGORIES } from "@/lib/releaseAssets";
import "./topics.css";

interface Selection {
  value: string[];
  change: (next:string[]) => void;
}
function Selected({value,change}:Selection) {
  return <>{sortedTopics(value).map(id => <button type="button" className="topic-chip" key={id}
    aria-label={"Remove "+topicName(id)} onClick={() => change(value.filter(v => v !== id))}>
    {topicName(id)}<X size={13} /></button>)}</>;
}

// Keep each list a single Tab stop. Native buttons handle Space and Enter.
function arrows(e:KeyboardEvent<HTMLElement>) {
  if (!["ArrowDown","ArrowUp","ArrowLeft","ArrowRight","Home","End"].includes(e.key)) return;
  const buttons=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"));
  const i=buttons.indexOf(e.target as HTMLButtonElement);
  if (i<0) return;
  e.preventDefault();
  const step=["ArrowDown","ArrowRight"].includes(e.key)?1:-1;
  const next=e.key==="Home"?0:e.key==="End"?buttons.length-1:(i+step+buttons.length)%buttons.length;
  buttons[i].tabIndex=-1;
  buttons[next].tabIndex=0;
  buttons[next].focus();
}

function Picker({value, change, interests=false, query, clear}: Selection & {
  interests?:boolean; query:string; clear:()=>void;
}) {
  const [group, open] = useState(() => parentOf(value.find(activeTopic) ?? "") ?? groups[0]);
  const [detail, drill] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const term = query.trim().toLowerCase();
  const full = !interests && value.length >= MAX_CATEGORIES;
  useEffect(() => {
    const active = list.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (active && list.current) list.current.scrollTop = active.offsetTop - list.current.clientHeight / 2;
  },[term]);
  useEffect(() => {
    if (right.current) right.current.scrollTop = 0;
    if (detail && matchMedia("(max-width:640px)").matches) right.current?.querySelector("button")?.focus();
  },[group,detail]);
  let first = true;
  function option(item:Topic, main:string) {
    const selected=value.includes(item.id);
    const disabled=full && !selected;
    const stop=first && !disabled;
    if (stop) first=false;
    const row=!interests && !!term;
    return <button type="button" key={item.id} disabled={disabled} aria-pressed={selected} tabIndex={stop?0:-1}
      className={row?"topic-result":"topic-option"} onClick={()=>{
        change(toggleTopic(value,item.id));
        if (!interests && term) { open(parentOf(item.id)!); clear(); }
      }}>
      {row ? <span>{selected && <Check size={13}/>}</span> : selected && <Check size={14}/>}
      {interests && main===item.id ? "All " : ""}{item.name}
      {row && <small>{topicName(main)}</small>}
    </button>;
  }
  if (term) {
    const found = groups.flatMap(g=>{
      const items=[g,...g.items].filter(t=>t.name.toLowerCase().includes(term));
      if (!items.length) return [];
      const results=items.map(item=>option(item,g.id));
      return interests ? [<div key={g.id} className="topic-match"><span>{g.name}</span><div>{results}</div></div>] : results;
    });
    return <div className="topic-results" onKeyDown={arrows}>{found.length ? found :
      <div className="topic-empty">{interests?"No Matching Interests":"No Matching Categories"}</div>}</div>;
  }
  return <div className="topic-lists" data-detail={detail}>
    <div className="topic-groups" ref={list} onKeyDown={arrows}>
      {groups.map(g=>{
        const count=value.filter(v=>parentOf(v)===g).length;
        return <button key={g.id} type="button" aria-pressed={group===g} tabIndex={group===g?0:-1}
          onClick={()=>{open(g);drill(true);}}>{g.name}{count>0 && <b>{count}</b>}</button>;
      })}
    </div>
    <div className="topic-items" ref={right}>
      <button className="topic-back" type="button" onClick={()=>{
        drill(false); requestAnimationFrame(()=>list.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus());
      }}><ArrowLeft size={15}/>Back</button>
      <h3>{group.name}</h3>
      <div key={group.id} onKeyDown={arrows}>{[group,...group.items].map(item=>option(item,group.id))}</div>
    </div>
  </div>;
}

export function CategoryField({ categories, onChange, invalid }: {
  categories:string[]; onChange:(ids:string[])=>void; invalid:boolean;
}) {
  const { open, set, ref }=usePopup();
  const input = useRef<HTMLInputElement>(null);
  const [query,search]=useState("");
  const full=categories.length>=MAX_CATEGORIES;
  useEffect(()=>{if (!open || full) search("");},[open,full]);
  function show() { set(true); input.current?.focus(); }
  return <div ref={ref} id="release-categories" className="topic-field" onKeyDown={e=>{
    if(open && e.key==="Escape") {e.stopPropagation();set(false);ref.current?.querySelector<HTMLButtonElement>(".topic-arrow")?.focus();}
  }}>
    <div className="pp-publish-label"><span>Category</span><small>{categories.length?categories.length+" of "+MAX_CATEGORIES:"Required"}</small></div>
    <div className="topic-frame" data-open={open} data-error={invalid}>
      <div className="topic-box" onClick={e=>{if (!(e.target as Element).closest("button")) show();}}>
        <Selected value={categories} change={onChange}/>
        {!full && <input ref={input} aria-label="Category" aria-invalid={invalid} value={query}
          onFocus={()=>set(true)} onChange={e=>{set(true);search(e.target.value);}}
          placeholder={open?"Search categories...":"Add a category"} onKeyDown={e=>{
            if (["ArrowDown","Enter"].includes(e.key)) {
              e.preventDefault(); set(true);
              requestAnimationFrame(()=>ref.current?.querySelector<HTMLButtonElement>('.topic-frame > :last-child button[tabindex="0"]')?.focus());
            }
          }}/>}
        <button type="button" className="topic-arrow" aria-label={open?"Close categories":"Open categories"} aria-expanded={open}
          onClick={()=>open?set(false):show()}>{open?<ChevronUp size={16}/>:<ChevronDown size={16}/>}</button>
      </div>
      {open && <Picker value={categories} change={onChange} query={query} clear={()=>{search("");input.current?.focus();}}/>}
    </div>
    {invalid && <FieldError>Choose at Least One Category</FieldError>}
  </div>;
}

export function InterestsWindow({value,change,close,children}: Selection & {close:()=>void;children:ReactNode}) {
  const [query,search]=useState("");
  return <Window title="Interests" close={close}>
    <div className="topic-interests">
      <label className="pp-input rd-search"><Search size={16}/><input data-initial value={query}
        aria-label="Search interests" placeholder="Search interests..." onChange={e=>search(e.target.value)}/></label>
      {!!value.length && <div className="topic-chosen"><Selected value={value} change={change}/></div>}
      <Picker interests value={value.filter(activeTopic)} change={change} query={query} clear={()=>search("")}/>
      <footer>{children}</footer>
    </div>
  </Window>;
}
