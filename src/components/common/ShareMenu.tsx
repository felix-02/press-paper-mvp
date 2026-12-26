import { useEffect, useRef, useState } from "react";
import { Share2, Check, Copy } from "lucide-react";
import { usePostText } from "@/lib/postTranslation";

interface Channel {
  label: string;
  href?: (url: string, title: string) => string;
  copy?: boolean;
}

const CHANNELS: Channel[] = [
  { label: "WhatsApp", href: (u, t) => `https://wa.me/?text=${encodeURIComponent(`${t} ${u}`)}` },
  { label: "X", href: (u, t) => `https://twitter.com/intent/tweet?text=${encodeURIComponent(t)}&url=${encodeURIComponent(u)}` },
  { label: "Facebook", href: (u) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}` },
  { label: "LinkedIn", href: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}` },
  { label: "Email", href: (u, t) => `mailto:?subject=${encodeURIComponent(t)}&body=${encodeURIComponent(`${t}\n\n${u}`)}` },
  { label: "Copy link", copy: true },
];

/** Share dropdown with real social-share links + copy. */
export function ShareMenu({ url, title, className, reader }: { reader?: boolean; url: string; title: string; className?: string }) {
  const text = usePostText();
  const [open, setOpen] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const onChannel = (c: Channel) => {
    if (c.copy) {
      if (!navigator.clipboard) {
        setCopyState("failed");
        return;
      }
      navigator.clipboard.writeText(url).then(
        () => {
          setCopyState("copied");
          window.setTimeout(() => setCopyState("idle"), 2000);
        },
        () => setCopyState("failed")
      );
      return;
    }
    window.open(c.href!(url, title), "_blank", "noopener,noreferrer");
    setOpen(false);
  };

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return true;
      } catch (error) {
        return error instanceof DOMException && error.name === "AbortError";
      }
    }
    return false;
  };

  return (
    <div ref={ref} onKeyDown={e => { if (e.key === "Escape") setOpen(false); }} className="pp-release-menu-anchor" style={{ position: "relative" }}>
      <button
        type="button"
        className={className ?? "pp-btn pp-btn-outline"}
        onClick={async () => {
          // On mobile, prefer the OS share sheet; otherwise open our menu.
          if (!reader && await nativeShare()) return;
          setOpen((v) => !v);
        }}
      >
        <Share2 size={15} /> {text("Share")}
      </button>

      {open && (
        <div
          className="pp-popover"
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: 0,
            width: 230,
            background: "var(--surface-1)",
            border: "1px solid var(--border)",
            borderRadius: "var(--r-lg)",
            boxShadow: "var(--shadow-lg)",
            padding: 6,
          }}
        >
          {CHANNELS.map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={() => onChannel(c)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 11,
                width: "100%",
                textAlign: "left",
                padding: "9px 10px",
                borderRadius: "var(--r-md)",
                background: "transparent",
                fontSize: 13.5,
                color: "var(--text)",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-2)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <span style={{ width: 26, height: 26, borderRadius: 999, background: "var(--text)", color: "var(--bg)", display: "grid", placeItems: "center", flexShrink: 0 }}>
                {c.copy && copyState === "copied" ? (
                  <Check size={13} strokeWidth={3} />
                ) : (
                  c.copy && reader ? <Copy size={13} /> : <span style={{ fontSize: 11, fontWeight: 700 }}>{c.label[0]}</span>
                )}
              </span>
              {text(c.copy && copyState === "copied" ? reader ? "Link Copied" : "Copied!" : c.copy && copyState === "failed" ? "Copy failed" : reader && c.copy ? "Copy Link" : c.label)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
