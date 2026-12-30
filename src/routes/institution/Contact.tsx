import { useState, type FormEvent } from "react";
import { FieldError } from "@/components/reader/UI";
import { Lock, Mail, Send } from "lucide-react";
import { useAuth } from "@/auth/AuthProvider";
import { Avatar } from "@/components/brand/Avatar";
import { PageHeader } from "@/components/dashboard/Panels";
import { InlineSpinner } from "@/components/primitives/Bits";
import { AppShell } from "@/components/shells/AppShell";
import { MessageSent } from "@/components/common/MessageSent";
import { useContact } from "@/lib/contact";
import { useOrg } from "@/lib/useOrg";
import { usePageTitle } from "@/lib/usePageTitle";

export function InstitutionContact({ individual = false }: { individual?: boolean }) {
  usePageTitle("Contact Us");
  const [version,reset] = useState(0);
  return <AppShell kind={individual ? "individual" : "institution"}>
    <PageHeader title="Contact Us" icon={Mail} />
    <section className="pp-card pp-card-pad">
      <ContactForm key={version} individual={individual} reset={() => reset(v => v+1)} />
    </section>
  </AppShell>;
}

function ContactForm({individual,reset}:{individual:boolean;reset:()=>void}) {
  const {reference,sending,submit:send,error,setError} = useContact(true);
  const { profile, user } = useAuth();
  const org = useOrg();
  const name = individual ? profile?.full_name?.trim() || user?.email || "" : profile?.institution_name?.trim() || org.slug || "";
  const email = user?.email ?? "";
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [checked, validate] = useState(false);
  if (reference) return <MessageSent reference={reference} reset={reset} />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    if (individual) {
      validate(true);
      if (!subject.trim() || !message.trim()) return;
    }
    if (!name || !email) return setError("Your organisation name or email is unavailable.");
    if (!subject.trim() || !message.trim()) return setError("Enter a subject and a message.");
    await send({ name, email, subject: subject.trim(), message, company: "" });
  }

  return (
    <form className="pp-workspace-contact" onSubmit={submit} noValidate={individual} aria-labelledby="contact-title">
      <h2 id="contact-title">Send a Message</h2>
      <div>
        <span id="contact-from">From</span>
        <div className="pp-workspace-sender" role="group" aria-labelledby="contact-from">
          <Avatar name={name} src={individual ? profile?.avatar_url : org.avatarUrl} size={34} />
          <div><strong>{name}</strong><span>{email}</span></div>
          <Lock size={15} aria-label="Sender details are locked" />
        </div>
      </div>
      <label>Subject
        <input className="pp-input" placeholder="Enter a short subject" value={subject} maxLength={individual ? 100 : 200} aria-invalid={checked && !subject.trim()} required disabled={sending}
          onChange={(event) => setSubject(event.target.value)} />
        {checked && !subject.trim() && <FieldError>Enter a Subject</FieldError>}
      </label>
      <label>Message
        <textarea className="pp-input" placeholder="Write your message" value={message} rows={8} maxLength={individual ? 2000 : 5000} aria-invalid={checked && !message.trim()} required disabled={sending}
          onChange={(event) => setMessage(event.target.value)} />
        {checked && !message.trim() && <FieldError>Enter a Message</FieldError>}
      </label>
      {error && <p role="alert">{individual ? "Message Not Sent" : error}</p>}
      <button className="pp-btn pp-btn-primary" type="submit" disabled={sending} aria-busy={sending}>
        {sending ? <><InlineSpinner /> Sending…</> : <><Send size={16} /> {individual && error ? "Try Again" : "Send Message"}</>}
      </button>
    </form>
  );
}
