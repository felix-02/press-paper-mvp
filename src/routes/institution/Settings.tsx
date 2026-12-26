import { useState } from "react";
import { LogOut, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/auth/AuthProvider";
import { AppearanceOptions } from "@/components/common/AppearanceOptions";
import { PageHeader } from "@/components/dashboard/Panels";
import { InlineSpinner } from "@/components/primitives/Bits";
import { AppShell } from "@/components/shells/AppShell";
import { supabase } from "@/lib/supabase";
import { usePageTitle } from "@/lib/usePageTitle";

export function InstitutionSettings({ individual = false }: { individual?: boolean }) {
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
      navigate(individual ? "/login" : "/", { replace: true });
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
    <AppShell kind={individual ? "individual" : "institution"}>
      <PageHeader title="Settings" icon={Settings} />
      <section className="pp-card pp-settings-card">
        <header>
          <h2>Account</h2>
          <button type="button" className="pp-btn pp-btn-outline" disabled={signingOut} aria-busy={signingOut} onClick={logout}>
            {signingOut ? <><InlineSpinner /> Signing out…</> : <><LogOut size={15} /> Sign Out</>}
          </button>
        </header>
        <dl className="pp-settings-account">
          <div><dt>Email</dt><dd>{user?.email ?? "Unavailable"}</dd></div>
          <div><dt>Account Type</dt><dd>{individual ? "Individual" : "Institution"}</dd></div>
          <div>
            <dt>Password</dt>
            <dd>
              <span aria-label="Hidden password">••••••••••••</span>
              <button type="button" className="pp-btn pp-btn-outline" disabled={!user?.email || reset === "sending" || reset === "sent"}
                aria-busy={reset === "sending"} onClick={changePassword}>
                {reset === "sending" ? <><InlineSpinner /> Sending…</> : "Change Password"}
              </button>
            </dd>
          </div>
        </dl>
        {reset === "sent" && <p className="pp-password-status" role="status">Check your email for a link to change your password.</p>}
        {reset === "error" && <p className="pp-password-status" role="alert">Couldn't send the password reset email. Please try again.</p>}
      </section>
      <section className="pp-card pp-settings-card">
        <h2>Appearance</h2>
        <AppearanceOptions />
      </section>
    </AppShell>
  );
}
