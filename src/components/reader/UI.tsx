import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, CircleAlert, Compass, SearchX, X, type LucideIcon } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useTheme } from "@/lib/useTheme";
import { Skeleton } from "@/components/primitives/Skeleton";

export function Back({ to, label = "Back" }: { to?: string; label?: string }) {
  const navigate = useNavigate();
  return <button className="rd-back" onClick={() => {
    if (to) navigate(to);
    else if (window.history.state?.idx > 0) navigate(-1);
    else navigate("/home", { replace: true });
  }}><ArrowLeft size={16} />{label}</button>;
}

export function Empty({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return <section className="pp-card rd-empty"><span><Icon size={24} /></span><h2>{title}</h2>{children}</section>;
}
export function ExploreLink() {
  return <Link className="pp-btn pp-btn-outline" to="/explore"><Compass size={16} />Explore</Link>;
}
export function NoMatches({ clear }: { clear: () => void }) {
  return <Empty icon={SearchX} title="No Matching Releases"><button className="pp-btn pp-btn-outline" onClick={clear}>Clear Filters</button></Empty>;
}
export function Loading() {
  return <div className="rd-stack" role="status" aria-label="Loading">
    {[0,1,2].map(i => <div key={i} className="pp-card rd-loading">
      <Skeleton w="26%" h={16} /><Skeleton w="75%" h={20} /><Skeleton w="48%" h={14} />
    </div>)}
  </div>;
}
export function Retry({ retry }: { retry: () => void }) {
  return <Empty icon={CircleAlert} title="Couldn’t Load This Page"><button className="pp-btn pp-btn-outline" onClick={retry}>Try Again</button></Empty>;
}
export function FieldError({ children }: { children: ReactNode }) {
  return <span role="alert" className="rd-error"><CircleAlert size={14} />{children}</span>;
}

// Native modal dialogs keep keyboard focus inside and return focus to the opener.
export function Window({ title, close, children, panel = false }: { title: ReactNode; close: () => void; children: ReactNode; panel?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-initial]")?.focus();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} data-theme={resolvedTheme} aria-labelledby={heading} className={"rd-window" + (panel ? " rd-panel" : "")}
    onCancel={e => { e.preventDefault(); close(); }}
    onMouseDown={e => { if (e.target === e.currentTarget) close(); }}>
    <div className="rd-window-inner">
      <header><h2 id={heading}>{title}</h2><button onClick={close} aria-label="Close"><X size={19} /></button></header>
      {children}
    </div>
  </dialog>;
}

export function usePopup() {
  const [open, set] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => { if (!ref.current?.contains(e.target as Node)) set(false); };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") { set(false); ref.current?.querySelector("button")?.focus(); }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return { open, set, ref };
}
