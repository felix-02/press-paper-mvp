import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useReader, type List } from "./ReaderSession";
import { FieldError, Window, usePopup } from "./UI";

export type Manage = { mode: "create"; release?: string } | { mode: "rename" | "delete"; list: List };
const duplicate = "You Already Have a Watchlist With This Name";

export function WatchlistWindow({ action, saved, close }: {
  action: Manage; saved: (list: List, removed: boolean) => void; close: () => void;
}) {
  const { lists } = useReader();
  const list = action.mode === "create" ? null : action.list;
  const [name, setName] = useState(list?.name ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const deleting = action.mode === "delete";
  const title = deleting ? "Delete “" + list!.name + "”?" : list ? "Rename Watchlist" : "Create Watchlist";
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const next = name.trim();
    if (!deleting) {
      if (!next) return setError("Enter a Name");
      if (lists.some(l => l.id !== list?.id && l.name.toLowerCase() === next.toLowerCase())) return setError(duplicate);
    }
    setBusy(true);
    try {
      if (action.mode === "create") {
        const { data, error } = await supabase!.rpc("create_reader_watchlist", { list_name: next, initial_release: action.release ?? null });
        if (error || !data) throw error;
        saved({ id: data, name: next, items: action.release ? [action.release] : [] }, false);
      } else {
        const table = supabase!.from("watchlists");
        const { error } = await (deleting ? table.delete() : table.update({ name: next })).eq("id", action.list.id).select("id").single();
        if (error) throw error;
        saved({ ...action.list, name: next }, deleting);
      }
    } catch (e) {
      setError((e as {code?: string})?.code === "23505" ? duplicate : "Couldn’t Update Watchlist");
      setBusy(false);
    }
  }
  return <Window title={title} close={() => !busy && close()}>
    <form onSubmit={submit}>
      {deleting ? <p>The releases in it are not deleted.</p> :
        <label>Name<input className="pp-input" data-initial maxLength={40} value={name} placeholder="Enter a name"
          aria-invalid={!!error} onChange={e => { setName(e.target.value); setError(""); }} /></label>}
      {error && <FieldError>{error}</FieldError>}
      <div className="rd-actions">
        <button type="button" className="pp-btn pp-btn-outline" disabled={busy} onClick={close}>Cancel</button>
        <button className="pp-btn pp-btn-primary" disabled={busy}>{deleting ? "Delete Watchlist" : list ? "Save Changes" : title}</button>
      </div>
    </form>
  </Window>;
}

export function WatchlistButton({ release }: { release: string }) {
  const { lists, manage, toggle } = useReader();
  const { ref, open, set } = usePopup();
  // A tick changes the sidebar order. Keep the menu stationary until it closes.
  const [order, setOrder] = useState<string[]>([]);
  const [above, setAbove] = useState(false);
  return <div ref={ref} className="rd-popup rd-watch">
    <button type="button" aria-expanded={open} onClick={e => {
      const box = e.currentTarget.getBoundingClientRect();
      if (!open) setOrder(lists.map(list => list.id));
      setAbove(innerHeight - box.bottom < Math.min(300, lists.length*40+82) && box.top > innerHeight/2);
      set(!open);
    }}><Plus size={15} />Watchlist</button>
    {open && <div className="rd-options" data-above={above}>
      {[...lists].sort((a,b) => order.indexOf(a.id) - order.indexOf(b.id)).map(list => <label key={list.id}>
        <input type="checkbox" checked={list.items.includes(release)} onChange={() => toggle(list.id, release)} />
        <span>{list.name}</span><small>{list.items.length}</small>
      </label>)}
      <button onClick={() => { set(false); manage({ mode: "create", release }); }}><Plus size={15} /> Create Watchlist</button>
    </div>}
  </div>;
}
