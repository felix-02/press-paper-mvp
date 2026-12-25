import { useState } from "react";
import { Pencil } from "lucide-react";
import { Panel } from "@/components/dashboard/Panels";
import { useReleaseTypes } from "@/lib/useReleaseTypes";
import { useAppStore } from "@/store/useAppStore";

export function ReleaseTypesCard({ slug, canEdit }: { slug: string | null; canEdit: boolean }) {
  const { types, options, loading, error, save } = useReleaseTypes(slug);
  const [draft, setDraft] = useState<string[] | null>(null);
  const [saving, setSaving] = useState(false);
  const pushToast = useAppStore((s) => s.pushToast);

  const saveTypes = async () => {
    if (!canEdit || !draft?.length || saving) return;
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
      bodyStyle={{ padding: "6px 18px" }}
      action={canEdit && !draft && (
        <button type="button" className="pp-btn pp-btn-outline pp-org-profile-action"
          aria-label="Edit release types" onClick={() => setDraft(types)} disabled={loading || error}>
          <Pencil size={14} aria-hidden="true" /> Edit
        </button>
      )}
    >
      {loading ? <p className="pp-org-profile-empty" role="status">Loading release types…</p> : (
        <ul className="pp-divided-list pp-org-type-list">
          {(draft ? options : types).map((name) => (
            <li key={name}>
              {draft ? (
                <label>
                  <input type="checkbox" checked={draft.includes(name)} disabled={saving}
                    onChange={(e) => setDraft(e.target.checked ? [...draft, name] : draft.filter((item) => item !== name))} />
                  {name}
                </label>
              ) : name}
            </li>
          ))}
        </ul>
      )}
      {error && <p className="pp-org-profile-note" role="alert">Couldn't load your selection. Showing default types.</p>}
      {draft && (
        <>
          {!draft.length && <p className="pp-org-profile-note" role="alert">Choose at least one release type.</p>}
          <div className="pp-org-profile-form-actions">
            <button type="button" className="pp-btn pp-btn-ghost" onClick={() => setDraft(null)} disabled={saving}>Cancel</button>
            <button type="button" className="pp-btn pp-btn-primary" onClick={saveTypes} disabled={saving || !draft.length}>
              {saving ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </>
      )}
    </Panel>
  );
}
