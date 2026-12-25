import { useState, type FormEvent } from "react";
import { CheckCircle2, Lock, Mail, Send } from "lucide-react";
import { useAuth } from "@/auth/AuthProvider";
import { Avatar } from "@/components/brand/Avatar";
import { PageHeader } from "@/components/dashboard/Panels";
import { InlineSpinner } from "@/components/primitives/Bits";
import { AppShell } from "@/components/shells/AppShell";
import { sendContactMessage } from "@/lib/contact";
import { useOrg } from "@/lib/useOrg";
import { usePageTitle } from "@/lib/usePageTitle";

export function InstitutionContact() {
  usePageTitle("Contact Us");
  const { profile, user } = useAuth();
  const org = useOrg();
  const name = profile?.institution_name?.trim() || org.slug || "";
  const email = user?.email ?? "";
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState<string>();
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const sending = status === "sending";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    if (!name || !email) return setError("Your organisation name or email is unavailable.");
    if (!subject.trim() || !message.trim()) return setError("Enter a subject and a message.");
    setError("");
    setStatus("sending");
    try {
      const code = await sendContactMessage({ name, email, subject: subject.trim(), message: message.trim(), company: "" });
      setReference(code);
      setStatus("sent");
      setSubject("");
      setMessage("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not send your message. Please try again.");
      setStatus("idle");
    }
  }

  return (
    <AppShell kind="institution">
      <PageHeader title="Contact Us" icon={Mail} />
      <section className="pp-card pp-card-pad">
        {status === "sent" ? (
          <div className="pp-workspace-sent" role="status">
            <span><CheckCircle2 size={30} strokeWidth={1.7} aria-hidden="true" /></span>
            <h2>Message Sent</h2>
            {reference && <p>Reference {reference}</p>}
            <button type="button" className="pp-btn pp-btn-outline" onClick={() => setStatus("idle")}>
              Send Another Message
            </button>
          </div>
        ) : (
          <form className="pp-workspace-contact" onSubmit={submit} aria-labelledby="contact-title">
            <h2 id="contact-title">Send a Message</h2>
            <div>
              <span id="contact-from">From</span>
              <div className="pp-workspace-sender" role="group" aria-labelledby="contact-from">
                <Avatar name={name} src={org.avatarUrl} size={34} />
                <div><strong>{name}</strong><span>{email}</span></div>
                <Lock size={15} aria-label="Sender details are locked" />
              </div>
            </div>
            <label>Subject
              <input className="pp-input" placeholder="Enter a short subject" value={subject} maxLength={200} required disabled={sending}
                onChange={(event) => setSubject(event.target.value)} />
            </label>
            <label>Message
              <textarea className="pp-input" placeholder="Write your message" value={message} rows={8} maxLength={5000} required disabled={sending}
                onChange={(event) => setMessage(event.target.value)} />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="pp-btn pp-btn-primary" type="submit" disabled={sending} aria-busy={sending}>
              {sending ? <><InlineSpinner /> Sending…</> : <><Send size={16} /> Send Message</>}
            </button>
          </form>
        )}
      </section>
    </AppShell>
  );
}
