import { useEffect, useState, type ReactNode } from "react";
import { Link, useBlocker, useSearchParams } from "react-router-dom";
import { Calendar, Camera, Check, MapPin, Pencil, Plus, User } from "lucide-react";
import { useAuth } from "@/auth/AuthProvider";
import { Avatar } from "@/components/brand/Avatar";
import { DetailRows } from "@/components/common/DetailRows";
import { PageHeader, Panel } from "@/components/dashboard/Panels";
import { AppShell } from "@/components/shells/AppShell";
import { FieldError, Window } from "@/components/reader/UI";
import { PictureWindow } from "@/components/reader/PictureWindow";
import { Town, professions, years } from "@/components/reader/ProfileFields";
import { useReader } from "@/components/reader/ReaderSession";
import { useCategories } from "@/lib/useCategories";
import { useAppStore } from "@/store/useAppStore";
import { supabase } from "@/lib/supabase";
import { usePageTitle } from "@/lib/usePageTitle";

const labels = { name:"Full Name", username:"Username", email:"Email", birth_year:"Year of Birth", place:"Town or City", profession:"Profession" };
type Field = keyof typeof labels;
type Edit = "personal" | "interests";
const keys = Object.keys(labels) as Field[];

export function Profile() {
  usePageTitle("Profile");
  const { user, profile, refreshProfile } = useAuth();
  const { details, setDetails, directory } = useReader();
  const followed = useAppStore(s => s.followedSlugs);
  const count = directory.filter(org => followed.has(org.slug)).length;
  const categories = useCategories();
  const [params, setParams] = useSearchParams();
  const [edit, setEdit] = useState<Edit | null>(params.get("edit")==="interests" ? "interests" : null);
  const [picture, showPicture] = useState(false);
  const [busy, saving] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field | "form",string>>>({});
  const [pending, defer] = useState<{ section:Edit; focus?:Field }>();
  const name = profile?.full_name ?? "";
  const email = user?.email ?? "";
  const original = { ...details, name };
  const [draft, set] = useState(original);
  const dirty = !!edit && JSON.stringify(original) !== JSON.stringify(draft);
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload",warn);
    return () => window.removeEventListener("beforeunload",warn);
  },[dirty]);

  function start(section: Edit, focus?:Field, discard = false) {
    if (dirty && !discard) return defer({section,focus});
    set(original); setErrors({}); setEdit(section); defer(undefined);
    requestAnimationFrame(() => document.getElementById(focus ?? (section==="personal" ? "name" : "interests"))?.focus());
  }
  function close() {
    setEdit(null); setErrors({});
    if (params.has("edit")) setParams({}, {replace:true});
  }
  async function save() {
    if (!user || !supabase || busy) return;
    const username = draft.username?.trim().toLowerCase() || null;
    const cleanName = draft.name.trim();
    if (edit === "personal") {
      const invalid: typeof errors = {};
      if (!cleanName) invalid.name = "Enter Your Full Name";
      if (username && !/^[a-z0-9_]{3,30}$/.test(username)) invalid.username = "Use 3 to 30 letters, numbers or underscores";
      if (draft.place_name && !draft.place_code) invalid.place = "Choose a Town or City From the List";
      if (Object.keys(invalid).length) { setErrors(invalid); return; }
    }
    saving(true);
    try {
      if (edit === "interests") {
        const {error} = await supabase.from("reader_preferences").upsert({user_id:user.id,interests:draft.interests},{onConflict:"user_id"});
        if (error) throw error;
        setDetails({...details,interests:draft.interests});
      } else {
        const {error} = await supabase.rpc("save_reader_details",{
          p_name:cleanName,p_username:username,p_year:draft.birth_year,p_code:draft.place_code,
          p_place:draft.place_name || null,p_profession:draft.profession,
        });
        if (error) throw error;
        setDetails({...details,username,birth_year:draft.birth_year,place_name:draft.place_name || null,
          place_code:draft.place_code,profession:draft.profession});
        await refreshProfile();
      }
      close();
    } catch (e) {
      setErrors((e as {code?:string})?.code === "23505" ? {username:"This Username Is Taken"} : {form:"Couldn’t Save Changes"});
    } finally { saving(false); }
  }
  function editButton(section:Edit) {
    if (edit === section) return null;
    return <button className="pp-btn pp-btn-outline pp-org-profile-action" disabled={busy} onClick={() => start(section)}
      aria-label={"Edit "+(section==="personal"?"Personal Details":"Interests")}><Pencil size={14} />Edit</button>;
  }
  const controls = <>{errors.form && <FieldError>{errors.form}</FieldError>}<div className="rd-actions">
    <button className="pp-btn pp-btn-outline" type="button" disabled={busy} onClick={close}>Cancel</button>
    <button className="pp-btn pp-btn-primary" disabled={busy}>Save Changes</button>
  </div></>;
  const values = { name, username: details.username && "@"+details.username, email, birth_year:details.birth_year, place:details.place_name, profession:details.profession };
  const rows: [string,ReactNode][] = keys.map(field => [labels[field],values[field] ||
    (field!=="email" && <button className="pp-btn pp-btn-outline rd-add" aria-label={"Add "+labels[field]} disabled={busy}
      onClick={() => start("personal",field)}><Plus size={13} />Add</button>)]);
  const joined = new Date(details.created_at).toLocaleDateString("en-GB",{month:"long",year:"numeric",timeZone:"Europe/London"});

  function input(field:Field) {
    const props = { id:field, className:"pp-input", "aria-invalid":!!errors[field] };
    switch(field) {
      case "email": return email;
      case "name": return <input {...props} value={draft.name} maxLength={80} onChange={e => set({...draft,name:e.target.value})} />;
      case "username": return <input {...props} value={draft.username ?? ""} onChange={e => set({...draft,username:e.target.value})} />;
      case "birth_year": return <select {...props} value={draft.birth_year ?? ""} onChange={e => set({...draft,birth_year:Number(e.target.value) || null})}>
        <option value="">—</option>{years.map(y => <option key={y}>{y}</option>)}</select>;
      case "profession": return <select {...props} value={draft.profession ?? ""} onChange={e => set({...draft,profession:e.target.value || null})}>
        <option value="">—</option>{professions.map(p => <option key={p}>{p}</option>)}</select>;
      case "place": return <Town value={draft.place_name ?? ""} invalid={!!errors.place}
        onChange={(place_name,place_code) => set({...draft,place_name,place_code})} />;
    }
  }

  return <AppShell kind="individual">
    <div className="pp-org-profile">
      <PageHeader title="Profile" icon={User} />
      <section className="pp-card pp-org-profile-summary rd-summary">
        {profile?.avatar_url ? <Avatar name={name} src={profile.avatar_url} size={96} /> :
          <span className="rd-initial">{(name || email)[0]?.toUpperCase()}</span>}
        <div className="pp-org-profile-identity">
          <div className="pp-org-profile-name"><h2>{name}</h2></div>
          <div className="pp-org-profile-facts">
            {details.username && <span>@{details.username}</span>}
            {details.place_name && <span><MapPin size={14} />{details.place_name}</span>}
            <span><Calendar size={14} />Joined {joined}</span>
          </div>
          <div className="pp-org-profile-logo-action">
            <button className="pp-btn pp-btn-outline pp-org-profile-action" onClick={() => showPicture(true)}><Camera size={15} />
              {profile?.avatar_url ? "Update Picture" : "Add Picture"}</button>
          </div>
        </div>
        <div className="rd-counts"><Link to="/profile/following"><strong>{count}</strong>Following</Link></div>
      </section>
      <div className="rd-details">
        <Panel title="Personal Details" action={editButton("personal")} bodyStyle={{padding:"4px 23px"}}>
          {edit !== "personal" ? <DetailRows className="pp-org-profile-details" rows={rows} /> :
            <form onSubmit={e => { e.preventDefault(); void save(); }}>
              {keys.map(field => <div className="rd-field" key={field}>
                <label htmlFor={field}>{labels[field]}</label><div>{input(field)}
                  {errors[field] && <FieldError>{errors[field]}</FieldError>}</div>
              </div>)}
              {controls}
            </form>}
        </Panel>
        <Panel title="Interests" action={details.interests.length > 0 && editButton("interests")}>
          {edit === "interests" ? <form id="interests" tabIndex={-1} onSubmit={e => { e.preventDefault(); void save(); }}>
            <div className="rd-pills">{categories.map(c => {
              const chosen = draft.interests.includes(c);
              return <button key={c} type="button" aria-pressed={chosen} onClick={() => set({...draft,interests:chosen ?
                draft.interests.filter(v => v!==c) : [...draft.interests,c].sort()})}>{chosen && <Check size={13} />}{c}</button>;
            })}</div>{controls}</form> :
            details.interests.length ? <div className="rd-pills">{details.interests.map(c => <span key={c}>{c}</span>)}</div> :
              <button className="pp-btn pp-btn-outline" disabled={busy} onClick={() => start("interests")}><Plus size={14} />Add Interests</button>}
        </Panel>
      </div>
    </div>
    {picture && <PictureWindow close={() => showPicture(false)} />}
    {(blocker.state==="blocked" || pending) && <Window title="Discard Changes?" close={() => {blocker.reset?.();defer(undefined);}}>
      <div className="rd-actions">
        <button className="pp-btn pp-btn-outline" onClick={() => {blocker.reset?.();defer(undefined);}}>Keep Editing</button>
        <button className="pp-btn pp-btn-primary" onClick={() => {
          if (pending) start(pending.section,pending.focus,true); else blocker.proceed?.();
        }}>Discard</button>
      </div>
    </Window>}
  </AppShell>;
}
