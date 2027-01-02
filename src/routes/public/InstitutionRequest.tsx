import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Building2, Check, ChevronDown, ChevronUp, ShieldCheck } from "lucide-react";
import { Busy, failed, kinds, Problem, RobotCheck, useRequest } from "@/components/landing/Requests";
import { usePageTitle } from "@/lib/usePageTitle";

const labels = {
  institution:["Institution Name","Enter the name of your institution","organization"],
  category:["Category","Select a category","off"],
  website:["Official Website","Enter your official website","url"],
  name:["Your Name","Enter your full name","name"],
  email:["Official Email","Enter your official email address","email"]
};

function Menu({value,select,invalid,disabled}:{
  value:string; select:(s:string)=>void; invalid:boolean; disabled:boolean;
}) {
  const [index,point] = useState(-1);
  const open = index >= 0;
  const container = useRef<HTMLDivElement>(null);
  const toggle = () => point(open ? -1 : Math.max(0,kinds.findIndex(k => k.name === value)));
  const choose = (i:number) => {select(kinds[i].name);point(-1);};
  useEffect(() => {
    if (!open) return;
    function close(event:PointerEvent) {
      if (!container.current?.contains(event.target as Node)) point(-1);
    }
    document.addEventListener("pointerdown",close);
    return () => document.removeEventListener("pointerdown",close);
  },[open]);
  useEffect(() => {
    if (index >= 0) document.getElementById("option-"+index)?.scrollIntoView({block:"nearest",inline:"nearest"});
  },[index]);
  function keyboard(e:KeyboardEvent) {
    const step = matchMedia("(max-width:640px)").matches ? 1 : 12;
    const keys:Record<string,number> = {ArrowUp:-1,ArrowDown:1,ArrowLeft:-step,ArrowRight:step};
    if (e.key in keys) {
      e.preventDefault();
      if (!open) toggle();
      else point(Math.min(kinds.length-1,Math.max(0,index+keys[e.key])));
    } else if (open && ["Enter"," ","Escape","Home","End"].includes(e.key)) {
      e.preventDefault();
      if (e.key === "Escape") point(-1);
      else if (e.key === "Home") point(0);
      else if (e.key === "End") point(kinds.length-1);
      else choose(index);
    }
  }
  const Arrow = open ? ChevronUp : ChevronDown;
  return <div className="mp-menu" ref={container}>
    <button type="button" id="category" name="category" role="combobox" aria-controls="kinds"
      aria-expanded={open} aria-activedescendant={open ? "option-"+index : undefined} aria-invalid={invalid}
      aria-describedby={invalid ? "error-category" : undefined} disabled={disabled}
      data-empty={!value} onBlur={() => point(-1)} onClick={toggle} onKeyDown={keyboard}>
      {value || labels.category[1]}<Arrow size={17} aria-hidden="true" />
    </button>
    {open && <div id="kinds" role="listbox" aria-label="Category" onMouseDown={e => e.preventDefault()}>
      {kinds.map(({name,Icon},i) => <div key={name} id={"option-"+i} role="option" aria-selected={name === value}
        data-highlighted={i === index} onMouseMove={() => point(i)} onClick={() => choose(i)}>
        <Icon size={17} aria-hidden="true" />{name}
      </div>)}
    </div>}
  </div>;
}

export function InstitutionRequest({brochure = false}:{brochure?:boolean}) {
  const title = brochure ? "Request Personalised Brochure" : "Create an Institution Account";
  usePageTitle(title);
  const {values, fields, change, submit, status, sending, error} = useRequest(brochure ? "brochure" : "account");
  const done = status === "done";
  const Icon = brochure ? Check : ShieldCheck;
  useEffect(() => {
    window.scrollTo(0,0);
    if (done) document.getElementById("request-complete")?.focus();
  },[done]);
  return <div className="mp-page mp-request">
    <Link to="/" className="mp-brand">Presspaper</Link>
    <main>
      {done ? <section className="mp-complete" id="request-complete" tabIndex={-1} role="status">
        <span className="mp-ring"><Icon size={28} /></span>
        <h1>{brochure ? "Thank You" : "Verification in Progress"}</h1>
        <p>{brochure ? "We will send your Personalised Brochure to your official email." :
          "Thank you for choosing Presspaper™. Our team has received your form and will be in touch by email to guide you through the next steps."}</p>
        <Link to="/" className="mp-button">Back to Homepage</Link>
      </section> :
      <form noValidate onSubmit={submit}>
        <h1>{title}</h1>
        {brochure && <p>See What Presspaper™ Can Do for Your Institution</p>}
        {!brochure && <div className="mp-note"><Building2 size={21} />
          Institution accounts are invite-only. We will check your details and send an invite to your official email. If we need more details, we will email you.
        </div>}
        <RobotCheck />
        {fields.map(field => {
          const problem = error(field);
          const [label,placeholder,autoComplete] = labels[field];
          return <div className="mp-field" key={field}>
            <label htmlFor={field}>{label}</label>
            {field === "category" ? <Menu value={values[field]} disabled={sending} invalid={!!problem} select={v => change(field,v)} /> :
              <input name={field} type={field === "email" ? "email" : "text"} inputMode={field === "website" ? "url" : undefined}
                required id={field} value={values[field]} onChange={e => change(field,e.target.value)}
                maxLength={field === "website" ? 2048 : 254} placeholder={placeholder} autoComplete={autoComplete}
                disabled={sending} aria-invalid={!!problem} aria-describedby={problem ? "error-"+field : undefined} />}
            {problem && <Problem id={"error-"+field}>{problem}</Problem>}
          </div>;
        })}
        <small>All fields are required.</small>
        <button className="mp-button mp-black" disabled={sending}>
          {brochure ? "Request Brochure" : "Submit for Verification"} {sending ? <Busy /> : <ArrowRight size={17} />}
        </button>
        {status === "failed" && <Problem>{failed}</Problem>}
        <div className="mp-request-privacy">
          {brochure ? "We use your details to prepare and send your brochure." :
            "We use your details to check your institution and reply to you."}
          <br />Read our <Link to="#privacy" preventScrollReset>Privacy Policy</Link>.
        </div>
        {!brochure && <div className="mp-login">Already have an account? <Link to="/login">Log In</Link></div>}
      </form>}
    </main>
  </div>;
}
