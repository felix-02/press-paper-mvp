import { useSubmissionId } from "@/lib/contact";
import { useRef, useState, type FormEvent } from "react";
import { Landmark, HeartPulse, Shield, GraduationCap, TrainFront, Zap, Building2, Flag, Siren, Scale, Banknote, Gavel, ScrollText, Vote, Leaf, House, Briefcase, HandHeart, Library, Trophy, Church, Anchor, Crown, Globe, CircleAlert, LoaderCircle } from "lucide-react";
import data from "@/data/institutionKinds.json";
import { fieldError, fieldsFor, type RequestKind, type RequestField } from "@/lib/publicRequests.js";

const icons = { Landmark, HeartPulse, Shield, GraduationCap, TrainFront, Zap, Building2, Flag, Siren, Scale, Banknote, Gavel, ScrollText, Vote, Leaf, House, Briefcase, HandHeart, Library, Trophy, Church, Anchor, Crown, Globe };
export const kinds = data.map(k => ({...k, Icon:icons[k.icon as keyof typeof icons]}));
export const failed = "Something went wrong. Please try again.";

export function useRequest(type:RequestKind) {
  const [values, set] = useState({institution:"",category:"",website:"",name:"",email:""});
  const [attempt, check] = useState(false);
  const [status, update] = useState<"idle"|"sending"|"failed"|"done">("idle");
  const submissionId = useSubmissionId();
  const inFlight = useRef(false);
  const fields = fieldsFor(type);
  const error = (field:RequestField) => {
    const invalid = fieldError(field,values[field]);
    return type === "updates" && invalid ? "Please check your email address." : invalid;
  };
  const change = (field:RequestField, value:string) => {
    set(previous => ({...previous,[field]:value}));
    if (status === "failed") update("idle");
  };
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlight.current) return;
    check(true);
    const invalid = fields.find(error);
    if (invalid) {
      e.currentTarget.querySelector<HTMLElement>("[name="+invalid+"]")?.focus();
      return;
    }
    inFlight.current = true;
    update("sending");
    const company = new FormData(e.currentTarget).get("company");
    const answers = Object.fromEntries(fields.map(key => [key, values[key].trim()]));
    try {
      const response = await fetch("/api/requests", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({type,company,...answers,submissionId:submissionId(answers)})
      });
      if (!response.ok || !(await response.json()).ok) throw Error();
      update("done");
    } catch {
      update("failed");
      inFlight.current = false;
    }
  }
  return {fields, values, change, submit, status, sending:status === "sending", error:(field:RequestField) => attempt ? error(field) : ""};
}

export function RobotCheck() {
  return <input type="text" aria-hidden="true" className="mp-trap" name="company" tabIndex={-1} autoComplete="off" />;
}
export function Problem({children,id}:{children:string;id?:string}) {
  return <div id={id} className="mp-error" role="alert"><CircleAlert size={14} />{children}</div>;
}
export function Busy() {
  return <LoaderCircle size={17} className="animate-spin" aria-label="Sending" />;
}
