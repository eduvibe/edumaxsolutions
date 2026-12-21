"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import type { LearnSearchResult } from "@/lib/platform/learnCatalog";

export function LearnSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const fromUrl = useSearchParams().get("q") ?? "";
  const [query, setQuery] = useState(fromUrl);
  const [results, setResults] = useState<LearnSearchResult | null>(null);
  const [open, setOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { setQuery(fromUrl); }, [fromUrl]);
  useEffect(() => {
    const q = query.trim();
    setResults(null);
    setUnavailable(false);
    if (q.length < 2 || !open) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/learn/catalog-search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Search unavailable");
        const data = await response.json() as LearnSearchResult;
        if (!controller.signal.aborted) setResults(data);
      } catch {
        if (!controller.signal.aborted) setUnavailable(true);
      }
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query, open]);

  function submit() {
    const q = query.trim();
    if (q.length < 2) return;
    setOpen(false);
    setMobileOpen(false);
    router.push(`/learn?q=${encodeURIComponent(q)}`);
  }
  function clear() {
    setQuery("");
    setResults(null);
    if (pathname === "/learn" && fromUrl) router.replace("/learn");
    input.current?.focus();
  }
  function close() { setOpen(false); setMobileOpen(false); }

  return (
    <div className="relative">
      <button type="button" aria-label="Open search" aria-expanded={mobileOpen}
        className="rounded-full p-2 md:hidden" onClick={() => { setMobileOpen(!mobileOpen); window.setTimeout(() => input.current?.focus(), 0); }}>
        <Search className="h-5 w-5" />
      </button>
      <div className={`${mobileOpen ? "absolute right-0 top-12 z-50 w-[min(85vw,22rem)]" : "hidden"} md:static md:block md:w-auto`}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
        <form role="search" className="relative" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-black/45 dark:text-white/45" />
          <input ref={input} value={query} maxLength={80} aria-label="Search subjects, topics and subtopics"
            placeholder="Search Learn" onFocus={() => setOpen(true)}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            onKeyDown={(e) => { if (e.key === "Escape") close(); }}
            className="h-10 w-full rounded-full border border-black/10 bg-white pl-10 pr-10 text-sm outline-none focus:border-black/40 dark:border-white/15 dark:bg-[#161616] md:w-[180px] lg:w-[280px]" />
          {query && <button type="button" aria-label="Clear search" onClick={clear}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 hover:bg-black/10 dark:hover:bg-white/10">
            <X className="h-4 w-4" />
          </button>}
        </form>
        {open && query.trim().length >= 2 && (
          <div className="absolute right-0 z-50 mt-2 max-h-[65vh] w-[min(85vw,24rem)] overflow-y-auto rounded-xl border border-black/15 bg-white p-3 text-sm shadow-lg dark:border-white/15 dark:bg-[#161616]">
            {unavailable && <p className="p-2">Search is temporarily unavailable.</p>}
            {!results && !unavailable && <p className="p-2">Searching…</p>}
            {results && <>
              {results.subjects.length > 0 && <div className="mb-2">
                <p className="px-2 py-1 text-xs font-bold uppercase text-black/55 dark:text-white/55">Subjects</p>
                {results.subjects.map((s) => <Link key={s.id} prefetch={false} onClick={close} href={`/learn/subjects/${s.slug}`}
                  className="block rounded-md px-2 py-2 hover:bg-black/5 dark:hover:bg-white/10">{s.name}</Link>)}
              </div>}
              {results.topics.length > 0 && <div className="mb-2">
                <p className="px-2 py-1 text-xs font-bold uppercase text-black/55 dark:text-white/55">Topics</p>
                {results.topics.map((t) => <Link key={t.id} prefetch={false} onClick={close} href={`/learn/topics/${t.slug}`}
                  className="block rounded-md px-2 py-2 hover:bg-black/5 dark:hover:bg-white/10">{t.name} · {t.yearGroup}</Link>)}
              </div>}
              {results.subtopics.length > 0 && <div>
                <p className="px-2 py-1 text-xs font-bold uppercase text-black/55 dark:text-white/55">Subtopics</p>
                {results.subtopics.map((l) => <Link key={`${l.topic.id}-${l.number}`} prefetch={false} onClick={close}
                  href={`/learn/topics/${l.topic.slug}/lessons/${l.number}`}
                  className="block rounded-md px-2 py-2 hover:bg-black/5 dark:hover:bg-white/10">{l.title} · {l.topic.yearGroup}</Link>)}
              </div>}
              {!results.subjects.length && !results.topics.length && !results.subtopics.length && <p className="p-2">No matches found.</p>}
            </>}
            <button type="button" onClick={submit} className="mt-2 w-full rounded-md bg-black px-3 py-2 font-semibold text-white dark:bg-white dark:text-black">View all results</button>
          </div>
        )}
      </div>
    </div>
  );
}
