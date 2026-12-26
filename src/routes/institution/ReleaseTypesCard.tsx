import { useState } from "react";
import { Minus, Pencil, Plus } from "lucide-react";
import { Panel } from "@/components/dashboard/Panels";
import { cleanTypeName, releaseTypeError, useReleaseTypes, type ReleaseTypeList } from "@/lib/useReleaseTypes";
import { useAppStore } from "@/store/useAppStore";

export function ReleaseTypesCard({ slug, canEdit }: { slug: string | null; canEdit: boolean }) {
  const { types, options, loading, error, save } = useReleaseTypes(slug);
  const [draft, setDraft] = useState<ReleaseTypeList | null>(null);
  const [name, setName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const pushToast = useAppStore((s) => s.pushToast);

  const addType = () => {
    if (!draft || saving) return;
    const problem = releaseTypeError(name, draft.options);
    if (problem) {
      setMessage(problem);
      return;
    }
    const next = cleanTypeName(name);
    setDraft({ options: [...draft.options, next], types: [...draft.types, next] });
    setName("");
    setMessage(null);
  };

  const saveTypes = async () => {
    if (!canEdit || !draft?.types.length || saving) return;
    if (name.trim()) {
      setMessage("Add the new type or clear the field before saving.");
      return;
    }
    setSaving(true);
    const saved = await save(draft);
    setSaving(false);
    if (saved) {
      setDraft(null);
      pushToast({ title: "Release types updated", variant: "success" });
    } else {
      pushToast({ title: "Couldn't save release types", variant: "error" });
    }
  };

  return (
    <Panel
      title="Release Types"
      bodyStyle={{ padding: "6px 23px" }}
      action={canEdit && !draft && (
        <button type="button" className="pp-btn pp-btn-outline pp-org-profile-action"
          aria-label="Edit release types" disabled={loading || error}
          onClick={() => { setDraft({ options, types }); setName(""); setMessage(null); }}>
          <Pencil size={14} aria-hidden="true" /> Edit
        </button>
      )}
    >
      {loading ? <p className="pp-org-profile-empty" role="status">Loading release types…</p> : (
        <ul className="pp-divided-list pp-org-type-list">
          {(draft?.options ?? types).map((item) => {
            if (!draft) return <li key={item}>{item}</li>;
            const checked = draft.types.includes(item);
            const last = checked && draft.types.length === 1;
            const withoutItem = draft.types.filter((type) => type !== item);
            return (
              <li key={item} className="pp-org-type-row">
                <label>
                  <input type="checkbox" checked={checked} disabled={saving || last}
                    onChange={() => setDraft({ ...draft, types: checked ? withoutItem : [...draft.types, item] })} />
                  <span>{item}</span>
                </label>
                <button type="button" className="pp-org-type-remove" title="Remove" aria-label={`Remove ${item}`}
                  disabled={saving || last} onClick={() => {
                    setDraft({ options: draft.options.filter((type) => type !== item), types: withoutItem });
                    setMessage(null);
                  }}>
                  <Minus size={14} aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {error && <p className="pp-org-profile-note" role="alert">Couldn't load your selection. Showing default types.</p>}
      {draft && (
        <>
          <form className="pp-org-type-add" onSubmit={(event) => { event.preventDefault(); addType(); }}>
            <input className="pp-input" placeholder="Enter a release type" aria-label="New release type"
              maxLength={80} value={name} disabled={saving} aria-invalid={!!message}
              aria-describedby={message ? "release-type-error" : undefined}
              onChange={(event) => { setName(event.target.value); setMessage(null); }} />
            <button type="submit" className="pp-btn pp-btn-outline" disabled={saving}>
              <Plus size={15} aria-hidden="true" /> Add
            </button>
          </form>
          {message && <p className="pp-org-profile-note" id="release-type-error" role="alert">{message}</p>}
          {draft.types.length === 1 && <p className="pp-org-profile-note">Keep at least one release type selected.</p>}
          <div className="pp-org-profile-form-actions">
            <button type="button" className="pp-btn pp-btn-ghost" onClick={() => setDraft(null)} disabled={saving}>Cancel</button>
            <button type="button" className="pp-btn pp-btn-primary" onClick={saveTypes} disabled={saving || !draft.types.length}>
              {saving ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </>
      )}
    </Panel>
  );
}
