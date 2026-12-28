import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { X } from "lucide-react";

// Existing Presspaper landing-page policy text, dated 12 June 2026.
export function PolicyDialog() {
  const {hash,pathname,search} = useLocation();
  const navigate = useNavigate();
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = modal.current;
    if (!dialog) return;
    dialog.showModal();
    dialog.scrollTop=0;
    return () => dialog.close();
  },[hash]);
  if (hash !== "#privacy" && hash !== "#cookie") return null;
  const close = () => navigate(pathname+search,{replace:true,preventScrollReset:true});
  return <dialog className="mp-policy" aria-labelledby="policy-title" ref={modal}
    onCancel={e=>{e.preventDefault();close();}} onClick={event=>{
      const link = (event.target as HTMLElement).closest("a");
      if (link) {event.preventDefault();navigate(link.hash,{replace:true,preventScrollReset:true});}
      if (event.target === modal.current) close();
    }}>
    <header>
      <h2 id="policy-title">{hash === "#privacy" ? "Privacy Policy" : "Cookie Policy"}</h2>
      <button aria-label="Close" onClick={close}><X size={20}/></button>
    </header>
    <article>
      <small>Last updated 12 June 2026</small>
      {hash === "#privacy" ? <>
      <h3>1. Who we are</h3>
      <p>Presspaper is operated by <strong>Presspaper Limited</strong> (referred to in this policy as "Presspaper", "we", "us" or "our"), a company registered in England and Wales.</p>
      <p>• <strong>Company number:</strong> 16927395</p>
<p>• <strong>Registered office:</strong> Cardiff, CF10 2FP, United Kingdom</p>
<p>• <strong>Contact email:</strong> info@presspaper.ai</p>
      <p>Presspaper Limited is the <strong>data controller</strong> responsible for your personal data collected through this website (presspaper.ai). We are committed to protecting your privacy and handling your personal data lawfully, fairly and transparently, in accordance with the UK General Data Protection Regulation ("UK GDPR") and the Data Protection Act 2018.</p>
      <p>This policy applies to our pre-launch website, including our launch updates sign-up and our contact form. When the Presspaper platform launches, we will publish an updated privacy policy covering the full service before you create an account.</p>
      <h3>2. Personal data we collect</h3>
      <p>We deliberately collect the minimum personal data necessary to operate this website. Depending on how you interact with us, this may include:</p>
      <p><strong>Information you give us directly:</strong></p>
<p>• <strong>Launch updates sign-up:</strong> your email address, when you ask to receive early access and launch updates.</p>
<p>• <strong>Contact form:</strong> your full name, email address, the subject of your message, and the contents of your message.</p>
<p>• <strong>Correspondence:</strong> any further information you choose to include when you write to us.</p>
      <p><strong>Information collected automatically:</strong></p>
<p>• <strong>Technical data:</strong> your IP address, browser type and version, device type, operating system, and the pages you visit on our site. This is collected through our hosting infrastructure and, where enabled, privacy-respecting analytics (see our <a href="#cookie">Cookie Policy</a> for details).</p>
      <p>We do <strong>not</strong> collect special category data (such as health, religious or political information), and we ask that you do not include such information in messages sent through our contact form.</p>
      <h3>3. How and why we use your personal data</h3>
      <p>We only use your personal data where the law allows us to. The table below sets out the purposes for which we process your data and the lawful basis we rely on under Article 6 of the UK GDPR.</p>
      <div className="mp-table"><table><tbody><tr><th>Purpose</th><th>Data used</th><th>Lawful basis</th></tr>
<tr><td>Sending you early access and launch updates you have signed up for</td><td>Email address</td><td><strong>Consent</strong> — you may withdraw it at any time by clicking "unsubscribe" in any email or contacting us</td></tr>
<tr><td>Responding to enquiries, suggestions and partnership requests submitted through our contact form</td><td>Name, email address, subject, message content</td><td><strong>Legitimate interests</strong> — responding to people who contact us and managing our relationships</td></tr>
<tr><td>Operating, securing and maintaining our website, including preventing fraud, abuse and attacks</td><td>Technical data</td><td><strong>Legitimate interests</strong> — keeping our website secure, available and performing properly</td></tr>
<tr><td>Understanding how our site is used so we can improve it</td><td>Aggregated technical data</td><td><strong>Legitimate interests</strong> — improving our website (and <strong>consent</strong> where any non-essential cookies or similar technologies are used)</td></tr>
<tr><td>Complying with legal obligations, including record-keeping and responding to lawful requests from authorities</td><td>Any of the above, as required</td><td><strong>Legal obligation</strong></td></tr></tbody></table></div>
      <p>Where we rely on legitimate interests, we have balanced those interests against your rights and freedoms and concluded that our processing does not unfairly impact you. You have the right to object at any time (see section 9).</p>
      <p>We will never sell your personal data. We will never share your information with third parties for their own marketing purposes. We send no spam — only the updates you have asked for.</p>
      <h3>4. Who we share your personal data with</h3>
      <p>We share personal data only with trusted service providers ("processors") who help us run this website, and only to the extent necessary. Each is bound by a data processing agreement requiring them to protect your data and act only on our instructions:</p>
      <p>• <strong>Vercel Inc.</strong> — hosts our website and provides the infrastructure through which the site is delivered to you. Vercel may process technical data such as IP addresses in server logs.</p>
<p>• <strong>Resend (Plus Five Five, Inc.)</strong> — delivers our emails, including launch updates and replies to contact form submissions. Resend processes your email address and the content of emails we send you.</p>
      <p>We may also disclose personal data to our professional advisers (lawyers, accountants, insurers) where necessary, to a buyer or successor in the event of a business sale, merger or reorganisation, and to courts, regulators or law enforcement where we are legally required to do so.</p>
      <h3>5. International transfers</h3>
      <p>Some of our service providers, including Vercel and Resend, are based in or process data in the United States. Where your personal data is transferred outside the United Kingdom, we ensure an equivalent level of protection by relying on one or more of the following safeguards:</p>
      <p>• the <strong>UK Extension to the EU–US Data Privacy Framework</strong>, where the provider is certified; and/or</p>
<p>• the <strong>UK International Data Transfer Agreement (IDTA)</strong> or the <strong>UK Addendum to the EU Standard Contractual Clauses</strong>, together with any additional measures required.</p>
      <p>You can contact us at info@presspaper.ai for further information about the safeguards applied to a specific transfer.</p>
      <h3>6. How long we keep your data</h3>
      <p>We keep personal data only for as long as necessary for the purposes described above:</p>
      <p>• <strong>Launch updates list:</strong> until you unsubscribe or ask to be removed, or until the list is retired following launch, whichever is sooner. Unsubscribing takes effect promptly and we suppress (rather than re-add) removed addresses.</p>
<p>• <strong>Contact form enquiries:</strong> for up to <strong>24 months</strong> from our last exchange with you, unless the correspondence relates to a legal matter or ongoing relationship requiring longer retention.</p>
<p>• <strong>Technical and server log data:</strong> for short rolling periods consistent with our hosting provider's standard retention, typically no more than a few months, for security and diagnostic purposes.</p>
      <p>When data is no longer required, we securely delete or anonymise it.</p>
      <h3>7. How we keep your data secure</h3>
      <p>We apply appropriate technical and organisational measures to protect your personal data, including encryption in transit (TLS/HTTPS), access controls limiting who within Presspaper can view your information, and the use of reputable infrastructure providers with strong security accreditations. While no online service can guarantee absolute security, we take the protection of your data seriously and review our measures regularly. If a personal data breach occurs that is likely to result in a risk to your rights, we will notify the Information Commissioner's Office and, where required, you, in accordance with our legal obligations.</p>
      <h3>8. Children</h3>
      <p>This website is not directed at children under the age of 13, and we do not knowingly collect personal data from them. If you believe a child has provided us with personal data, please contact us at info@presspaper.ai and we will delete it.</p>
      <h3>9. Your rights</h3>
      <p>Under the UK GDPR, you have the following rights in relation to your personal data:</p>
      <p>• <strong>Access</strong> — to request a copy of the personal data we hold about you;</p>
<p>• <strong>Rectification</strong> — to ask us to correct inaccurate or incomplete data;</p>
<p>• <strong>Erasure</strong> — to ask us to delete your data in certain circumstances;</p>
<p>• <strong>Restriction</strong> — to ask us to limit how we use your data in certain circumstances;</p>
<p>• <strong>Objection</strong> — to object to processing based on our legitimate interests, and to object at any time to direct marketing;</p>
<p>• <strong>Portability</strong> — to receive the data you provided to us in a structured, commonly used, machine-readable format;</p>
<p>• <strong>Withdraw consent</strong> — where we rely on consent, to withdraw it at any time without affecting the lawfulness of processing before withdrawal.</p>
      <p>To exercise any of these rights, email us at <strong>info@presspaper.ai</strong>. We will respond within one month, and there is normally no fee. We may need to verify your identity before acting on a request.</p>
      <p>You also have the right to lodge a complaint with the UK supervisory authority, the <strong>Information Commissioner's Office (ICO)</strong>: ico.org.uk / 0303 123 1113. We would, however, welcome the chance to address your concerns first.</p>
      <h3>10. Third-party links</h3>
      <p>Our website may contain links to third-party websites, including our social media pages. Clicking those links may allow third parties to collect or share data about you. We do not control these websites and are not responsible for their privacy practices; we encourage you to read their privacy policies.</p>
      <h3>11. Changes to this policy</h3>
      <p>We may update this policy from time to time, for example when we launch the full Presspaper platform or change our service providers. The "Last updated" date at the top of this page shows when it was last revised. Where changes are material, we will take reasonable steps to bring them to your attention, including by email where appropriate.</p>
      <h3>12. Contact us</h3>
      <p>If you have any questions about this policy or how we handle your personal data, contact us at:</p>
      <p><strong>Presspaper Limited</strong><br />Email: <strong>info@presspaper.ai</strong><br />Registered office: Cardiff, CF10 2FP, United Kingdom</p>
      </> : <>
      <h3>1. Introduction</h3>
      <p>This Cookie Policy explains how <strong>Presspaper Limited</strong> ("Presspaper", "we", "us" or "our") (company number 16927395, registered in England and Wales) uses cookies and similar technologies on our website, presspaper.ai. It should be read together with our <a href="#privacy">Privacy Policy</a>, which explains how we handle your personal data more generally.</p>
      <p>We comply with the Privacy and Electronic Communications Regulations 2003 ("PECR") and the UK GDPR. In short: we use as few cookies as possible, and we do not set any non-essential cookies on your device without your consent.</p>
      <h3>2. What are cookies and similar technologies?</h3>
      <p>Cookies are small text files placed on your device (computer, tablet or phone) when you visit a website. They are widely used to make websites work, to remember your preferences, and to provide information to site owners. We also refer in this policy to similar technologies — such as <strong>local storage</strong>, which saves small pieces of information in your browser (for example, your display preferences) without sending them to a server in the way a cookie does.</p>
      <p>Cookies may be:</p>
<p>• <strong>Session cookies</strong> — deleted automatically when you close your browser; or</p>
<p>• <strong>Persistent cookies</strong> — remaining on your device for a set period or until you delete them.</p>
      <p>They may also be <strong>first-party</strong> (set by us) or <strong>third-party</strong> (set by a service provider acting on our behalf).</p>
      <h3>3. The cookies and technologies we use</h3>
      <p>We have deliberately kept our use of cookies minimal. We use the following categories:</p>
      <h4>Strictly necessary</h4>
      <p>These are essential for the website to function and cannot be switched off in our systems. They are usually set in response to actions you take, such as submitting a form, and include cookies that protect the site against malicious traffic. Under PECR, your consent is not required for these.</p>
      <div className="mp-table"><table><tbody><tr><th>Name</th><th>Provider</th><th>Purpose</th><th>Duration</th></tr>
<tr><td>[●]</td><td>Presspaper / Vercel</td><td>Site security, load balancing and protection against malicious requests</td><td>Session</td></tr>
<tr><td>[●]</td><td>Presspaper</td><td>Protecting forms against cross-site request forgery (CSRF)</td><td>Session</td></tr></tbody></table></div>
      <h4>Functional (preferences)</h4>
      <p>These remember choices you make so the site behaves the way you expect.</p>
      <div className="mp-table"><table><tbody><tr><th>Name</th><th>Provider</th><th>Purpose</th><th>Duration</th></tr>
<tr><td>theme (local storage)</td><td>Presspaper</td><td>Remembers your light/dark display preference</td><td>Until cleared by you</td></tr></tbody></table></div>
      <h4>Analytics</h4>
      <p>Where enabled, we use <strong>Vercel Web Analytics</strong>, a privacy-focused analytics service, to understand how visitors use our site in aggregate (for example, which pages are most visited). Vercel Web Analytics is designed to operate <strong>without cookies</strong> and without tracking individual visitors across websites; data is anonymised and aggregated. If we ever introduce analytics tools that do set cookies or otherwise store information on your device, we will only do so with your prior consent and will update this policy and our consent banner accordingly.</p>
      <p>We do <strong>not</strong> use advertising, targeting or social media tracking cookies on this website.</p>
      <h3>4. Your consent</h3>
      <p>When non-essential cookies or similar technologies are in use, you will be asked for your consent via a banner when you first visit our site. You can accept or decline non-essential cookies, and you can change your mind at any time. Strictly necessary cookies do not require consent and will be set regardless, because the site cannot function safely without them.</p>
      <p>Where you submit our contact form, you will also be asked to confirm that you have read this Cookie Policy and our Privacy Policy.</p>
      <h3>5. How to manage and delete cookies</h3>
      <p>You can control cookies through your browser settings, including blocking them or deleting those already set. Note that blocking strictly necessary cookies may prevent parts of the site from working properly. Guidance for the most common browsers:</p>
      <p>• <strong>Google Chrome:</strong> support.google.com/chrome/answer/95647</p>
<p>• <strong>Safari:</strong> support.apple.com/en-gb/guide/safari/sfri11471/mac</p>
<p>• <strong>Mozilla Firefox:</strong> support.mozilla.org/en-US/kb/clear-cookies-and-site-data-firefox</p>
<p>• <strong>Microsoft Edge:</strong> support.microsoft.com/en-us/microsoft-edge/delete-cookies-in-microsoft-edge</p>
      <p>For more information about cookies generally, including how to see what cookies have been set on your device, visit <strong>www.allaboutcookies.org</strong> or the ICO's guidance at <strong>ico.org.uk</strong>.</p>
      <h3>6. Changes to this policy</h3>
      <p>We may update this Cookie Policy from time to time, for example if we change the technologies we use or launch new features. The "Last updated" date at the top shows when it was last revised. Material changes will be reflected in our consent banner where required.</p>
      <h3>7. Contact us</h3>
      <p>If you have any questions about our use of cookies, contact us at:</p>
      <p><strong>Presspaper Limited</strong><br />Email: <strong>info@presspaper.ai</strong><br />Registered office: Cardiff, CF10 2FP, United Kingdom</p>
      </>}
    </article>
  </dialog>;
}
