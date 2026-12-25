import { useEffect, useState } from "react";
import { supabase } from "./supabase";

const DEFAULT_TYPES = ["Announcement", "Publication", "Consultation", "Statistics & Research"];

export function releaseTypeChoices(names: string[], selected?: string[] | null) {
  const catalogue = names.filter((name) => !["other", "all types"].includes(name.toLowerCase()));
  // The seed rows can have identical creation times. Keep their display order stable.
  const options = catalogue.length ? [
    ...DEFAULT_TYPES.filter((name) => catalogue.includes(name)),
    ...catalogue.filter((name) => !DEFAULT_TYPES.includes(name)),
  ] : DEFAULT_TYPES;
  const chosen = options.filter((name) => selected?.includes(name));
  return { options, types: chosen.length ? chosen : options };
}

export function matchesReleaseType(type: string, filter: string, catalogue: string[]) {
  if (filter === "All Types") return true;
  if (filter === "Other") return !catalogue.includes(type);
  return type === filter;
}

// The Releases filter uses the complete catalogue, including types no longer
// chosen for new posts. Only Profile and Publish need workspace preferences.
export function useReleaseTypes(slug?: string | null) {
  const [data, setData] = useState<{
    slug?: string | null;
    names: string[];
    selected?: string[] | null;
    error: boolean;
  } | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void Promise.all([
      supabase.from("platform_release_types").select("name").order("created_at"),
      slug ? supabase.from("org_release_types").select("types").eq("institution_slug", slug).maybeSingle() : null,
    ]).then(([catalogue, preference]) => {
      if (!active) return;
      setData({
        slug,
        names: (catalogue.data ?? []).map((row) => row.name),
        selected: preference?.data?.types,
        error: Boolean(catalogue.error || preference?.error),
      });
    });
    return () => { active = false; };
  }, [slug]);

  const current = data?.slug === slug ? data : null;
  const save = async (types: string[]) => {
    if (!supabase || !slug || !current || current.error || !types.length) return false;
    const { data: saved, error } = await supabase.from("org_release_types")
      .upsert({ institution_slug: slug, types }).select("types").single();
    if (error || !saved) return false;
    setData({ ...current, selected: saved.types });
    return true;
  };

  return {
    ...releaseTypeChoices(current?.names ?? [], current?.selected),
    loading: !current && !!supabase,
    error: current?.error,
    save,
  };
}
