import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bell,
  BarChart3,
  Building2,
  ChevronDown,
  LifeBuoy,
  LogOut,
  Mail,
  Moon,
  Search,
  Settings as SettingsIcon,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { InstitutionMark } from "@/components/brand/InstitutionMark";
import { AppearanceOptions } from "@/components/common/AppearanceOptions";
import { Avatar } from "@/components/brand/Avatar";
import { MediaThumb } from "@/components/dashboard/ReleaseBits";
import { Verified } from "@/components/primitives/Bits";
import { useAuth } from "@/auth/AuthProvider";
import { useSearch } from "@/lib/useSearch";
import { useNotifications } from "@/lib/useNotifications";
import { usePublicInstitutions } from "@/lib/usePublicInstitutions";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/useTheme";
import type { Institution } from "@/types";

interface LiveInstitutionIdentity {
  slug: string;
  name?: string;
  verified?: boolean;
  avatar_url?: string | null;
}

export function TopBar({ kind }: { kind: "institution" | "individual" }) {
  const { profile, user, signOut } = useAuth();
  const navigate = useNavigate();
  const { resolvedTheme, toggle: toggleTheme } = useTheme();
  const [identity, setLiveIdentity] = useState<LiveInstitutionIdentity | null>(null);
  const liveIdentity = identity?.slug === profile?.institution_slug ? identity : null;
  const institution: Institution = {
    slug: profile?.institution_slug ?? "institution",
    name: liveIdentity?.name ?? profile?.institution_name ?? "Institution",
    category: "Institution",
    verified: liveIdentity?.verified ?? profile?.verification_status === "verified",
    color: "#606060",
    color2: "#454545",
    mark: "generic",
    avatarUrl: liveIdentity?.avatar_url || profile?.avatar_url || undefined,
  };
  const orgName = institution.name;
  const personName = profile?.full_name?.split(" ")[0] || user?.email?.split("@")[0] || "You";

  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const directory = usePublicInstitutions();
  const results = useSearch(query, directory);
  const notifications = useNotifications();
  const hasSearchResults = results.institutions.length > 0 || results.releases.length > 0;
  const wrapRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const openSearch = useCallback(() => {
    setSearchOpen(true);
    setNotifOpen(false);
    setAccountOpen(false);
    window.requestAnimationFrame(() => searchInputRef.current?.focus());
  }, []);

  // Global search shortcut: "/" or ⌘K / Ctrl+K focuses the search box.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        openSearch();
      } else if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        openSearch();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [openSearch]);

  useEffect(() => {
    const slug = profile?.institution_slug;
    if (kind !== "institution" || !slug || !isSupabaseConfigured || !supabase) {
      setLiveIdentity(null);
      return;
    }
    let active = true;
    const client = supabase;
    void client.rpc("public_institution", { p_slug: slug }).then(async ({ data }) => {
      if (!active) return;
      const row = ((data as LiveInstitutionIdentity[] | null) ?? [])[0] ?? null;
      if (row) {
        setLiveIdentity({ ...row, slug });
        return;
      }
      const { data: avatarUrl } = await client.rpc("institution_avatar_url", { p_slug: slug });
      if (active) setLiveIdentity({ slug, avatar_url: typeof avatarUrl === "string" ? avatarUrl : null });
    });
    return () => {
      active = false;
    };
  }, [kind, profile?.institution_slug, profile?.avatar_url]);

  // Unread tracking: a notification is unread if it's newer than the last time
  // the user opened-then-closed the notifications popup (persisted locally).
  const LAST_SEEN_KEY = `pp_notif_last_seen:${user?.id ?? "signed-out"}`;
  const [lastSeen, setLastSeen] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(LAST_SEEN_KEY) || 0);
    } catch {
      return 0;
    }
  });
  const hasUnread = notifications.some((n) => n.ts > lastSeen);
  const wasNotifOpen = useRef(false);
  useEffect(() => {
    try {
      setLastSeen(Number(localStorage.getItem(LAST_SEEN_KEY) || 0));
    } catch {
      setLastSeen(0);
    }
  }, [LAST_SEEN_KEY]);

  useEffect(() => {
    // When the popup transitions open -> closed, mark everything seen.
    if (wasNotifOpen.current && !notifOpen) {
      const now = Date.now();
      try {
        localStorage.setItem(LAST_SEEN_KEY, String(now));
      } catch {
        /* ignore */
      }
      setLastSeen(now);
    }
    wasNotifOpen.current = notifOpen;
  }, [notifOpen]);

  // close menus on outside click / escape
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
        setNotifOpen(false);
        setAccountOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
        setAccountOpen(false);
        if (accountOpen) accountButtonRef.current?.focus();
        if (searchOpen && searchButtonRef.current?.offsetWidth) searchButtonRef.current.focus();
      }
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [accountOpen, searchOpen]);

  const go = (to: string) => {
    setSearchOpen(false);
    setNotifOpen(false);
    setAccountOpen(false);
    setQuery("");
    navigate(to);
  };

  const logout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setAccountOpen(false);
    try {
      await signOut();
      navigate("/", { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header
      className="pp-topbar"
      ref={wrapRef}
      style={{
        height: "var(--topbar-h)",
        display: "flex",
        alignItems: "center",
        borderBottom: "1px solid var(--border)",
        background: "var(--bg)",
        flexShrink: 0,
        position: "relative",
        zIndex: 30,
      }}
    >
      <div className="pp-topbar-brand">
        <Logo size={kind === "institution" ? 20 : 19} to={kind === "institution" ? "/inst" : "/home"} />
      </div>

      {/* search */}
      <div id="pp-global-search" className="pp-topbar-search" data-open={searchOpen} style={{ flex: 1, display: "flex", justifyContent: "center", padding: kind === "institution" ? "0 72px 0 24px" : "0 24px", position: "relative" }}>
        <div style={{ width: "100%", maxWidth: 540, position: "relative" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              background: "var(--surface-2)",
              border: `1px solid ${searchOpen ? "var(--blue)" : "var(--border)"}`,
              borderRadius: "var(--r-pill)",
              padding: "9px 16px",
              color: "var(--text-faint)",
            }}
          >
            <Search size={16} />
            <input
              ref={searchInputRef}
              aria-label="Search institutions, topics or issues"
              value={query}
              maxLength={100}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
                setNotifOpen(false);
                setAccountOpen(false);
              }}
              onFocus={() => {
                setSearchOpen(true);
                setAccountOpen(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setSearchOpen(false);
                  e.currentTarget.blur();
                }
              }}
              placeholder="Search institutions, topics or issues…"
              style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: "var(--text)", fontSize: 13.5 }}
            />
            {query ? (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear" style={{ color: "var(--text-muted)", display: "grid", placeItems: "center" }}>
                <X size={15} />
              </button>
            ) : (
              <kbd className="pp-kbd" aria-hidden>/</kbd>
            )}
          </div>

          {searchOpen && query.trim() && (
            <div
              className="pp-search-popover pp-popover"
              aria-busy={results.loading}
              aria-live="polite"
              style={{
                position: "absolute",
                top: "calc(100% + 8px)",
                left: 0,
                right: 0,
                background: "var(--surface-1)",
                border: "1px solid var(--border)",
                borderRadius: "var(--r-lg)",
                boxShadow: "var(--shadow-lg)",
                padding: 8,
                maxHeight: "min(440px, calc(100dvh - var(--topbar-h) - 24px))",
                overflowY: "auto",
              }}
            >
              {results.loading && (
                <div
                  role="status"
                  style={{ padding: "11px 14px", color: "var(--text-muted)", fontSize: 13, borderBottom: hasSearchResults || !!results.error ? "1px solid var(--border)" : "none" }}
                >
                  Searching…
                </div>
              )}

              {results.error && (
                <div
                  role="alert"
                  style={{ padding: "11px 14px", color: "var(--red)", fontSize: 13, borderBottom: hasSearchResults ? "1px solid var(--border)" : "none" }}
                >
                  {results.error}{hasSearchResults ? " Showing the results that are available." : ""}
                </div>
              )}

              {results.empty && (
                <div style={{ padding: "20px 14px", textAlign: "center", color: "var(--text-muted)", fontSize: 13.5 }}>
                  No results for “{query}”.
                </div>
              )}

              {hasSearchResults && (
                <>
                  {results.institutions.length > 0 && (
                    <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-faint)", textTransform: "uppercase", letterSpacing: "0", padding: "6px 10px 4px" }}>
                      Institutions
                    </div>
                  )}
                  {results.institutions.map((i) => (
                    <button
                      key={i.slug}
                      type="button"
                      onClick={() => go(`/institution/${i.slug}`)}
                      style={rowStyle}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-2)")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                    >
                      <InstitutionMark institution={i} size={30} />
                      <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", minWidth: 0 }}>
                        <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 13.5, fontWeight: 600 }}>
                          {i.name} {i.verified && <Verified size={11} />}
                        </span>
                        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{i.category}</span>
                      </span>
                    </button>
                  ))}

                  {results.releases.length > 0 && (
                    <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-faint)", textTransform: "uppercase", letterSpacing: "0", padding: "10px 10px 4px" }}>
                      Releases
                    </div>
                  )}
                  {results.releases.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => go(`/release/${r.id}`)}
                      style={rowStyle}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-2)")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                    >
                      <MediaThumb release={r} w={30} h={30} />
                      <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", minWidth: 0 }}>
                        <span style={{ fontSize: 13.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>{r.heading}</span>
                        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{r.institutionName ?? "Institution"} · {r.type}</span>
                      </span>
                    </button>
                  ))}

                  {kind === "individual" && (
                    <button
                      type="button"
                      onClick={() => go(`/explore?q=${encodeURIComponent(query.trim())}`)}
                      style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", marginTop: 4, padding: "10px 10px", borderTop: "1px solid var(--border)", fontSize: 13, fontWeight: 600, color: "var(--blue)" }}
                    >
                      See everything matching “{query.trim().slice(0, 40)}” in Explore
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* right cluster */}
      <div className="pp-topbar-actions" style={{ display: "flex", alignItems: "center", gap: 14, paddingRight: kind === "institution" ? 10 : 22, flexShrink: 0, position: "relative" }}>
        <button
          type="button"
          ref={searchButtonRef}
          className="pp-shell-icon-btn pp-mobile-search-btn"
          aria-label={searchOpen ? "Close search" : "Search"}
          aria-expanded={searchOpen}
          aria-controls="pp-global-search"
          onClick={() => searchOpen ? setSearchOpen(false) : openSearch()}
        >
          {searchOpen ? <X size={17} /> : <Search size={17} />}
        </button>
        {kind === "individual" && (
          <button
            type="button"
            className="pp-shell-icon-btn pp-theme-shortcut"
            aria-label={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} theme`}
            title={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} theme`}
            onClick={() => {
              toggleTheme();
              setSearchOpen(false);
              setNotifOpen(false);
              setAccountOpen(false);
            }}
          >
            {resolvedTheme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        )}

        <div className="pp-notification-anchor">
          <button
            type="button"
            className="pp-shell-icon-btn"
            aria-label="Notifications"
            aria-expanded={notifOpen}
            aria-controls="pp-notifications"
            onClick={() => {
              setNotifOpen((v) => !v);
              setSearchOpen(false);
              setAccountOpen(false);
            }}
            style={{
              position: "relative",
              width: 38,
              height: 38,
              borderRadius: 999,
              display: "grid",
              placeItems: "center",
              color: "var(--text-secondary)",
              border: `1px solid ${notifOpen ? "var(--blue)" : "var(--border)"}`,
              background: "var(--surface-1)",
            }}
          >
            <Bell size={17} />
            {hasUnread && (
              <span style={{ position: "absolute", top: 9, right: 10, width: 7, height: 7, borderRadius: 999, background: "var(--blue)", border: "1.5px solid var(--bg)" }} />
            )}
          </button>

          {notifOpen && (
            <div
              id="pp-notifications"
              className="pp-notification-popover pp-popover"
              style={{
                position: "absolute",
                top: kind === "institution" ? "calc(100% + 14px)" : "calc(100% + 8px)",
                right: 0,
                width: 360,
                background: "var(--surface-1)",
                border: "1px solid var(--border)",
                borderRadius: "var(--r-lg)",
                boxShadow: "var(--shadow-lg)",
                overflow: "hidden",
              }}
            >
              <div className="pp-notification-title">Notifications</div>
              <div className="pp-divided-list" style={{ maxHeight: "min(420px, calc(100dvh - var(--topbar-h) - 80px))", overflowY: "auto" }}>
                {notifications.length === 0 ? (
                  <div className="pp-notification-empty">
                    {kind === "institution" ? "No New Notifications" : "You're all caught up. Follow institutions to get notified of new releases."}
                  </div>
                ) : (
                  notifications.map((n) => {
                    const i: Institution = {
                      slug: n.slug,
                      name: n.institutionName,
                      category: "Institution",
                      verified: n.institutionVerified,
                      color: "#606060",
                      color2: "#454545",
                      mark: "generic",
                      avatarUrl: n.institutionAvatarUrl || directory.institutions.find((entry) => entry.slug === n.slug)?.avatarUrl,
                    };
                    const unread = n.ts > lastSeen;
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => go(`/release/${n.id}`)}
                        style={{
                          display: "flex",
                          gap: 11,
                          alignItems: "flex-start",
                          width: "100%",
                          textAlign: "left",
                          padding: "12px 16px",
                          borderLeft: `3px solid ${unread ? "var(--blue)" : "transparent"}`,
                          background: unread ? "rgba(123, 123, 123, 0.05)" : "transparent",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-2)")}
                        onMouseLeave={(e) => (e.currentTarget.style.background = unread ? "rgba(123, 123, 123, 0.05)" : "transparent")}
                      >
                        <InstitutionMark institution={i} size={32} />
                        <span style={{ minWidth: 0, flex: 1 }}>
                          <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                            <strong style={{ color: "var(--text)" }}>{i.name}</strong> published a new {n.type.toLowerCase()}
                          </span>
                          <span style={{ display: "block", fontSize: 13, fontWeight: 600, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{n.heading}</span>
                          <span style={{ display: "block", fontSize: 11.5, color: "var(--text-muted)", marginTop: 3 }}>{n.time}</span>
                        </span>
                        {unread && <span style={{ width: 7, height: 7, borderRadius: 999, background: "var(--blue)", flexShrink: 0, marginTop: 5 }} />}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <div className="pp-account-wrap">
          <button
            type="button"
            ref={accountButtonRef}
            className="pp-account-pill"
            style={pillStyle}
            aria-label={`Open account options for ${kind === "institution" ? orgName : personName}`}
            aria-expanded={accountOpen}
            aria-controls="pp-account-menu"
            onClick={() => {
              setAccountOpen((open) => !open);
              setSearchOpen(false);
              setNotifOpen(false);
            }}
          >
            {kind === "institution" ? (
              <>
                <InstitutionMark institution={institution} size={29} />
                <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14, fontWeight: 500 }}>
                  {orgName}
                  {institution.verified && <Verified size={15} />}
                </span>
              </>
            ) : (
              <>
                <Avatar size={28} name={personName} src={profile?.avatar_url} />
                <span style={{ fontSize: 13.5, fontWeight: 500 }}>{personName}</span>
              </>
            )}
            <ChevronDown
              size={15}
              color="var(--text-muted)"
              style={{ transform: accountOpen ? "rotate(180deg)" : "none", transition: "transform 150ms ease" }}
            />
          </button>

          {accountOpen && (
            <div id="pp-account-menu" className="pp-account-menu pp-popover pp-rise" role="region" aria-label="Account options">
              {kind === "individual" && (
                <div className="pp-account-menu-header">
                  <strong>{personName}</strong>
                  <span>{user?.email ?? "Individual account"}</span>
                </div>
              )}

              {kind === "institution" ? (
                <>
                  <Link to="/inst/profile" className="pp-account-menu-row" onClick={() => setAccountOpen(false)}>
                    <Building2 size={18} />
                    <span>Profile</span>
                  </Link>
                  <Link to="/inst/settings" className="pp-account-menu-row" onClick={() => setAccountOpen(false)}>
                    <SettingsIcon size={18} />
                    <span>Settings</span>
                  </Link>
                  <Link to="/inst/audience" className="pp-account-menu-row pp-compact-menu-link" onClick={() => setAccountOpen(false)}>
                    <BarChart3 size={16} />
                    <span>Audience</span>
                  </Link>
                </>
              ) : (
                <Link to="/me" className="pp-account-menu-row" onClick={() => setAccountOpen(false)}>
                  <UserRound size={16} />
                  <span>Your profile</span>
                </Link>
              )}

              {kind === "institution" ? (
                <>
                  <Link to="/inst/contact" className="pp-account-menu-row pp-compact-menu-link" onClick={() => setAccountOpen(false)}>
                    <Mail size={16} />
                    <span>Contact Us</span>
                  </Link>
                  <div className="pp-account-menu-row">
                    {resolvedTheme === "dark" ? <Moon size={18} /> : <Sun size={18} />}
                    <span>Appearance</span>
                    <AppearanceOptions compact />
                  </div>
                </>
              ) : (
                <>
                  <Link to="/help" className="pp-account-menu-row pp-compact-menu-link" onClick={() => setAccountOpen(false)}>
                    <LifeBuoy size={16} />
                    <span>Help Centre</span>
                  </Link>

                  <button type="button" className="pp-account-menu-row" onClick={toggleTheme}>
                    {resolvedTheme === "dark" ? <Moon size={16} /> : <Sun size={16} />}
                    <span>Appearance</span>
                    <small>{resolvedTheme === "dark" ? "Dark" : "Light"}</small>
                  </button>
                </>
              )}

              <div className="pp-account-menu-divider" />
              <button
                type="button"
                className="pp-account-menu-row pp-account-menu-danger"
                disabled={signingOut}
                onClick={() => void logout()}
              >
                <LogOut size={kind === "institution" ? 18 : 16} />
                <span>{signingOut ? "Signing out…" : kind === "institution" ? "Sign Out" : "Sign out"}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

const rowStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 11,
  width: "100%",
  textAlign: "left",
  padding: "9px 10px",
  borderRadius: "var(--r-md)",
  background: "transparent",
};

const pillStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 9,
  padding: "4px 10px 4px 4px",
  borderRadius: "var(--r-pill)",
  border: "1px solid var(--border)",
  background: "var(--surface-1)",
};
