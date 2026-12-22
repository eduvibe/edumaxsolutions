import { listSchemeOfWorkWeeks } from "@/lib/platform/store";
import { getPlatformPublicEnv } from "@/lib/platform/env";
import type { SchemeClassLevel, SchemeOfWorkWeek, SchemeTerm } from "@/lib/platform/types";
import { BookOpen, FileText } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Scheme of Work",
  description: "Browse the JSS and SSS scheme of work by class, term, subject, and week.",
};

const classes: Array<{ value: SchemeClassLevel; label: string }> = [
  { value: "JSS1", label: "JSS 1" },
  { value: "JSS2", label: "JSS 2" },
  { value: "JSS3", label: "JSS 3" },
  { value: "SS1", label: "SSS 1" },
  { value: "SS2", label: "SSS 2" },
  { value: "SS3", label: "SSS 3" },
];

const terms: Array<{ value: SchemeTerm; label: string }> = [
  { value: "First Term", label: "First term" },
  { value: "Second Term", label: "Second term" },
  { value: "Third Term", label: "Third term" },
  { value: "Term not specified", label: "Term not specified" },
];

const ignoredDetailKeys = new Set(["page", "week", "topic", "topics", "theme / topic", "thème / unité", "content", "content_items", "cells"]);

type PageProps = {
  searchParams?: Promise<{ class?: string; term?: string; subject?: string }>;
};

