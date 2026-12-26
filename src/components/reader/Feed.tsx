import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import type { Release } from "@/types";
import { ReleaseCard } from "@/components/release/ReleaseCard";
import { Loading, Retry } from "./UI";
import { restoringPage, useReaderFeed } from "@/lib/reader";

const pageSizes = new Map<string, number>();
export function Paged({ children, step, total }: {
  children: (count: number) => ReactNode; step: number; total: number;
}) {
  const { key } = useLocation();
  const [limit, setLimit] = useState(() => restoringPage(key) ? pageSizes.get(key) ?? step : step);
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (pageSizes.size > 100) pageSizes.delete(pageSizes.keys().next().value!);
    pageSizes.set(key, limit);
    const el = sentinel.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setLimit(value => value + step);
    }, { rootMargin: "250px" });
    // A loading placeholder is shorter than a full page of releases.
    // Wait for the current page before deciding if the next one is near.
    const ready = () => {
      if (el.parentElement?.querySelector(".rd-loading")) return;
      changes.disconnect();
      observer.observe(el);
    };
    const changes = new MutationObserver(ready);
    if (el.parentElement) changes.observe(el.parentElement, { childList: true, subtree: true });
    ready();
    return () => { changes.disconnect(); observer.disconnect(); };
  }, [limit, total, step, key]);
  return <>{children(limit)}{limit < total && <div ref={sentinel} />}</>;
}

function CardPage({ ids, large, follow }: { ids: string[]; large?: boolean; follow?: boolean }) {
  const page = useReaderFeed("ids", ids);
  if (page.loading) return <Loading />;
  if (page.error) return <Retry retry={page.retry} />;
  const rows = new Map(page.releases.map(r => [r.id, r]));
  return <>{ids.map(id => {
    const release = rows.get(id);
    return release && <ReleaseCard key={id} release={release} variant={large ? "large" : "small"} follow={follow} />;
  })}</>;
}

export function Feed({ releases, large, follow, listId, end, indexed }: {
  releases: Release[]; large?: boolean; follow?: boolean; listId?: string; end?: ReactNode; indexed?: boolean;
}) {
  const { search } = useLocation();
  return <div className="rd-stack">
    <Paged key={search} step={20} total={releases.length}>{limit => <>
      {indexed
        ? Array.from({ length: Math.ceil(Math.min(limit,releases.length)/20) }, (_, i) =>
            <CardPage key={i} ids={releases.slice(i*20,i*20+20).map(r => r.id)} large={large} follow={follow} />)
        : releases.slice(0,limit).map(r => <ReleaseCard key={r.id} release={r} follow={follow} listId={listId} />)}
      {limit >= releases.length && end}
    </>}</Paged>
  </div>;
}
