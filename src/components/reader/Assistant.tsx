import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUp, FileText, Globe, MessageCircleQuestion, RotateCw, Sparkles, Volume2 } from "lucide-react";
import type { Release } from "@/types";
import { supabase } from "@/lib/supabase";
import { safeExternalUrl, externalUrlLabel } from "@/lib/externalUrl";
import { releasePath } from "@/lib/releaseUrls";
import { useReleaseFileUrls } from "@/components/release/ReleaseFiles";
import { Empty, Window } from "./UI";
import { useReader } from "./ReaderSession";

interface Source {
  type: "overview" | "document" | "audio" | "website";
  label: string; index?: number; page?: number; time?: number;
}
interface Answer { found: boolean; answer: string; sources: Source[] }
interface Turn { question: string; result?: Answer; failed?: boolean }
interface Assistant {
  open: (release: Release, summary?: boolean, question?: string) => void;
  summaries: Record<string,string[]>;
  suggestions: Record<string,string[]>;
  enabled: boolean;
  prepare: (id:string) => void;
}
const Context = createContext<Assistant | null>(null);
export const useAssistant = () => useContext(Context)!;

async function request(id:string, question?:string, previous?:string[]) {
  const token = (await supabase!.auth.getSession()).data.session?.access_token;
  const response = await fetch("/api/reader-ai", { method:"POST",
    headers: { "Content-Type":"application/json", Authorization:"Bearer "+token },
    body: JSON.stringify({ releaseId:id, question, previous }),
  });
  if (!response.ok) throw Error("Service unavailable");
  return response.json();
}

