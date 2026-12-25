import { useState } from "react";
import { LogOut, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/AuthProvider";
import { AppearanceOptions } from "@/components/common/AppearanceOptions";
import { PageHeader, Panel } from "@/components/dashboard/Panels";
import { InlineSpinner } from "@/components/primitives/Bits";
import { AppShell } from "@/components/shells/AppShell";
import { supabase } from "@/lib/supabase";
import { usePageTitle } from "@/lib/usePageTitle";

export function InstitutionSettings() {
  usePageTitle("Settings");
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const [reset, setReset] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const logout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      navigate("/", { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  const changePassword = async () => {
    if (!supabase || !user?.email || reset === "sending") return;
    setReset("sending");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: window.location.origin + "/reset-password",
      });
      setReset(error ? "error" : "sent");
    } catch {
      setReset("error");
    }
  };

  return (
    <AppShell kind="institution">
      <PageHeader title="Settings" icon={Settings} />
      <Panel title="Account" style={{ marginBottom: 16 }} action={
        <button type="button" className="pp-btn pp-btn-outline" disabled={signingOut} aria-busy={signingOut} onClick={logout}>
          {signingOut ? <><InlineSpinner /> Signing out…</> : <><LogOut size={15} /> Sign Out</>}
        </button>
      }>
        <dl className="pp-settings-account">
          <dt>Email</dt><dd>{user?.email ?? "Unavailable"}</dd>
          <dt>Account Type</dt><dd>Institution</dd>
          <dt>Password</dt>
          <dd>
            <span aria-label="Hidden password">••••••••</span>
            <button type="button" className="pp-btn pp-btn-outline" disabled={!user?.email || reset === "sending" || reset === "sent"}
              aria-busy={reset === "sending"} onClick={changePassword}>
              {reset === "sending" ? <><InlineSpinner /> Sending…</> : "Change Password"}
            </button>
          </dd>
        </dl>
        {reset === "sent" && <p className="pp-password-status" role="status">Check your email for a link to change your password.</p>}
        {reset === "error" && <p className="pp-password-status" role="alert">Couldn't send the password reset email. Please try again.</p>}
      </Panel>
      <Panel title="Appearance">
        <AppearanceOptions />
      </Panel>
    </AppShell>
  );
}
