import { useEffect, useRef, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { PreviousPolicy } from "./PreviousPolicy";
import { PrivacyPolicy, CookiePolicy } from "./Policies";

// Production switches both policies together after the London cutover checks.
// Local previews use the date in the supplied reference.
const published = import.meta.env.VITE_POLICY_DATE || (import.meta.env.DEV ? "2027-01-01" : "");
const updated = /^\d{4}-\d\d-\d\d$/.test(published) && Number.isFinite(Date.parse(published))
  ? new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"Europe/London"}).format(new Date(published)) : "";

export function PolicyDialog({children,close}:{children:ReactNode;close:()=>void}) {
  const {hash} = useLocation();
  const navigate = useNavigate();
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog = modal.current!;
    dialog.showModal();
    dialog.scrollTop = 0;
    return ()=>dialog.close();
  },[hash]);
  const privacy = hash === "#privacy";
  const settings = hash === "#cookie-settings";
  return <dialog className="mp-policy" aria-labelledby="policy-title" ref={modal}
    onCancel={e=>{e.preventDefault();close();}} onClick={event=>{
      const link = (event.target as HTMLElement).closest("a");
      if (link?.hash && !event.defaultPrevented) {event.preventDefault();navigate(link.hash,{replace:true,preventScrollReset:true});}
      if (event.target === modal.current) close();
    }}>
    <header>
      <h2 id="policy-title">{settings ? "Cookie Settings" : privacy ? "Privacy Policy" : "Cookie Policy"}</h2>
      <button aria-label="Close" onClick={close}><X size={20}/></button>
    </header>
    {settings ? children : <article>
      {updated ? <>
        <small>Last updated: {updated}</small>
        {privacy ? <PrivacyPolicy /> : <CookiePolicy />}
      </> : <PreviousPolicy hash={hash} />}
    </article>}
  </dialog>;
}
