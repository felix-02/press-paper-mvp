import { NavLink } from "react-router-dom";
import { House, Compass, Bookmark, Plus, ListChecks, User, Mail } from "lucide-react";
import { NavItem, SidebarCaption, SidebarToggle } from "./NavItem";
import { InstitutionMark } from "@/components/brand/InstitutionMark";
import { Verified } from "@/components/primitives/Bits";
import { useAppStore } from "@/store/useAppStore";
import { useReader } from "@/components/reader/ReaderSession";
import type { Institution } from "@/types";

function FollowedRow({ institution: i }: { institution: Institution }) {
  return (
    <NavLink to={`/institution/${i.slug}`} style={{ display: "block" }}>
      {({ isActive }) => (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "7px 11px",
            borderRadius: "var(--r-sm)",
            background: isActive ? "var(--surface-3)" : "transparent",
          }}
          onMouseEnter={(e) => {
            if (!isActive) e.currentTarget.style.background = "var(--surface-2)";
          }}
          onMouseLeave={(e) => {
            if (!isActive) e.currentTarget.style.background = "transparent";
          }}
        >
          <InstitutionMark institution={i} size={22} />
          <span
            style={{
              flex: 1,
              fontSize: 13,
              color: isActive ? "var(--text)" : "var(--text-secondary)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {i.name}
          </span>
          {i.verified && <Verified size={12} />}
        </div>
      )}
    </NavLink>
  );
}

export function SidebarIndividual({ collapsed = false, onToggle }: { collapsed?: boolean; onToggle?: () => void }) {
  const { lists, manage, directory } = useReader() ?? { lists: [], directory: [], manage: () => {} };
  const ic = 18;
  const followed = useAppStore(s => s.followedSlugs);
  const bySlug = new Map(directory.map(org => [org.slug, org]));
  const institutions = [...followed].reverse().flatMap(slug => bySlug.get(slug) ?? []).slice(0, 8);
  return (
    <aside
      className="pp-sidebar pp-sidebar-shell"
      aria-label="Personal workspace"
      style={{
        width: "var(--sidebar-w)",
        flexShrink: 0,
        borderRight: "1px solid var(--border)",
        background: "var(--sidebar-bg)",
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        padding: "16px 12px 14px",
      }}
    >
      <nav className="pp-sidebar-nav" aria-label="Personal navigation" style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <NavItem collapsed={collapsed} to="/home" end icon={<House size={ic} />} label="Home" />
        <NavItem collapsed={collapsed} to="/explore" icon={<Compass size={ic} />} label="Explore" />
        <NavItem collapsed={collapsed} to="/saved" icon={<Bookmark size={ic} />} label="Saved" />
        <NavItem collapsed={collapsed} to="/watchlists" end icon={<ListChecks size={ic} />} label="Watchlists" />
        {!collapsed && <>
          {lists.slice(0, 5).map(list => (
            <NavLink key={list.id} to={"/watchlists/" + list.id} className="rd-nav-list">
              <span>{list.name}</span><small>{list.items.length}</small>
            </NavLink>
          ))}
          <button className="rd-nav-list" onClick={() => manage({ mode: "create" })}><Plus size={14} /> Create Watchlist</button>
        </>}
        <NavItem collapsed={collapsed} to="/profile" icon={<User size={ic} />} label="Profile" />
      </nav>
      {!collapsed && institutions.length > 0 && <div className="rd-followed">
        <SidebarCaption>Followed Institutions</SidebarCaption>
        {institutions.map(org => <FollowedRow key={org.slug} institution={org} />)}
      </div>}
      <div style={{ marginTop: "auto", paddingTop: 16 }}>
        <NavItem collapsed={collapsed} to="/contact" icon={<Mail size={18} />} label="Contact Us" />
        {onToggle && <SidebarToggle collapsed={collapsed} onToggle={onToggle} />}
      </div>
    </aside>
  );
}
