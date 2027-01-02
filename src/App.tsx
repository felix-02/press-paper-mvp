import { InstitutionRequest } from "@/routes/public/InstitutionRequest";
import { LockedReport, proLocked } from "@/components/dashboard/Pro";
import { createBrowserRouter, createRoutesFromElements, RouterProvider, Outlet, Route, Navigate, useSearchParams, useLocation, useNavigate, useParams } from "react-router-dom";
import { useEffect } from "react";
import { ToastHost } from "@/components/primitives/ToastHost";
import { AuthProvider } from "@/auth/AuthProvider";
import { ProtectedRoute } from "@/auth/ProtectedRoute";
import { WebsitePrivacy } from "@/components/landing/WebsitePrivacy";
import { Unsubscribe } from "@/routes/public/Unsubscribe";
import { Help } from "@/routes/Help";
import { ReaderLayout } from "@/components/reader/ReaderSession";
import { ReaderInstitution } from "@/routes/individual/ReaderInstitution";
import { WatchlistView, Watchlists } from "@/routes/individual/WatchlistView";

// Public
import { Landing } from "@/routes/public/Landing";
import { SignUp } from "@/routes/public/SignUp";
import { Login } from "@/routes/public/Login";
import { ExploreSources } from "@/routes/public/ExploreSources";
import { ResetPassword } from "@/routes/public/ResetPassword";
import { Contact } from "@/routes/public/Contact";

// Individual
import { Home } from "@/routes/individual/Home";
import { Explore, Directory, AllCategories } from "@/routes/individual/Explore";
import { Saved } from "@/routes/individual/Saved";
import { Profile as IndividualProfile } from "@/routes/individual/Profile";
import { InstitutionPublic } from "@/routes/individual/InstitutionPublic";
import { FullRelease } from "@/routes/individual/FullRelease";

// Institution
import { Dashboard } from "@/routes/institution/Dashboard";
import { Publish } from "@/routes/institution/Publish";
import { Releases } from "@/routes/institution/Releases";
import { Analytics } from "@/routes/institution/Analytics";
import { Audience } from "@/routes/institution/Audience";
import { Profile as InstitutionProfile } from "@/routes/institution/Profile";
import { InstitutionContact } from "@/routes/institution/Contact";
import { InstitutionSettings } from "@/routes/institution/Settings";
import { InstitutionOnboarding } from "@/routes/institution/Onboarding";
import { InstitutionTeam } from "@/routes/institution/Team";
import { PlatformAdmin } from "@/routes/admin/PlatformAdmin";
import { JoinOrg } from "@/routes/institution/Join";
import { InstitutionInvite } from "@/routes/institution/InstitutionInvite";
import { PendingReview } from "@/routes/institution/PendingReview";
import { useAuth } from "@/auth/AuthProvider";
import { useOrg } from "@/lib/useOrg";
import { isReleaseUuid, releasePath } from "@/lib/releaseUrls";

/**
 * Forces approved institution owners through guided onboarding before the
 * workspace. Unapproved accounts never reach onboarding — they see the
 * under-review screen instead (see ActiveInstitutionRoute).
 */
function OnboardingGate() {
  const { profile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (!profile) return;
    const needsOnboarding =
      profile.role === "institution"
      && profile.verification_status === "verified"
      && !profile.onboarding_complete;
    if (needsOnboarding && location.pathname.startsWith("/inst") && location.pathname !== "/inst/team") {
      navigate("/onboarding", { replace: true });
    }
  }, [profile, location.pathname, navigate]);
  return null;
}

/** Local/static-host fallback; Vercel serves production `/r/:id` via its API rewrite. */
function SharedReleaseFallback() {
  const { id = "" } = useParams();
  return <Navigate to={isReleaseUuid(id) ? releasePath(id) : "/"} replace />;
}

/**
 * Wraps every institution screen. Order matters:
 *   1. wait for organisation data,
 *   2. unapproved organisations see only the under-review holding screen —
 *      no workspace access of any kind until a platform admin approves,
 *   3. members without an active seat land on the team screen.
 */
function ActiveInstitutionRoute({ children, teamScreen = false }: { children: React.ReactNode; teamScreen?: boolean }) {
  const { configured } = useAuth();
  const org = useOrg();
  if (!configured) return <>{children}</>;
  if (org.loading) {
    return (
      <div role="status" aria-label="Checking organisation access" style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--bg)" }}>
        <div style={{ width: 30, height: 30, borderRadius: 999, border: "3px solid var(--surface-3)", borderTopColor: "var(--blue)", animation: "pp-spin 0.8s linear infinite" }} />
      </div>
    );
  }
  if (org.error) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--bg)", padding: 24 }}>
        <div className="pp-card" role="alert" style={{ width: "100%", maxWidth: 460, padding: 28, textAlign: "center" }}>
          <h1 style={{ fontSize: 19, fontWeight: 700 }}>Organisation access unavailable</h1>
          <p style={{ marginTop: 8, color: "var(--text-secondary)", fontSize: 14 }}>{org.error}</p>
          <button type="button" className="pp-btn pp-btn-primary" onClick={() => void org.refresh()} style={{ marginTop: 18 }}>Try again</button>
        </div>
      </div>
    );
  }
  if (org.available && !org.verified) return <PendingReview onRefresh={org.refresh} />;
  if (!teamScreen && !org.active) return <Navigate to="/inst/team" replace />;
  return <>{children}</>;
}

function Workspace() {
  const {pathname} = useLocation();
  if (import.meta.env.VITE_BACK_SOON === "true" && pathname !== "/") {
    return <main className="mp-page mp-request"><h1>Back Soon</h1></main>;
  }
  return <><WebsitePrivacy /><OnboardingGate /><Outlet /><ToastHost /></>;
}

