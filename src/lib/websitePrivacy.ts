import website from "@/data/website.json";
import type { PostHog } from "posthog-js";

export const choiceKey = "presspaper-cookies";
export type Settings = {full:boolean;visits:boolean};
type Proof = {id:string;token:string;date:string};
export type Choice = Settings & {date:string;version:string;proof?:Proof;pending?:string};

export function publicPage(path:string) {
  const page = path.replace(/\/+$/,"").toLowerCase() || "/";
  if (/^\/institution\/[^/]+$/.test(page)) return "/institution/:slug";
  return website.pages.includes(page) ? page : "";
}

export function expiresAt(date:string) {
  const then = new Date(date);
  const day = then.getUTCDate();
  then.setUTCMonth(then.getUTCMonth()+7,0);
  then.setUTCDate(Math.min(then.getUTCDate(),day));
  return then.getTime();
}

export function readChoice():Choice|null {
  try {
    const value = JSON.parse(localStorage.getItem(choiceKey) || "null");
    if (value?.version === website.version && typeof value.full === "boolean" &&
        typeof value.visits === "boolean" && typeof value.date === "string" &&
        Date.parse(value.date)<=Date.now() && expiresAt(value.date)>Date.now()) return value;
    if (value) localStorage.removeItem(choiceKey);
  } catch {
    try { localStorage.removeItem(choiceKey); } catch { /* Storage may be disabled. */ }
  }
  return null;
}

function storeChoice(value:Choice) {
  try { localStorage.setItem(choiceKey,JSON.stringify(value)); } catch { /* In-memory choice still applies. */ }
}

export function clearAnalyticsStorage() {
  for (const area of ["localStorage","sessionStorage"] as const) {
    try {
      const storage = window[area];
      for (const key of Object.keys(storage)) {
        if (/^(ph_|__ph_opt_in_out)/.test(key)) storage.removeItem(key);
      }
    } catch { /* A blocked storage area is already unavailable. */ }
  }
}

function send(body:object) {
  return fetch("/api/website",{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),
    credentials:"omit",referrerPolicy:"no-referrer",keepalive:true
  });
}

export function countVisit(page:string,first:boolean) {
  let site = "";
  if (first && document.referrer) {
    try { site = new URL(document.referrer).hostname; } catch { /* No usable referrer. */ }
  }
  void send({action:"visit",page,site}).catch(()=>{});
}

export function retryWithdrawal(choice:Choice) {
  const token = choice.pending;
  if (!token) return;
  void send({action:"withdraw",token}).then(response=>{
    const current = readChoice();
    if (!response.ok || current?.pending !== token) return;
    delete current.pending;
    storeChoice(current);
  }).catch(()=>{}); // Retry on the next page if the server couldn't save it.
}

let active:PostHog | undefined;
let starting:Promise<void>|undefined;
let currentPage = "";
let generation = 0;
let instance = 0;
const host = "https://eu.i.posthog.com";

export function stopAnalytics() {
  currentPage = "";
  generation++;
  starting = undefined;
  const sdk = active;
  active = undefined;
  if (sdk) {
    try {
      sdk.stopSessionRecording();
      sdk.opt_out_capturing();
      void sdk.shutdown().catch(()=>{});
    } catch { /* A provider failure must not prevent local withdrawal. */ }
  }
  clearAnalyticsStorage();
}

export function saveChoice(settings:Settings,previous:Choice|null):Choice {
  const old = readChoice() ?? previous;
  const choice:Choice = {...settings,version:website.version,date:new Date().toISOString()};
  if (settings.full && old?.full && old.proof) choice.proof = old.proof;
  if (old?.pending) choice.pending = old.pending;
  if (!settings.full) {
    stopAnalytics();
    if (old?.proof) choice.pending = old.proof.token;
  }
  storeChoice(choice);
  retryWithdrawal(choice);
  return choice;
}

// Remove query strings, fragments and referral paths from SDK properties too.
function cleanProperties(properties:Record<string,unknown>) {
  for (const [key,value] of Object.entries(properties)) {
    if (typeof value !== "string") continue;
    if (/referrer/i.test(key) && value.includes("://")) {
      try { properties[key] = new URL(value).origin; } catch { delete properties[key]; }
    } else if (/url|href/i.test(key) || /^https?:/.test(value)) {
      properties[key] = value.split(/[?#]/,1)[0];
    }
  }
}

async function start(choice:Choice,epoch:number) {
  const key = import.meta.env.VITE_POSTHOG_KEY;
  // The old US project must never receive events, even from a previous consent.
  if (!key || import.meta.env.VITE_POSTHOG_HOST !== host) return;
  const allowed = () => generation === epoch && !!currentPage && publicPage(location.pathname)===currentPage;
  let proof = choice.proof;
  const fresh = !proof;
  if (proof) {
    // A previous browser choice cannot bypass a disabled project or a recorded withdrawal.
    const response = await send({action:"resume",token:proof.token,version:choice.version});
    if (!response.ok || (await response.json()).id !== proof.id) return;
  } else {
    const response = await send({action:"accept",version:choice.version});
    if (!response.ok) return;
    const data = await response.json();
    if (!data?.enabled || !data.id || !data.token || !allowed()) return;
    proof = {id:data.id,token:data.token,date:data.date};
    choice.proof = proof;
    storeChoice(choice);
  }
  if (!allowed()) return;
  // Runtime import is intentional. No SDK, flags, recorder or EU request before consent.
  const {default:posthog} = await import("posthog-js");
  if (!allowed()) return;
  const client = posthog.init(key,{
    api_host:host,persistence:"localStorage",cookie_expiration:180,
    consent_persistence_name:"ph_presspaper_consent",opt_out_capturing_persistence_type:"localStorage",
    bootstrap:{distinctID:proof.id,isIdentifiedID:false},person_profiles:"always",
    capture_pageview:false,capture_pageleave:false,request_batching:false,
    autocapture:true,mask_all_text:true,mask_all_element_attributes:true,
    disable_session_recording:false,enable_recording_console_log:false,
    session_recording:{
      maskAllInputs:true,maskTextSelector:"[contenteditable]",recordBody:false,recordHeaders:false,
      maskCapturedNetworkRequestFn:()=>null
    },
    disable_capture_url_hashes:true,save_referrer:false,store_google:false,
    capture_performance:false,capture_exceptions:false,capture_dead_clicks:false,
    disable_surveys:true,disable_web_experiments:true,disable_product_tours:true,
    advanced_disable_feature_flags:true,advanced_disable_toolbar_metrics:true,
    before_send(event) {
      if (!event || !allowed()) return null;
      cleanProperties(event.properties);
      if (event.$set) cleanProperties(event.$set);
      if (event.$set_once) cleanProperties(event.$set_once);
      return event;
    }
  },"website"+(++instance));
  if (!client) return;
  active = client;
  if (fresh) client.capture("cookies_accepted",{date:proof.date,version:choice.version});
  client.capture("$pageview",{$current_url:location.origin+currentPage});
}

export function showPage(page:string,choice:Choice|null) {
  if (!page || !choice?.full) {
    if (active || starting || !choice?.full) stopAnalytics();
    return;
  }
  if (currentPage === page && (active || starting)) return;
  currentPage = page;
  if (active) active.capture("$pageview",{$current_url:location.origin+page});
  else if (!starting) {
    const epoch = generation;
    starting = start(choice,epoch).catch(()=>{}).finally(()=>{ if (epoch===generation) starting = undefined; });
  }
}
