import { CircleCheck } from "lucide-react";

export function MessageSent({reference,reset}:{reference:string;reset:()=>void}) {
  return <div className="pp-workspace-sent" role="status">
    <span><CircleCheck size={30} strokeWidth={1.7} aria-hidden="true" /></span>
    <h2>Message Sent</h2>
    <p>Reference {reference}</p>
    <button type="button" className="pp-btn pp-btn-outline" onClick={reset}>Send Another Message</button>
  </div>;
}
