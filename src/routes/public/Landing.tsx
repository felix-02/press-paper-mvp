import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowRight, Check, Lock, Mail } from "lucide-react";
import { PrelaunchHeader, PrelaunchFooter } from "@/components/landing/PrelaunchChrome";
import { Busy, failed, kinds, Problem, RobotCheck, useRequest } from "@/components/landing/Requests";
import { usePageTitle } from "@/lib/usePageTitle";

function Actions() {
  return <div className="mp-actions">
    <Link className="mp-button mp-white" to="/create-account">Create an Institution Account <ArrowRight size={17} /></Link>
    <Link className="mp-button" to="/request-brochure">Request Personalised Brochure</Link>
  </div>;
}
const motion = () => matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";

function Institutions() {
  const rail = useRef<HTMLDivElement>(null);
  const [ends,set] = useState({start:true,end:false});
  useEffect(() => {
    const node = rail.current!;
    const check = () => set({start:node.scrollLeft <= 1,end:node.scrollWidth - node.clientWidth - node.scrollLeft <= 1});
    const observer = new ResizeObserver(check);
    observer.observe(node);
    node.addEventListener("scroll",check);
    return () => {observer.disconnect();node.removeEventListener("scroll",check);};
  },[]);
  function move(direction:number) {
    const node = rail.current!;
    const width = node.children[1].getBoundingClientRect().left - node.children[0].getBoundingClientRect().left;
    node.scrollBy({left:direction * width * (matchMedia("(max-width: 640px)").matches ? 1 : 4),behavior:motion()});
  }
  return <section className="mp-institutions mp-width">
    <div className="mp-row">
      <div><h2>Institutions are the Publishers</h2><p>If your updates affect people’s lives, you are welcome here.</p></div>
      <div className="mp-arrows">
        <button aria-label="Previous categories" disabled={ends.start} onClick={() => move(-1)}><ArrowLeft /></button>
        <button aria-label="Next categories" disabled={ends.end} onClick={() => move(1)}><ArrowRight /></button>
      </div>
    </div>
    <div className="mp-rail" ref={rail} tabIndex={0} role="region" aria-label="Institution categories">
      {kinds.map(({name,body,Icon}) => <article key={name}>
        <Icon size={28} aria-hidden="true" /><h3>{name}</h3><p>{body}</p>
      </article>)}
    </div>
  </section>;
}

function Updates() {
  const {submit,change,status,sending,error,values} = useRequest("updates");
  const done = status === "done";
  const Icon = done ? Check : Mail;
  const problem = error("email") || (status === "failed" ? failed : "");
  return <section className="mp-updates" id="updates" aria-live="polite" tabIndex={-1}>
    <div><span className="mp-ring"><Icon size={24} /></span>
      <div><h3>{done ? "Thank You" : "Be the First to Know"}</h3>
        <p>{done ? "We will email you with early access and important updates from Presspaper™." :
          "Share your email to get early access to Presspaper™ and important updates along the way."}</p>
      </div>
    </div>
    {!done && <form noValidate onSubmit={submit}>
      <RobotCheck />
      <div className="mp-email" data-error={!!problem}>
        <input type="email" name="email" autoComplete="email" aria-label="Enter your email address" aria-invalid={!!problem}
          placeholder="Enter your email address" value={values.email} disabled={sending} onChange={e => change("email",e.target.value)} />
        <button className="mp-button mp-black" disabled={sending}>{sending ? <Busy /> : "Get Updates"}</button>
      </div>
      {problem && <Problem>{problem}</Problem>}
      <small><Lock size={14} /><span>We respect your privacy. No spam, ever.<br />
        You can unsubscribe at any time. Read our <Link to="#privacy" preventScrollReset>Privacy Policy</Link>.</span></small>
    </form>}
  </section>;
}

function NewspaperSlider() {
  const first = "The Modern Day Newspaper";
  const second = "Built for the Age of Artificial Intelligence";
  return <div className="mp-newspaper">
    <span className="sr-only">{first}. {second}.</span>
    <div aria-hidden="true">
      {Array.from({length:16},(_,i) => <span key={i}><i />{first}<i />{second}</span>)}
    </div>
  </div>;
}

export function Landing() {
  usePageTitle();
  useEffect(() => { window.scrollTo(0,0); },[]);
  function updates() {
    const section = document.getElementById("updates")!;
    (section.querySelector<HTMLInputElement>("input[type=email]") ?? section).focus({preventScroll:true});
    section.scrollIntoView({block:"center",behavior:motion()});
  }
  return <div className="mp-page">
    <PrelaunchHeader />
    <main>
      <NewspaperSlider />
      <section className="mp-dark mp-intro">
        <div className="mp-hero mp-width">
          <div className="mp-bubbles"><span>Free to Publish</span><span>Now Onboarding Institutions</span></div>
          <h1>A Direct Line Between Institutions<br /> and the People They Serve</h1>
        </div>
        <div className="mp-strip"><div className="mp-width">
          <div><h3>For Institutions</h3><Actions /></div>
          <div><h3>For People</h3><button className="mp-button" onClick={updates}>Get Updates <ArrowDown size={17} /></button></div>
        </div></div>
      </section>
      <section className="mp-statement"><div className="mp-width">
        <h2>Every day, decisions are made that shape your life. <span>Most of them never reach you.</span></h2>
        <p>Presspaper™ delivers them directly to you, in the institutions’ own words.</p>
      </div></section>
      <Institutions />
      <section className="mp-people mp-width">
        <div className="mp-row"><h2>People are the Participants</h2>
          <p>Follow the institutions that matter to you and get updates directly from them, all in one place and easy to understand.</p>
        </div>
        {import.meta.env.VITE_BACK_SOON === "true" ? <h2 id="updates" tabIndex={-1}>Back Soon</h2> : <Updates />}
      </section>
      <section className="mp-dark mp-close">
        <div className="mp-width">
          <h2>Create an Account.<br /> Get Verified. Start Publishing.</h2>
          <p>Free for Every Institution</p>
          <Actions />
        </div>
      </section>
    </main>
    <PrelaunchFooter />
  </div>;
}
