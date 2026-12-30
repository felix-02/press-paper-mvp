import { currentUKYear } from "@/lib/ukYear";
import { Link } from "react-router-dom";
import { SiInstagram, SiSnapchat, SiTiktok, SiX, SiYoutube } from "react-icons/si";
import { PolicyDialog } from "./PolicyDialog";
import "./marketing.css";

export function PrelaunchHeader() {
  return <header className="mp-bar mp-dark">
    <div className="mp-width">
      <Link className="mp-brand" to="/" onClick={() => window.scrollTo(0,0)}>Presspaper</Link>
      <nav aria-label="Primary navigation">
        <Link to="/contact">Contact</Link>
        <Link to="/login">Log In</Link>
      </nav>
    </div>
  </header>;
}

const SOCIALS = [
  { icon: SiInstagram, label: "Instagram", href: "https://www.instagram.com/presspaperai/" },
  { icon: SiSnapchat, label: "Snapchat", href: "https://www.snapchat.com/@presspaper?sender_web_id=c95e01d1-5d89-4bdc-8eff-613e08b84ed5" },
  { icon: SiTiktok, label: "TikTok", href: "https://www.tiktok.com/@presspaper" },
  { icon: SiX, label: "X", href: "https://x.com/presspaperai" },
  { icon: SiYoutube, label: "YouTube", href: "https://www.youtube.com/@PresspaperAI" },
] as const;

export function PrelaunchFooter() {
  return (
    <footer className="mp-footer">
      <div className="mp-width mp-footer-main">
        <div className="mp-footer-grid">
          <div className="mp-footer-brand">
            <div className="mp-footer-heading"><strong>Presspaper</strong></div>
            <p>Stay Informed. Stay Ahead.</p>
          </div>
          <div>
            <div className="mp-footer-heading"><h3>Company</h3></div>
            <Link to="/contact">Contact</Link>
          </div>
          <div className="mp-footer-legal">
            <div className="mp-footer-heading"><h3>Legal</h3></div>
            <Link to="#privacy">Privacy Policy</Link>
            <Link to="#cookie">Cookie Policy</Link>
          </div>
          <div>
            <div className="mp-footer-heading"><h3>Follow Us</h3></div>
            <div className="mp-socials">
              {SOCIALS.map(({ icon: Icon, label, href }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
                  <Icon size={16} />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="mp-copyright">© {currentUKYear()} Presspaper. All Rights Reserved.</div>
      <PolicyDialog />
    </footer>
  );
}
