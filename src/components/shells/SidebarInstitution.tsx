import { useLocation } from "react-router-dom";
import { ProLabel, proLocked } from "@/components/dashboard/Pro";
import {
  LayoutDashboard,
  PenSquare,
  FileText,
  BarChart3,
  Users,
  UserCog,
  Building2,
  Settings,
  Mail,
} from "lucide-react";
import { NavItem, SidebarCaption, SidebarToggle } from "./NavItem";
import { useInstitutionStats } from "@/lib/useInstitutionStats";

export function SidebarInstitution({ collapsed = false, onToggle }: { collapsed?: boolean; onToggle?: () => void }) {
  const ic = 18;
  const { pathname } = useLocation();
  const locked = proLocked && /^\/inst\/(analytics|audience)\/*$/i.test(pathname);
  const stats = useInstitutionStats(0, !locked);
  const live = stats.live && stats.loaded && !stats.error;
  const PUBLISHING_STATUS: { label: string; value: string; color?: string }[] = !live
    ? [
        { label: "Drafts", value: "—" },
        { label: "Scheduled", value: "—" },
        { label: "Published", value: "—" },
        { label: "Total Releases", value: "—" },
      ]
    : [
        { label: "Drafts", value: String(stats.draftCount) },
        { label: "Scheduled", value: String(stats.scheduledCount) },
        { label: "Published", value: String(stats.publishedCount), color: "var(--green)" },
        { label: "Total Releases", value: String(stats.releaseCount) },
      ];
  return (
    <aside
      className="pp-sidebar pp-sidebar-shell"
      aria-label="Institution workspace"
      style={{
        width: "var(--sidebar-w)",
        flexShrink: 0,
        borderRight: "1px solid var(--border)",
        background: "var(--sidebar-bg)",
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        padding: "25px 12px 14px",
      }}
    >
      <nav className="pp-sidebar-nav" aria-label="Institution navigation" style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {!collapsed && <SidebarCaption>Publishing</SidebarCaption>}
        <NavItem collapsed={collapsed} to="/inst" end icon={<LayoutDashboard size={ic} />} label="Dashboard" />
        <NavItem collapsed={collapsed} to="/inst/publish" icon={<PenSquare size={ic} />} label="Publish" />
        <NavItem collapsed={collapsed} to="/inst/releases" icon={<FileText size={ic} />} label="Releases" />

        <div style={{ height: 8 }} />
        {!collapsed && <SidebarCaption>Insights</SidebarCaption>}
        <NavItem collapsed={collapsed} to="/inst/analytics" icon={<BarChart3 size={ic} />} label="Analytics" trailing={proLocked && <ProLabel />} tooltip={proLocked ? "Analytics, Pro" : undefined} />
        <NavItem collapsed={collapsed} to="/inst/audience" icon={<Users size={ic} />} label="Audience" trailing={proLocked && <ProLabel />} tooltip={proLocked ? "Audience, Pro" : undefined} />

        <div style={{ height: 8 }} />
        {!collapsed && <SidebarCaption>Organisation</SidebarCaption>}
        <NavItem collapsed={collapsed} to="/inst/profile" icon={<Building2 size={ic} />} label="Profile" active={pathname.startsWith("/institution/") || pathname.startsWith("/release/")} />
        <NavItem collapsed={collapsed} to="/inst/team" icon={<UserCog size={ic} />} label="Team" />
        <NavItem collapsed={collapsed} to="/inst/settings" icon={<Settings size={ic} />} label="Settings" />
      </nav>

      {!collapsed && (
        <>
          <div style={{ height: 1, background: "var(--border)", margin: "24px 8px 18px" }} />
          <SidebarCaption>Publishing status</SidebarCaption>
          <div className="pp-sidebar-status" style={{ display: "flex", flexDirection: "column", gap: 10, padding: "0 11px" }}>
            {PUBLISHING_STATUS.map((s) => (
              <div key={s.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{s.label}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: s.color ?? "var(--text)" }}>{s.value}</span>
              </div>
            ))}
          </div>
        </>
      )}

      <div style={{ marginTop: "auto", paddingTop: 16 }}>
        <NavItem collapsed={collapsed} to="/inst/contact" icon={<Mail size={ic} />} label="Contact Us" />
        {onToggle && <SidebarToggle collapsed={collapsed} onToggle={onToggle} />}
      </div>
    </aside>
  );
}
