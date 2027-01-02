import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { Busy, Problem } from "@/components/landing/Requests";
import { fieldError } from "@/lib/publicRequests.js";
import { usePageTitle } from "@/lib/usePageTitle";

const retry = "Please try again.";
const duration = <strong>3 to 5 working days</strong>;

async function request(code:string, email?:string) {
  const response = await fetch("/api/unsubscribe",{
    method:"POST",headers:{"Content-Type":"application/json"},referrerPolicy:"no-referrer",
    body:JSON.stringify({action:email === undefined ? "lookup" : "unsubscribe",code,email})
  });
  if (response.status === 404) return null;
  const data = await response.json();
  if (!response.ok || !data?.ok) throw Error(retry);
  return data;
}

export function Unsubscribe() {
  const {hash,search} = useLocation();
  const code = new URLSearchParams(hash.slice(1)).get("code") || new URLSearchParams(search).get("token");
  if (!code || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(code)) return <Navigate replace to="/" />;
  return <Form key={code} code={code} />;
}

function Form({code}:{code:string}) {
  usePageTitle("Unsubscribe");
  const [email,setEmail] = useState("");
  const [state,setState] = useState<"loading"|"invalid"|"failed"|"ready"|"sending"|"done">("loading");
  const [error,setError] = useState("");
  const busy = useRef(false);
  useEffect(()=>{
    if (state !== "loading") return;
    let active = true;
    request(code).then(data=>{
      if (!active) return;
      if (!data?.email) return setState("invalid");
      setEmail(data.email);
      setState("ready");
    }).catch(()=>{ if (active) setState("failed"); });
    return ()=>{ active = false; };
  },[code,state]);

  async function submit(e:FormEvent) {
    e.preventDefault();
    if (busy.current || state !== "ready") return;
    if (fieldError("email",email)) return setError("Please check your email address.");
    busy.current = true;
    setError("");
    setState("sending");
    try {
      setState(await request(code,email.trim()) ? "done" : "invalid");
    } catch {
      setError(retry);
      setState("ready");
    } finally { busy.current = false; }
  }

  if (state === "invalid") return <Navigate replace to="/" />;
  return <div className="mp-page mp-request mp-unsubscribe">
    <Link to="/" className="mp-brand">Presspaper</Link>
    <main>
      {state === "loading" ? <Busy /> : state === "failed" ?
        <button className="mp-button" onClick={()=>setState("loading")}>{retry}</button> :
        state === "done" ? <section className="mp-complete" role="status">
          <span className="mp-ring"><Check size={28} /></span>
          <h1>Request Received</h1>
          <p>We will remove this email address from our list<br /> within {duration}.</p>
          <Link to="/" className="mp-button">Back to Homepage</Link>
        </section> :
        <form onSubmit={submit} noValidate>
          <h1>Unsubscribe</h1>
          <p>We will remove you from our updates<br /> within {duration}.</p>
          <div className="mp-field">
            <label htmlFor="unsubscribe-address">Email Address</label>
            <input id="unsubscribe-address" type="email" autoComplete="email" value={email} required maxLength={254}
              disabled={state==="sending"} aria-invalid={!!error} aria-describedby={error ? "email-error" : undefined}
              onChange={event=>{setEmail(event.target.value);setError("");}} />
            {error && <Problem id="email-error">{error}</Problem>}
          </div>
          <button className="mp-button mp-black" disabled={state==="sending"}>
            Unsubscribe {state==="sending" ? <Busy /> : <ArrowRight size={17} />}
          </button>
        </form>}
    </main>
  </div>;
}
