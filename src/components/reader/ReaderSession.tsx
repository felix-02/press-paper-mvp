import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { ProtectedRoute } from "@/auth/ProtectedRoute";
import { useAuth } from "@/auth/AuthProvider";
import { AppShell } from "@/components/shells/AppShell";
import { supabase } from "@/lib/supabase";
import { useAppStore } from "@/store/useAppStore";
import { collectRows, useLoad } from "@/lib/reader";
import { publicInstitutionFromRow, type PublicInstitution, type PublicInstitutionRow } from "@/lib/usePublicInstitutions";
import { Loading, Retry } from "./UI";
import { WatchlistWindow, type Manage } from "./Watchlists";
import { AssistantProvider } from "./Assistant";
import "./reader.css";

export type List = { id: string; name: string; items: string[] };
export type ReaderDetails = {
  username: string | null; created_at: string; birth_year: number | null;
  place_code: string | null; place_name: string | null; profession: string | null; interests: string[];
};
type DirectoryRow = PublicInstitutionRow & { types: string[] | null };
export type Organisation = PublicInstitution & { types: string[] | null };
interface Session {
  lists: List[];
  directory: Organisation[];
  details: ReaderDetails;
  platform: string[];
  setDetails: (details: ReaderDetails) => void;
  manage: (action: Manage) => void;
  toggle: (list: string, release: string) => void;
  touch: (id: string) => void;
  loading: boolean;
  error: string | null;
}
const Context = createContext<Session | null>(null);
export const useReader = () => useContext(Context)!;

export function ReaderLayout() {
  const { user, profile, profileReady } = useAuth();
  const { pathname } = useLocation();
  const personal = /^\/(home|saved|profile|watchlists?|settings|explore|me)(\/|$)/.test(pathname);
  if (!profileReady && (personal || pathname.startsWith("/release/"))) {
    return <div className="pp-app-min" style={{ padding:28 }}><Loading /></div>;
  }
  if (!user || profile?.role !== "individual") return <Outlet />;
  // Let the existing access screen handle suspended accounts and admin redirects.
  return <ProtectedRoute role={personal ? "individual" : undefined}>
    <SessionData key={user.id} id={user.id} />
  </ProtectedRoute>;
}

async function loadData(id: string) {
  const db = supabase!;
  const [directory, lists, details, platform] = await Promise.all([
    collectRows<DirectoryRow>((start,end) => db.rpc("reader_directory").range(start,end)),
    collectRows<List>((start,end) => db.rpc("reader_watchlists").range(start,end)), db.rpc("reader_details").single<ReaderDetails>(),
    db.from("platform_release_types").select("name").order("created_at"),
  ]);
  if (details.error || platform.error || useAppStore.getState().userId !== id) throw Error("Could not load workspace");
  return {
    directory: directory.map(row => ({ ...publicInstitutionFromRow(row), types: row.types })),
    lists, details: details.data,
    platform: platform.data.map(row => String(row.name)),
  };
}

function SessionData({ id }: { id: string }) {
  const state = useLoad(() => loadData(id), id);
  const library = useAppStore(s => s.libraryStatus);
  const [lists, setLists] = useState<List[]>();
  const [details, setDetails] = useState<ReaderDetails>();
  const [action, manage] = useState<Manage | null>(null);
  const pending = useRef(new Set<string>());
  const { pathname } = useLocation();
  const navigate = useNavigate();
  useEffect(() => manage(null), [pathname]);

  if (state.error || library === "error") return <AppShell kind="individual"><Retry retry={() => {
    if (library === "error") window.location.reload();
    else state.retry();
  }}/></AppShell>;
  if (!state.data || library === "loading") return <AppShell kind="individual"><Loading /></AppShell>;
  const current = lists ?? state.data.lists;
  const bump = (list: List) => setLists(prev => [list, ...(prev ?? current).filter(l => l.id !== list.id)]);
  function touch(listId: string) {
    const list = current.find(l => l.id === listId);
    if (!list) return;
    bump(list);
    void supabase!.rpc("touch_watchlist", { list_id: listId }).then(() => {});
  }
  async function toggle(listId: string, release: string) {
    const key = listId + release;
    const list = current.find(l => l.id === listId);
    if (!list || pending.current.has(key)) return;
    pending.current.add(key);
    const removing = list.items.includes(release);
    const index = list.items.indexOf(release);
    bump({ ...list, items: removing ? list.items.filter(v => v !== release) : [release, ...list.items] });
    const row = { watchlist_id: listId, release_id: release };
    try {
      const table = supabase!.from("watchlist_items");
      const { error } = removing ? await table.delete().match(row) : await table.insert(row);
      if (error) throw error;
    } catch {
      setLists(prev => prev?.map(item => {
        if (item.id !== listId) return item;
        const items = item.items.filter(v => v !== release);
        if (removing) items.splice(index, 0, release);
        return { ...item, items };
      }));
      useAppStore.getState().pushToast({ title: "Couldn’t Update Watchlist", variant: "error" });
    } finally { pending.current.delete(key); }
  }
  return <Context.Provider value={{ ...state.data, lists: current, details: details ?? state.data.details, setDetails,
    manage, toggle, touch, error: null, loading: false }}>
    <AssistantProvider>
      <Outlet />
      {action && <WatchlistWindow action={action} close={() => manage(null)} saved={(list, removed) => {
        if (removed) {
          setLists(current.filter(l => l.id !== list.id));
          if (pathname === "/watchlists/" + list.id) navigate("/watchlists", { replace: true });
        } else bump(list);
        manage(null);
      }} />}
    </AssistantProvider>
  </Context.Provider>;
}
