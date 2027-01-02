import { Link } from "react-router-dom";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowRight, Clock, Lock, Mail, Send, ShieldCheck } from "lucide-react";
import { PrelaunchFooter, PrelaunchHeader } from "@/components/landing/PrelaunchChrome";
import { InlineSpinner } from "@/components/primitives/Bits";
import { MessageSent } from "@/components/common/MessageSent";
import { useContact, type ContactMessage } from "@/lib/contact";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INFO = [
  { icon: Mail, title: "Email Us", body: "info@presspaper.ai" },
  { icon: Clock, title: "Response Time", body: "We usually reply within 1 to 2 working days." },
  { icon: ShieldCheck, title: "Your Privacy Matters", body: "We use your details only to reply to you. We will never sell your information." },
];

function ContactForm({reset}:{reset:()=>void}) {
  const {reference,submit:send,sending,error,setError:fail} = useContact();
  const [form, setForm] = useState<ContactMessage>({ name: "", email: "", subject: "", message: "", company: "" });
  const [agree, setAgree] = useState(false);
  const update = (key: keyof ContactMessage) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    fail("");
  };
  if (reference) return <div className="pp-contact-card pp-contact-done">
    <MessageSent reference={reference} reset={reset} />
  </div>;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    if (!form.name.trim()) return fail("Please enter your name.");
    if (!EMAIL_RE.test(form.email.trim())) return fail("Please enter a valid email address.");
    if (!form.message.trim()) return fail("Please enter a message.");
    if (!agree) return fail("Please confirm you have read the Privacy Policy and Cookie Policy.");

    await send(form);
  };

  return (
    <div className="pp-contact-card">
      <div className="pp-contact-form-title">
        <span><Send size={22} strokeWidth={1.7} /></span>
        <h2>Send Us a Message</h2>
      </div>
      <form onSubmit={(event) => void submit(event)} noValidate>
          <label className="pp-contact-field">Full Name
            <input value={form.name} onChange={update("name")} maxLength={200} placeholder="Enter your full name" autoComplete="name" />
          </label>
          <label className="pp-contact-field">Email Address
            <input type="email" value={form.email} onChange={update("email")} maxLength={320} placeholder="Enter your email address" autoComplete="email" />
          </label>
          <label className="pp-contact-field">Subject
            <input value={form.subject} onChange={update("subject")} maxLength={200} placeholder="Enter the subject" />
          </label>
          <label className="pp-contact-field">Message
            <textarea value={form.message} onChange={update("message")} maxLength={5000} rows={5} placeholder="Type your message here..." />
          </label>
          <input className="pp-capture-honeypot" value={form.company} onChange={update("company")} tabIndex={-1} autoComplete="off" aria-hidden="true" />

          <label className="pp-contact-agree">
            <input type="checkbox" checked={agree} onChange={(event) => setAgree(event.target.checked)} />
            <span>I have read the <Link to="#privacy" preventScrollReset>Privacy Policy</Link> and <Link to="#cookie" preventScrollReset>Cookie Policy</Link>.</span>
          </label>

          {error && <span className="pp-contact-error" role="alert">{error}</span>}
          <button className="pp-btn pp-btn-primary pp-contact-submit" type="submit" disabled={sending}>
            {sending ? <InlineSpinner /> : <>Send Message <ArrowRight size={18} /></>}
          </button>
          <span className="pp-capture-privacy"><Lock size={13} /> We respect your privacy. No spam, ever.</span>
      </form>
    </div>
  );
}

export function Contact() {
  const [version, reset] = useState(0);
  return (
    <div className="pp-prelaunch" data-theme="light">
      <PrelaunchHeader />
      <main className="pp-contact-main">
        <div className="pp-prelaunch-container pp-contact-grid">
          <section className="pp-contact-info">
            <span className="pp-prelaunch-eyebrow">CONTACT US</span>
            <h1>We’d Love to Hear from You</h1>
            <p className="pp-contact-lead">Have a question, a suggestion or a partnership opportunity? Send us a message and our team will reply.</p>
            <hr />
            <div className="pp-contact-info-list">
              {INFO.map(({ icon: Icon, title, body }) => (
                <div key={title} className="pp-contact-info-row">
                  <span><Icon size={20} strokeWidth={1.7} /></span>
                  <div><strong>{title}</strong><p>{body}</p></div>
                </div>
              ))}
            </div>
          </section>
          <section><ContactForm key={version} reset={() => reset(v => v+1)} /></section>
        </div>
      </main>
      <PrelaunchFooter />
    </div>
  );
}
