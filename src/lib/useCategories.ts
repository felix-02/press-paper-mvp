import { useEffect, useState } from "react";
import { supabase } from "./supabase";

const defaults = ["Economy", "Education", "Energy", "Environment", "Government", "Health", "Infrastructure", "Technology"];
let request: Promise<string[]> | undefined;
export function useCategories() {
  const [categories, set] = useState(defaults);
  useEffect(() => {
    if (!supabase) return;
    request ??= Promise.resolve(supabase.from("release_categories").select("name").order("name"))
      .then(({ data }) => data?.length ? data.map(row => row.name as string) : defaults);
    void request.then(set);
  }, []);
  return categories;
}