function LegacyProfile() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const tab = params.get("tab")?.toLowerCase();
  if (!tab && pathname === "/profile") return <IndividualProfile />;
  return <Navigate replace to={tab === "saved" ? "/saved" : tab === "following" ? "/profile/following" : "/profile"} />;
}

function LegacyList() {
  const { id } = useParams();
  return <Navigate replace to={"/watchlists/" + id} />;
}

function ReaderPage({ page }: { page: "contact" | "help" | "institution" }) {
  const { profile, profileReady } = useAuth();
  if (!profileReady) return null;
  const individual = profile?.role === "individual";
  if (page === "contact") return individual ? <InstitutionContact individual /> : <Contact />;
  if (page === "help") return individual ? <Navigate replace to="/contact" /> : <Help />;
  return individual || profile?.role === "institution" ? <ReaderInstitution /> : <InstitutionPublic />;
}

const router = createBrowserRouter(createRoutesFromElements(
  <Route element={<Workspace />}>
    {/* Public (pure-black marketing + auth) — open */}
    <Route path="/" element={<Landing />} />
    <Route path="/unsubscribe" element={<Unsubscribe />} />
    <Route path="/signup" element={<Navigate to="/create-account" replace />} />
    <Route path="/create-account" element={<InstitutionRequest key="account" />} />
    <Route path="/request-brochure" element={<InstitutionRequest key="brochure" brochure />} />
    <Route path="/invite-signup" element={<SignUp />} />
    <Route path="/login" element={<Login />} />
    <Route path="/reset-password" element={<ResetPassword />} />
    <Route path="/admin/login" element={<Navigate to="/login" replace />} />
    <Route path="/sources" element={<ExploreSources />} />
    <Route path="/r/:id" element={<SharedReleaseFallback />} />

    <Route element={<ReaderLayout />}>
      <Route element={<ProtectedRoute role="individual"><Outlet /></ProtectedRoute>}>
        <Route path="/home" element={<Home />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/explore/categories" element={<AllCategories />} />
        <Route path="/explore/institutions" element={<Directory />} />
        <Route path="/saved" element={<Saved />} />
        <Route path="/watchlists" element={<Watchlists />} />
        <Route path="/watchlists/:id" element={<WatchlistView />} />
        <Route path="/profile" element={<LegacyProfile />} />
        <Route path="/profile/following" element={<Directory following />} />
        <Route path="/settings" element={<InstitutionSettings individual />} />
        <Route path="/me" element={<LegacyProfile />} />
        <Route path="/watchlist/:id" element={<LegacyList />} />
      </Route>
      <Route path="/institution/:slug" element={<ReaderPage page="institution" />} />
      <Route path="/help" element={<ReaderPage page="help" />} />
      <Route path="/contact" element={<ReaderPage page="contact" />} />
      <Route path="/release/:id" element={<ProtectedRoute><FullRelease /></ProtectedRoute>} />
    </Route>

    {/* Institution — requires an institution session (LIVE mode) */}
    <Route path="/inst" element={<ProtectedRoute role="institution"><ActiveInstitutionRoute><Dashboard /></ActiveInstitutionRoute></ProtectedRoute>} />
    <Route path="/inst/publish" element={<ProtectedRoute role="institution"><ActiveInstitutionRoute><Publish /></ActiveInstitutionRoute></ProtectedRoute>} />
    <Route path="/inst/publish/:id" element={<ProtectedRoute role="institution"><ActiveInstitutionRoute><Publish /></ActiveInstitutionRoute></ProtectedRoute>} />
    <Route path="/inst/releases" element={<ProtectedRoute role="institution"><ActiveInstitutionRoute><Releases /></ActiveInstitutionRoute></ProtectedRoute>} />
    <Route path="/inst/analytics" element={<ProtectedRoute role="institution"><ActiveInstitutionRoute>{proLocked ? <LockedReport name="Analytics" /> : <Analytics />}</ActiveInstitutionRoute></ProtectedRoute>} />
    <Route path="/inst/audience" element={<ProtectedRoute role="institution"><ActiveInstitutionRoute>{proLocked ? <LockedReport name="Audience" /> : <Audience />}</ActiveInstitutionRoute></ProtectedRoute>} />
    <Route path="/inst/profile" element={<ProtectedRoute role="institution"><ActiveInstitutionRoute><InstitutionProfile /></ActiveInstitutionRoute></ProtectedRoute>} />
    <Route path="/inst/contact" element={<ProtectedRoute role="institution"><ActiveInstitutionRoute><InstitutionContact /></ActiveInstitutionRoute></ProtectedRoute>} />
    <Route path="/inst/settings" element={<ProtectedRoute role="institution"><ActiveInstitutionRoute><InstitutionSettings /></ActiveInstitutionRoute></ProtectedRoute>} />
    <Route path="/inst/team" element={<ProtectedRoute role="institution"><ActiveInstitutionRoute teamScreen><InstitutionTeam /></ActiveInstitutionRoute></ProtectedRoute>} />
    <Route path="/admin" element={<ProtectedRoute admin><PlatformAdmin /></ProtectedRoute>} />
    <Route path="/onboarding" element={<ProtectedRoute role="institution"><ActiveInstitutionRoute><InstitutionOnboarding /></ActiveInstitutionRoute></ProtectedRoute>} />
    <Route path="/join/:token" element={<JoinOrg />} />
    <Route path="/institution-invite/:token" element={<InstitutionInvite />} />

    {/* Anything else returns to the public landing — never a dead end */}
    <Route path="*" element={<Navigate to="/" replace />} />
  </Route>
), { future: { v7_relativeSplatPath: true } });

export default function App() {
  return <AuthProvider><RouterProvider router={router} future={{ v7_startTransition: true }} /></AuthProvider>;
}
