import { useEffect, useRef, useState } from "react";
import { Languages, Check, Search, ChevronDown, ChevronUp } from "lucide-react";
import { LANGUAGES, postLanguageCode } from "@/data/languages";
import { usePostText } from "@/lib/postTranslation";

export function LanguageMenu({
  value,
  onChange,
  busy,
  languages = LANGUAGES,
  reader = false,
}: {
  value: string;
  onChange: (lang: string) => void;
  busy?: boolean;
  languages?: string[];
  reader?: boolean;
}) {
  const text = usePostText();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const names = reader || value === "English" ? null : new Intl.DisplayNames(postLanguageCode(value), { type: "language" });
  const label = (language: string) => names?.of(postLanguageCode(language)) ?? language;
  const search = q.trim().toLowerCase();
  const filtered = languages.filter(language => language.toLowerCase().includes(search) || label(language).toLowerCase().includes(search));

  return (
    <div ref={ref} onKeyDown={e => { if (e.key === "Escape") setOpen(false); }} style={{ position: "relative" }}>
      <button
        type="button"
        aria-expanded={open} onClick={() => setOpen((v) => !v)}
        className="pp-btn pp-btn-outline"
        style={{ fontWeight: 500 }}
      >
        {!reader && <Languages size={15} />}
        {busy ? text("Translating…") : reader ? value : value === "English" ? text("Translate") : label(value)}
        {reader && (open ? <ChevronUp size={16} /> : <ChevronDown size={16} />)}
      </button>

      {open && (
        <div
          className="pp-popover pp-language-popover"
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: 0,
            width: reader ? "100%" : 268,
            background: "var(--surface-1)",
            border: "1px solid var(--border)",
            borderRadius: "var(--r-lg)",
            boxShadow: "var(--shadow-lg)",
            overflow: "hidden",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", borderBottom: "1px solid var(--border)", color: "var(--text-faint)" }}>
            <Search size={15} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={reader ? "Search languages..." : text("Search languages…")}
              autoFocus
              style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: "var(--text)", fontSize: 13.5 }}
            />
          </div>
          <div style={{ maxHeight: 280, overflowY: "auto", padding: 6 }}>
            {filtered.length === 0 ? (
              <div style={{ padding: "16px 12px", fontSize: 13, color: "var(--text-muted)", textAlign: "center" }}>{text("No match")}</div>
            ) : (
              filtered.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => {
                    onChange(l);
                    setOpen(false);
                    setQ("");
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    width: "100%",
                    textAlign: "left",
                    padding: "8px 10px",
                    borderRadius: "var(--r-md)",
                    fontSize: 13.5,
                    color: "var(--text)",
                    background: l === value ? "var(--surface-2)" : "transparent",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-2)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = l === value ? "var(--surface-2)" : "transparent")}
                >
                  {label(l)}
                  {l === value && <Check size={14} color="var(--blue)" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