function Compose({ send, busy }: { send:(question:string)=>void; busy:boolean }) {
  const [question,set] = useState("");
  function submit() {
    if (busy || !question.trim()) return;
    send(question.trim()); set("");
  }
  return <div className="rd-compose">
    <textarea rows={1} maxLength={2000} aria-label="Ask about this release" value={question} placeholder="Ask about this release..."
      onChange={e => set(e.target.value)} onKeyDown={e => {
        if (e.key==="Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {e.preventDefault();submit();}
      }} />
    <button className="pp-btn pp-btn-primary" disabled={busy || !question.trim()} onClick={submit} aria-label="Send Question"><ArrowUp size={18} /></button>
  </div>;
}
function Questions({ rows, send }: {rows?:string[]; send:(s:string)=>void}) {
  if (!rows?.length) return null;
  return <div className="rd-questions">{rows.slice(0,3).map(q => <button key={q} onClick={() => send(q)}>{q}</button>)}</div>;
}
export function AskCard({ release }: {release:Release}) {
  const ai = useAssistant();
  useEffect(() => { if (ai.enabled) ai.prepare(release.id); },[ai.enabled,release.id]);
  if (!ai.enabled) return null;
  const ask = (s:string) => ai.open(release,false,s);
  return <section className="pp-card"><h2><MessageCircleQuestion size={17} />Ask AI</h2>
    <Questions rows={ai.suggestions[release.id]} send={ask} /><Compose busy={false} send={ask} /></section>;
}
function AnswerBody({ release, result, close }: {release:Release; result:Answer; close:()=>void}) {
  const { directory } = useReader();
  const website = safeExternalUrl(directory.find(o => o.slug===release.institutionSlug)?.website);
  const files = release.extras?.files.filter(f => f.kind==="document") ?? [];
  const urls = useReleaseFileUrls(files);
  const path = releasePath(release.id);
  if (!result.found) return <>This release doesn’t say.{website && <div className="rd-sources">
    <a href={website} target="_blank" rel="noreferrer"><Globe size={14} />{externalUrlLabel(website)}</a></div>}</>;
  return <>{result.answer}<div className="rd-sources">{result.sources.map((s,i) => {
    const index = s.index ?? 0;
    if (s.type==="document") {
      const url = urls[files[index]?.path];
      return url && <a key={i} href={url+"#page="+(s.page ?? 1)} target="_blank" rel="noreferrer"><FileText size={13} />{s.label}</a>;
    }
    if (s.type==="website") return website && <a key={i} href={website} target="_blank" rel="noreferrer"><Globe size={13}/>{s.label}</a>;
    const audio = s.type==="audio";
    return <Link key={i} onClick={close} to={path+(audio ? "#audio-"+index+":"+(s.time ?? 0) : "#overview")}>
      {audio ? <Volume2 size={13} /> : <FileText size={13} />}{s.label}</Link>;
  })}</div></>;
}

export function AssistantProvider({ children }: {children: ReactNode}) {
  const [enabled,enable] = useState(false);
  const [panel,show] = useState<{ release:Release; summary:boolean }>();
  const [summaries,setSummaries] = useState<Record<string,string[]>>({});
  const [suggestions,setSuggestions] = useState<Record<string,string[]>>({});
  const [history,update] = useState<Record<string,Turn[]>>({});
  const pending = useRef(new Set<string>());
  const last = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  const r = panel?.release;
  const turns = r ? history[r.id] ?? [] : [];
  const waiting = turns.some(t => !t.failed && !t.result);
  const close = () => show(undefined);
  useEffect(() => { close(); },[pathname]);
  useEffect(() => {
    void fetch("/api/reader-ai").then(res => res.ok ? res.json() : null).then(body => enable(body?.enabled === true)).catch(() => {});
  },[]);
  useEffect(() => { last.current?.scrollIntoView({block:"nearest"}); },[history, r?.id]);

  function prepare(id:string) {
    if (!enabled || suggestions[id] || pending.current.has("init"+id)) return;
    pending.current.add("init"+id);
    void request(id).then(data => {
      setSummaries(old => ({ ...old, [id]:data.summary ?? [] }));
      setSuggestions(old => ({ ...old, [id]:data.suggestions ?? [] }));
    }).catch(() => {}).finally(() => pending.current.delete("init"+id));
  }
  async function send(id:string, question:string, retry = false) {
    if (!enabled || pending.current.has(id)) return;
    pending.current.add(id);
    const previous = (history[id] ?? []).slice(0,retry ? -1 : undefined);
    const save = (turn:Turn) => update(all => ({...all,[id]:[...previous,turn]}));
    save({question});
    try { save({question,result:await request(id,question,previous.map(t => t.question))}); }
    catch { save({question,failed:true}); }
    finally { pending.current.delete(id); }
  }
  function open(release:Release,summary=false,question?:string) {
    show({release,summary}); prepare(release.id);
    if (question) void send(release.id,question);
  }
  return <Context.Provider value={{open,enabled,summaries,suggestions,prepare}}>
    {children}
    {r && panel && <Window panel close={close} title={<>{panel.summary ? <><Sparkles size={19} />{enabled ? "AI Summary" : "Summary"}</> :
      <><MessageCircleQuestion size={19} />Ask AI</>}<small>{r.heading}</small></>}>
      {!enabled && !panel.summary ? <Empty icon={MessageCircleQuestion} title="Coming Soon" /> : <>
        <div className="rd-panel-body" aria-live="polite">
          {panel.summary && (summaries[r.id]?.length ? <ul>{summaries[r.id].map(point => <li key={point}>{point}</li>)}</ul> : <p>{r.subheading}</p>)}
          {enabled && !turns.length && <Questions rows={suggestions[r.id]} send={q => void send(r.id,q)} />}
          {turns.map((turn,index) => <div key={index}>
            <div className="rd-question">{turn.question}</div>
            {turn.result ? <AnswerBody release={r} result={turn.result} close={close} /> :
              turn.failed ? <>Couldn’t get an answer.{index===turns.length-1 && <div className="rd-sources">
                <button onClick={() => void send(r.id,turn.question,true)}><RotateCw size={14} />Try Again</button></div>}</> :
                <>Reading the release<span className="rd-dots">...</span></>}
          </div>)}
          <div ref={last} />
        </div>
        {enabled && <footer><Compose busy={waiting} send={q => void send(r.id,q)} /><small>AI can make mistakes. Check the release.</small></footer>}
      </>}
    </Window>}
  </Context.Provider>;
}
