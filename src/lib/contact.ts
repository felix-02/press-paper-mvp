import { useRef, useState } from "react";
import { supabase } from "./supabase";

export interface ContactMessage {
  name: string;
  email: string;
  subject: string;
  message: string;
  company: string;
}

// A retry after a lost response must return the saved reference.
export function useSubmissionId() {
  const last = useRef<{body:string;id?:string}>();
  return (data:object) => {
    const body = JSON.stringify(data);
    if (last.current?.body !== body) last.current = {body,id:crypto.randomUUID?.()};
    return last.current.id;
  };
}

export function useContact(workspace = false) {
  const submissionId = useSubmissionId();
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const busy = useRef(false);
  async function submit(form:ContactMessage) {
    if (busy.current) return;
    busy.current = true;
    setError("");
    setSending(true);
    const failed = "Could not send your message. Please try again.";
    try {
      const headers:Record<string,string> = {"Content-Type":"application/json"};
      if (workspace) {
        const session = await supabase?.auth.getSession();
        const token = session?.data.session?.access_token;
        if (!token) throw Error(failed);
        headers.Authorization = "Bearer " + token;
      }
      const response = await fetch("/api/contact", {
        method:"POST", headers,
        body:JSON.stringify({...form,submissionId:submissionId(form)})
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok || !/^PP-\d{4,}$/.test(data.reference)) {
        setError(data.error || failed);
        return;
      }
      setReference(data.reference);
    } catch {
      setError(failed);
    } finally {
      busy.current = false;
      setSending(false);
    }
  }
  // Unmount the form hook after success so a new message has a fresh ID.
  return {reference,submit,sending,error,setError};
}
