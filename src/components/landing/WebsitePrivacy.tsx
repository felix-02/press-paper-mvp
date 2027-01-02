import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/AuthProvider";
import { choiceKey, countVisit, expiresAt, publicPage, readChoice, retryWithdrawal, saveChoice, showPage, type Settings } from "@/lib/websitePrivacy";
import { PolicyDialog } from "./PolicyDialog";
import "./marketing.css";

export function WebsitePrivacy() {
  const {ready,user} = useAuth();
  const {pathname,hash,search} = useLocation();
  const navigate = useNavigate();
  const [choice,setChoice] = useState(readChoice);
  const page = ready && !user ? publicPage(pathname) : "";
  const lastVisit = useRef("");
  const settings = hash === "#cookie-settings";
  const policy = hash === "#privacy" || hash === "#cookie";
  const close = ()=>navigate(pathname+search,{replace:true,preventScrollReset:true});

  useLayoutEffect(()=>{
    showPage(page,choice);
    if (page && lastVisit.current !== pathname && choice?.visits !== false) countVisit(page,!lastVisit.current);
    lastVisit.current = page ? pathname : "";
  },[page,pathname,choice]);

  useEffect(()=>{
    const initial = readChoice();
    if (initial?.pending) retryWithdrawal(initial);
    const sync = (event:StorageEvent)=>{
      if (event.key===choiceKey || event.key===null) setChoice(readChoice());
    };
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[]);
  useEffect(()=>{
    if (!choice) return;
    let timer:number;
    const check = ()=>{
      const left = expiresAt(choice.date)-Date.now();
      if (left<=0) setChoice(readChoice());
      else timer = window.setTimeout(check,Math.min(left,86400000));
    };
    check();
    return ()=>window.clearTimeout(timer);
  },[choice]);

  if (!publicPage(pathname)) return null;
  function select(settingsValue:Settings) {
    setChoice(saveChoice(settingsValue,choice));
    if (settings) close();
  }
  if (policy || settings) return <PolicyDialog close={close}>
    {settings && <CookieSettings value={choice ?? {full:false,visits:true}} select={select} />}
  </PolicyDialog>;
  if (!page || choice) return null;
  return <aside className="mp-consent" aria-labelledby="allow-cookies">
    <h2 id="allow-cookies">Allow Cookies</h2>
    <p>We use necessary cookies to make our website work. If you accept, we also see the pages you visit and how you use them, so that we can improve our website. Read our <Link preventScrollReset to="#cookie">Cookie Policy</Link>.</p>
    <div className="mp-choice-buttons">
      <button onClick={()=>select({visits:true,full:false})}>Necessary Only</button>
      <button onClick={()=>select({visits:true,full:true})}>Accept</button>
      <Link to="#cookie-settings" preventScrollReset>Settings</Link>
    </div>
  </aside>;
}

function Toggle({name,on,set}:{name:string;on:boolean;set:(on:boolean)=>void}) {
  return <button type="button" role="switch" aria-label={name} aria-checked={on} onClick={()=>set(!on)}>
    {on ? "On" : "Off"}<span />
  </button>;
}

function CookieSettings({value,select}:{value:Settings;select:(settings:Settings)=>void}) {
  const [visits,visit] = useState(value.visits);
  const [full,analytics] = useState(value.full);
  return <div className="mp-settings">
    <section>
      <div><h3>Necessary Cookies</h3><p>Keep the website safe, keep you logged in and remember your settings and this choice.</p></div>
      <span>Always On</span>
    </section>
    <section>
      <div><h3>Visit Count</h3><p>Counts how often each page is opened. It saves nothing on your device and does not show who you are.</p></div>
      <Toggle name="Visit Count" on={visits} set={visit} />
    </section>
    <section>
      <div><h3>Full Analytics</h3><p>Shows us the pages you visit, what you press and a replay of your visit. We hide what you type.</p></div>
      <Toggle name="Full Analytics" on={full} set={analytics} />
    </section>
    <div className="mp-choice-buttons">
      <button onClick={()=>select({visits,full})}>Save My Choice</button>
      <button onClick={()=>select({visits:true,full:true})}>Accept All</button>
    </div>
    <small>Read our <Link to="#cookie" preventScrollReset>Cookie Policy</Link>.</small>
  </div>;
}
