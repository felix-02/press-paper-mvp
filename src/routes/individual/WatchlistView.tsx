import { useEffect } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ListChecks, Pencil, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/shells/AppShell";
import { PageHeader } from "@/components/dashboard/Panels";
import { Back, Empty } from "@/components/reader/UI";
import { useReader } from "@/components/reader/ReaderSession";
import { countLabel } from "@/lib/reader";
import { usePageTitle } from "@/lib/usePageTitle";
import { Library } from "./Saved";

export function Watchlists() {
  usePageTitle("Watchlists");
  const { lists, manage } = useReader();
  const create = <button className="pp-btn pp-btn-primary" onClick={() => manage({ mode:"create" })}><Plus size={16} />Create Watchlist</button>;
  return <AppShell kind="individual">
    <PageHeader title="Watchlists" icon={ListChecks} actions={lists.length > 0 && create} />
    {!lists.length ? <Empty title="No Watchlists" icon={ListChecks}>{create}</Empty> :
      <div className="pp-card rd-rows">{lists.map(list => <div className="rd-org-row" key={list.id}>
        <Link to={"/watchlists/"+list.id}><div><strong>{list.name}</strong><span>{countLabel(list.items.length,"Release")}</span></div></Link>
        <button aria-label={"Rename "+list.name} onClick={() => manage({ mode:"rename",list })}><Pencil size={17} /></button>
        <button aria-label={"Delete "+list.name} onClick={() => manage({ mode:"delete",list })}><Trash2 size={17} /></button>
      </div>)}</div>}
  </AppShell>;
}

export function WatchlistView() {
  const { id } = useParams();
  const { lists, touch } = useReader();
  const list = lists.find(l => l.id === id);
  usePageTitle(list?.name ?? "Watchlists");
  useEffect(() => { if (id) touch(id); }, [id]);
  if (!list) return <Navigate replace to="/watchlists" />;
  return <AppShell kind="individual">
    <Back to="/watchlists" label="Watchlists" />
    <Library key={list.id} name={list.name} listId={list.id} ids={list.items} />
  </AppShell>;
}
