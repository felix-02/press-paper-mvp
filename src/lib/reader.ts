import { topicName } from "./useCategories";
import { useCallback, useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { supabase, type ReleaseRow } from "./supabase";
import { rowToRelease } from "./releaseMap";
import type { Release } from "@/types";

const uk = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London", day: "numeric", month: "short", year: "numeric",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
export function ukDate(value: string | number) {
  const date = new Date(value);
  return Number.isFinite(date.valueOf()) ? uk.format(date).replace("Sept ", "Sep ") : "";
}
export const countLabel = (n: number, label: string) => n + " " + label + (n === 1 ? "" : "s");
export const normal = (s: string) => s.toLowerCase().trim().replace(/\s+/g, " ");
export const tagsOf = (release: Release) => (release.extras?.categories ?? [])
  .map(tag => tag.replace(/^#+/, "").trim()).filter(Boolean).map(topicName);
export function published(row: ReleaseRow) {
  return row.status === "Published" && row.moderation_status === "active" && row.institution_verified === true;
}
export function newest(a: Release, b: Release) {
  return (b.createdAt ?? 0) - (a.createdAt ?? 0) || a.id.localeCompare(b.id);
}
export function readerRelease(row: ReleaseRow) {
  const release = rowToRelease(row);
  return { ...release, tags: tagsOf(release), time: ukDate(release.createdAt ?? "") };
}

export function useLoad<T>(fetcher: () => Promise<T>, key: string) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ id: string; data?: T; failed?: boolean }>();
  const id = key + ":" + attempt;
  const retry = useCallback(() => setAttempt(x => x + 1), []);
  useEffect(() => {
    let active = true;
    fetcher().then(data => { if (active) setResult({ id, data }); },
      () => { if (active) setResult({ id, failed: true }); });
    return () => { active = false; };
    // The key contains the request parameters. An inline loader must not cause refetches.
  }, [id]);
  return { data: result?.id === id ? result.data : undefined, loading: result?.id !== id, error: result?.id === id && result.failed, retry };
}

// Read in bounded requests, never truncating the options or counts at PostgREST's row cap.
export async function collectRows<T>(fetchPage: (start: number, end: number) => PromiseLike<{ data: T[] | null; error: unknown }>, size = 500) {
  const items: T[] = [];
  for (;;) {
    const { data, error } = await fetchPage(items.length, items.length + size - 1);
    if (error || !data) throw error ?? Error("Unavailable");
    items.push(...data);
    if (data.length < size) return items;
  }
}

export function useReaderFeed(scope: "explore" | "search" | "organisation" | "ids" | "following", values: string[] = []) {
  const key = JSON.stringify([scope, values]);
  // Ranking and filter counts need the complete index. Fetch the much larger
  // bodies and file manifests for just the visible pages in Feed.
  const index = scope === "explore" || scope === "following";
  const state = useLoad(async () => {
    const rows: ReleaseRow[] = [];
    const batches = (scope === "explore" || scope === "search") ? [[]] : Array.from({ length: Math.ceil(values.length / 50) }, (_, i) => values.slice(i * 50, i * 50 + 50));
    for (const batch of batches) {
      const page = await collectRows<ReleaseRow>((start, end) => {
        const fields = index
          ? "id,institution_slug,type,created_at,published_at,moderation_status,status,institution_verified,categories:extras->categories"
          : "*";
        let query = supabase!.from("release_details").select(fields).eq("status", "Published")
          .eq("moderation_status", "active").eq("institution_verified", true);
        if (scope === "organisation") query = query.eq("institution_slug", batch[0]);
        if (scope === "ids") query = query.in("id", batch);
        if (scope === "following") query = query.in("institution_slug", batch);
        return query.order("published_at", { ascending: false }).order("id").range(start, end)
          .overrideTypes<(ReleaseRow & { categories?: string[] })[], { merge: false }>();
      });
      rows.push(...page);
    }
    const visible = new Map(rows.filter(published).map(row => {
      const summary = row as ReleaseRow & { categories?: string[] };
      const release = index ? readerRelease({ ...row, heading: "", extras: {
        categories: summary.categories ?? [], files: [],
      } }) : readerRelease(row);
      return [release.id, release] as const;
    }));
    return Array.from(visible.values()).sort(newest);
  }, key);
  return { ...state, releases: state.data ?? [] };
}

const scrollPositions = new Map<string, number>();
export function useReaderScroll(ref: RefObject<HTMLElement>, enabled: boolean) {
  const { key, pathname, hash } = useLocation();
  const navigation = useNavigationType();
  useLayoutEffect(() => {
    const main = ref.current;
    if (!enabled || !main) return;
    const target = navigation === "POP" && !hash ? scrollPositions.get(key) ?? 0 : 0;
    // A StrictMode remount or a loading skeleton can otherwise overwrite a
    // saved position with zero before the list grows tall enough to restore it.
    let position = navigation === "REPLACE" ? main.scrollTop : target;
    let restoring = target > 0;
    if (navigation !== "REPLACE") main.scrollTop = target;
    const remember = () => { if (!restoring) position = main.scrollTop; };
    main.addEventListener("scroll", remember);
    const observer = new ResizeObserver(() => {
      if (target && main.scrollHeight >= target + main.clientHeight) {
        restoring = false;
        main.scrollTop = target;
        observer.disconnect();
      }
    });
    if (target) observer.observe(main.firstElementChild!);
    return () => {
      observer.disconnect();
      if (scrollPositions.size > 100) scrollPositions.delete(scrollPositions.keys().next().value!);
      main.removeEventListener("scroll", remember);
      scrollPositions.set(key, position);
    };
  }, [ref, key, enabled, pathname, navigation, hash]);
}
export function restoringPage(key: string) {
  return scrollPositions.has(key);
}