function humanize(value: string) {
  return value.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function detailsFor(week: SchemeOfWorkWeek): Array<{ label: string; value: string }> {
  const extras = Object.entries(week.details)
    .filter(([key, value]) => !ignoredDetailKeys.has(key.toLowerCase()) && typeof value === "string" && value.trim())
    .map(([label, value]) => ({ label: humanize(label), value: String(value).trim() }))
    .filter(({ value }) => value !== week.topic.trim() && value !== week.content.trim());

  if (extras.length > 0) return extras;
  if (week.topic.trim() || week.content.trim()) return [];

  const cells = week.details.cells;
  if (!Array.isArray(cells)) return [];
  return cells
    .slice(1)
    .filter((cell): cell is string => typeof cell === "string" && cell.trim().length > 0)
    .map((value, index) => ({ label: `Source column ${index + 1}`, value: value.trim() }));
}

function isDisplayable(week: SchemeOfWorkWeek) {
  return Boolean(week.topic.trim() || week.content.trim() || detailsFor(week).length);
}

function displayWeekLabel(week: SchemeOfWorkWeek, duplicateNumbers: Set<number>) {
  if (week.weekNumber !== null) {
    return `Week ${week.weekNumber}${duplicateNumbers.has(week.weekNumber) ? ` · source row ${week.sequenceNumber}` : ""}`;
  }
  const sourceLabel = week.sourceWeekLabel.replace(/\s+/g, " ").trim();
  return sourceLabel ? sourceLabel : `Schedule item ${week.sequenceNumber}`;
}

export default async function SchemeOfWorkPage({ searchParams }: PageProps) {
  const params = searchParams ? await searchParams : undefined;
  const classLevel = classes.some((item) => item.value === params?.class)
    ? (params?.class as SchemeClassLevel)
    : "JSS1";
  const term = terms.some((item) => item.value === params?.term)
    ? (params?.term as SchemeTerm)
    : "First Term";
  const env = getPlatformPublicEnv();
  let weeks: SchemeOfWorkWeek[] = [];
  let databaseReady = env.platformMode === "supabase" && env.supabaseConfigured;
  let databaseError = false;

  if (databaseReady) {
    try {
      weeks = await listSchemeOfWorkWeeks(classLevel, term);
    } catch {
      databaseReady = false;
      databaseError = true;
    }
  }

  const subjects = Array.from(new Map(weeks.map((week) => [week.subjectSlug, week.subjectName])).entries())
    .map(([slug, name]) => ({ slug, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const selectedSubject = subjects.some((subject) => subject.slug === params?.subject) ? params?.subject : "all";
  const grouped = new Map<string, { name: string; entries: SchemeOfWorkWeek[] }>();
  for (const week of weeks) {
    if (!isDisplayable(week) || (selectedSubject !== "all" && week.subjectSlug !== selectedSubject)) continue;
    const group = grouped.get(week.subjectSlug) ?? { name: week.subjectName, entries: [] };
    group.entries.push(week);
    grouped.set(week.subjectSlug, group);
  }

  const selectedClassLabel = classes.find((item) => item.value === classLevel)?.label ?? classLevel;
  const selectedTermLabel = terms.find((item) => item.value === term)?.label ?? term;
  const resourceSection = classLevel.startsWith("JSS") ? "jss" : "sss";

  return (
    <div className="min-h-[65vh] bg-[#f9f3ee] dark:bg-[#0b0f14]">
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 md:py-14">
        <header className="max-w-3xl space-y-3">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-black/55 dark:text-white/55">Junior &amp; senior secondary</p>
          <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white md:text-5xl">Scheme of Work</h1>
          <p className="text-base leading-7 text-black/70 dark:text-white/70">
            Find the weekly teaching plan for each class, term, and subject. The schedule is grouped by subject and keeps the source week details together.
          </p>
        </header>

        <form action="/learn/scheme-of-work" method="get" className="grid gap-4 rounded-2xl border border-black/10 bg-white/75 p-4 shadow-sm dark:border-white/10 dark:bg-white/5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.2fr_auto] lg:items-end">
          <label className="grid gap-2 text-xs font-bold uppercase tracking-wide text-black/60 dark:text-white/60">
            Class
            <select name="class" defaultValue={classLevel} className="h-12 rounded-xl border border-black/15 bg-white px-3 text-sm font-semibold text-black outline-none focus:ring-2 focus:ring-black/15 dark:border-white/15 dark:bg-[#161616] dark:text-white">
              {classes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label className="grid gap-2 text-xs font-bold uppercase tracking-wide text-black/60 dark:text-white/60">
            Term
            <select name="term" defaultValue={term} className="h-12 rounded-xl border border-black/15 bg-white px-3 text-sm font-semibold text-black outline-none focus:ring-2 focus:ring-black/15 dark:border-white/15 dark:bg-[#161616] dark:text-white">
              {terms.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label className="grid gap-2 text-xs font-bold uppercase tracking-wide text-black/60 dark:text-white/60">
            Subject
            <select name="subject" defaultValue={selectedSubject} className="h-12 rounded-xl border border-black/15 bg-white px-3 text-sm font-semibold text-black outline-none focus:ring-2 focus:ring-black/15 dark:border-white/15 dark:bg-[#161616] dark:text-white">
              <option value="all">All subjects</option>
              {subjects.map((subject) => <option key={subject.slug} value={subject.slug}>{subject.name}</option>)}
            </select>
          </label>
          <button type="submit" className="h-12 rounded-xl bg-black px-5 text-sm font-bold text-white hover:bg-black/85 dark:bg-white dark:text-black dark:hover:bg-white/90">Show scheme</button>
        </form>

        {!databaseReady ? (
          <div role="status" className="rounded-2xl border border-amber-500/30 bg-amber-50 p-6 text-sm leading-6 text-amber-950 dark:bg-amber-950/25 dark:text-amber-100">
            <div className="font-bold">Scheme of Work data is not available yet.</div>
            <p className="mt-1">
              {databaseError
                ? "The database scheme table is missing or could not be read. Apply supabase/learn_scheme_of_work.sql to load the new class and term schedules."
                : "Apply supabase/learn_scheme_of_work.sql to load the JSS 1–3 and SS 1–3 schedules into the database."}
            </p>
          </div>
        ) : grouped.size === 0 ? (
          <div role="status" className="rounded-2xl border border-black/10 bg-white/70 p-6 text-sm leading-6 text-black/70 dark:border-white/10 dark:bg-white/5 dark:text-white/70">
            No weekly entries are available for {selectedClassLabel}, {selectedTermLabel}{selectedSubject !== "all" ? " and this subject" : ""} in the imported file.
          </div>
        ) : (
          <section aria-label={`${selectedClassLabel} ${selectedTermLabel} scheme of work`} className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-black dark:text-white">{selectedClassLabel} · {selectedTermLabel}</h2>
                <p className="mt-1 text-sm text-black/60 dark:text-white/60">{grouped.size} subject{grouped.size === 1 ? "" : "s"} · {Array.from(grouped.values()).reduce((sum, group) => sum + group.entries.length, 0)} weekly entries</p>
              </div>
              <Link href={`/learn/subjects?section=${resourceSection}`} className="text-sm font-semibold text-black/65 underline underline-offset-4 hover:text-black dark:text-white/65 dark:hover:text-white">Browse learning resources</Link>
            </div>

            <div className="space-y-3">
              {Array.from(grouped.entries()).map(([subjectSlug, group]) => {
                const weekCounts = new Map<number, number>();
                for (const entry of group.entries) if (entry.weekNumber !== null) weekCounts.set(entry.weekNumber, (weekCounts.get(entry.weekNumber) ?? 0) + 1);
                const duplicates = new Set(Array.from(weekCounts.entries()).filter(([, count]) => count > 1).map(([number]) => number));
                return (
                  <details key={subjectSlug} open={selectedSubject !== "all"} className="group overflow-hidden rounded-2xl border border-black/10 bg-white/75 shadow-sm dark:border-white/10 dark:bg-white/5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 marker:hidden">
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black/5 text-black dark:bg-white/10 dark:text-white"><BookOpen className="h-5 w-5" /></span>
                        <span className="truncate text-base font-bold text-black dark:text-white">{group.name}</span>
                      </span>
                      <span className="shrink-0 text-sm text-black/55 dark:text-white/55">{group.entries.length} entries</span>
                    </summary>
                    <div className="space-y-3 border-t border-black/10 p-4 dark:border-white/10 sm:p-5">
                      {group.entries.map((week) => {
                        const detailRows = detailsFor(week);
                        const sourceCells = !week.topic.trim() && !week.content.trim() ? week.details.cells : null;
                        const heading = week.topic.trim() || detailRows[0]?.value || "Scheme details";
                        return (
                          <article key={week.id} className="rounded-xl border border-black/10 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="rounded-full bg-[#e9e2d9] px-3 py-1 text-xs font-bold text-black dark:bg-white/10 dark:text-white">{displayWeekLabel(week, duplicates)}</span>
                                <h3 className="text-sm font-bold text-black dark:text-white">{heading}</h3>
                              </div>
                              {week.sourcePage ? <span className="inline-flex items-center gap-1 text-xs text-black/45 dark:text-white/45"><FileText className="h-3.5 w-3.5" />Source p. {week.sourcePage}</span> : null}
                            </div>
                            {week.content.trim() ? <p className="mt-3 whitespace-pre-line text-sm leading-6 text-black/75 dark:text-white/75">{week.content}</p> : null}
                            {detailRows.length > 0 ? (
                              <dl className="mt-4 grid gap-3 border-t border-black/5 pt-3 dark:border-white/10 sm:grid-cols-2">
                                {detailRows.map((detail, index) => <div key={`${detail.label}-${index}`}><dt className="text-[11px] font-bold uppercase tracking-wide text-black/50 dark:text-white/50">{detail.label}</dt><dd className="mt-1 whitespace-pre-line text-sm leading-5 text-black/75 dark:text-white/75">{detail.value}</dd></div>)}
                              </dl>
                            ) : null}
                            {Array.isArray(sourceCells) && !week.topic.trim() && !week.content.trim() ? (
                              <p className="mt-3 whitespace-pre-line text-sm text-black/65 dark:text-white/65">{sourceCells.slice(1).filter((cell) => typeof cell === "string" && cell.trim()).join(" · ")}</p>
                            ) : null}
                          </article>
                        );
                      })}
                    </div>
                  </details>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
