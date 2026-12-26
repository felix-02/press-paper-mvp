import { useEffect, useState } from "react";
import { supabase } from "./supabase";

const DEFAULT_TYPES = ["Announcement", "Publication", "Consultation", "Statistics & Research"];

export interface ReleaseTypeList {
  options: string[];
  types: string[];
}

interface Preference {
  types: string[];
  type_options?: string[] | null;
  removed_types?: string[];
}

export const cleanTypeName = (name: string) => name.trim().replace(/\s+/g, " ");
const typeKey = (name: string) => cleanTypeName(name).toLowerCase();
const reserved = new Set(["other", "all types"]);

export function releaseTypeError(name: string, options: string[]) {
  const key = typeKey(name);
  if (!key) return "Enter a release type.";
  if (reserved.has(key)) return "This name is reserved. Choose a different release type.";
  if (options.some((option) => typeKey(option) === key)) return "This release type is already in the list.";
  return null;
}

function platformTypes(names: string[]) {
  // The seed rows can have identical creation times. Keep their display order stable.
  const ordered = [
    ...DEFAULT_TYPES.filter((name) => names.includes(name)),
    ...names.filter((name) => !DEFAULT_TYPES.includes(name)),
  ];
  const seen = new Set(reserved);
  const catalogue = ordered.filter((name) => {
    const key = typeKey(name);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return catalogue.length ? catalogue : DEFAULT_TYPES;
}

export function releaseTypeChoices(names: string[], preference?: Preference | null): ReleaseTypeList {
  // Keep saved ordering, including paused types. New platform entries remain
  // available to owners without bringing back ones they explicitly removed.
  const saved = preference?.type_options ?? [];
  const known = new Set([...saved, ...(preference?.removed_types ?? [])].map(typeKey));
  const options = [...saved, ...platformTypes(names).filter((name) => !known.has(typeKey(name)))];
  const selected = new Set(preference?.types.map(typeKey));
  const chosen = options.filter((name) => selected.has(typeKey(name)));
  return { options, types: chosen.length ? chosen : options };
}

export function releaseTypePreference(names: string[], { options, types }: ReleaseTypeList): Preference {
  const kept = new Set(options.map(typeKey));
  return {
    types: options.filter((name) => types.includes(name)),
    type_options: options,
    removed_types: platformTypes(names).filter((name) => !kept.has(typeKey(name))),
  };
}

export function matchesReleaseType(type: string, filter: string, options: string[]) {
  if (filter === "All Types") return true;
  const key = typeKey(type);
  if (filter === "Other") return !options.some((option) => typeKey(option) === key);
  return key === typeKey(filter);
}

export function useReleaseTypes(slug: string | null) {
  const [data, setData] = useState<{
    slug: string | null;
    names: string[];
    preference: Preference | null;
    error: boolean;
  } | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void Promise.all([
      supabase.from("platform_release_types").select("name").order("created_at"),
      slug ? supabase.from("org_release_types").select("*").eq("institution_slug", slug).maybeSingle() : null,
    ]).then(([catalogue, preference]) => {
      if (!active) return;
      setData({
        slug,
        names: (catalogue.data ?? []).map((row) => row.name),
        preference: preference?.data ?? null,
        error: Boolean(catalogue.error || preference?.error),
      });
    });
    return () => { active = false; };
  }, [slug]);

  const current = data?.slug === slug ? data : null;
  const save = async (draft: ReleaseTypeList) => {
    if (!supabase || !slug || !current || current.error || !draft.types.length) return false;
    const preference = releaseTypePreference(current.names, draft);
    const { data: saved, error } = await supabase.from("org_release_types")
      .upsert({ institution_slug: slug, ...preference }).select().single();
    if (error || !saved) return false;
    setData({ ...current, preference: saved });
    return true;
  };

  return {
    ...releaseTypeChoices(current?.names ?? [], current?.preference),
    loading: !current && !!supabase,
    error: current?.error,
    save,
  };
}
