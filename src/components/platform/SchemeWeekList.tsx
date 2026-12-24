"use client";

import { useRef, useState } from "react";
import type { SchemeOfWorkWeek, SchemeWeekSummary } from "@/lib/platform/types";

type SchemeWeekGroup = {
  level: string;
  label: string;
  weeks: SchemeWeekSummary[];
  total: number;
};

function extraDetails(week: SchemeOfWorkWeek): Array<[string, string]> {
  const omit = new Set(["page", "week", "topic", "topics", "theme / topic", "thème / unité", "content", "content_items", "cells"]);
  const entries = Object.entries(week.details)
    .filter(([key, value]) => !omit.has(key.toLowerCase()) && value !== null && typeof value !== "undefined" && value !== "")
    .map(([key, value]) => [
      key.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
      Array.isArray(value) ? value.map(String).join(" · ") : typeof value === "string" ? value : JSON.stringify(value),
    ] as [string, string]);
  if (entries.length) return entries;
  const cells = week.details.cells;
  return Array.isArray(cells)
    ? cells.slice(1).flatMap((cell, index) => typeof cell === "string" && cell.trim() ? [[`Source column ${index + 1}`, cell.trim()] as [string, string]] : [])
    : [];
}

function SchemeWeekRow({ week }: { week: SchemeWeekSummary }) {
  const [detail, setDetail] = useState<SchemeOfWorkWeek | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const requested = useRef(false);

  async function loadDetails() {
    if (requested.current) return;
    requested.current = true;
    setLoading(true);
    setError(false);
    try {
      const response = await fetch(`/api/curriculum/scheme-weeks/${encodeURIComponent(week.id)}`);
      const payload = (await response.json()) as { week?: SchemeOfWorkWeek };
      if (!response.ok || !payload.week) throw new Error("Unable to load topic details");
      setDetail(payload.week);
    } catch {
      requested.current = false;
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  const sourceDetails = detail ? extraDetails(detail) : [];

  return (
    <li className="border-b border-black/10 last:border-0 dark:border-white/10">
      <details onToggle={(event) => {
        if (event.currentTarget.open && !detail && !requested.current) void loadDetails();
      }}>
        <summary className="flex cursor-pointer list-none items-center gap-4 px-4 py-4 transition-colors hover:bg-white/60 dark:hover:bg-white/10">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/75 text-sm font-extrabold text-black dark:bg-white/10 dark:text-white">
            {week.weekNumber ?? week.sequenceNumber}
          </span>
          <span className="min-w-0 flex-1 font-extrabold tracking-tight text-black dark:text-white">
            {week.topic.trim() || `Week ${week.sequenceNumber}`}
          </span>
          <span className="text-sm font-semibold text-black/60 dark:text-white/60">
            {detail ? `${detail.subtopics.length} subtopics` : "Open for subtopics"}
          </span>
          <span aria-hidden="true" className="text-xl leading-none text-black/50 dark:text-white/50">+</span>
        </summary>
        <div className="border-t border-black/10 px-5 py-5 dark:border-white/10">
          {loading ? <p role="status" className="text-sm text-black/60 dark:text-white/60">Loading subtopics…</p> : null}
          {error ? (
            <div className="flex items-center gap-3 text-sm text-rose-700 dark:text-rose-300">
              <span>Subtopics could not be loaded.</span>
              <button type="button" onClick={() => void loadDetails()} className="font-semibold underline underline-offset-4">Try again</button>
            </div>
          ) : null}
          {detail ? (
            <>
              <h4 className="mb-3 text-sm font-bold text-black dark:text-white">Subtopics ({detail.subtopics.length})</h4>
              {detail.subtopics.length ? (
                <ol className="ml-6 list-decimal space-y-2 text-sm leading-6 text-black/80 dark:text-white/80">
                  {detail.subtopics.map((subtopic, index) => <li key={`${week.id}-${index}`}>{subtopic}</li>)}
                </ol>
              ) : <p className="text-sm text-black/60 dark:text-white/60">No subtopics were listed for this week.</p>}
              {sourceDetails.length ? (
                <details className="mt-5 border-t border-black/10 pt-4 dark:border-white/10">
                  <summary className="cursor-pointer text-sm font-semibold text-black/65 underline underline-offset-4 dark:text-white/65">Additional source breakdown</summary>
                  <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                    {sourceDetails.map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-xs font-bold uppercase text-black/50 dark:text-white/50">{label}</dt>
                        <dd className="mt-1 whitespace-pre-line text-sm text-black/75 dark:text-white/75">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              ) : null}
              {detail.sourcePage ? <p className="mt-4 text-xs text-black/45 dark:text-white/45">Source page {detail.sourcePage}</p> : null}
            </>
          ) : null}
        </div>
      </details>
    </li>
  );
}

export function SchemeWeekList({ groups }: { groups: SchemeWeekGroup[] }) {
  return (
    <div className="space-y-3">
      {groups.map((group) => (
        <section key={group.level} className="space-y-3">
          {groups.length > 1 ? <h3 className="text-lg font-bold text-black dark:text-white">{group.label}</h3> : null}
          <ol className="overflow-hidden rounded-2xl border border-black/10 bg-white/70 dark:border-white/10 dark:bg-white/5">
            {group.weeks.map((week) => <SchemeWeekRow key={week.id} week={week} />)}
          </ol>
        </section>
      ))}
    </div>
  );
}
