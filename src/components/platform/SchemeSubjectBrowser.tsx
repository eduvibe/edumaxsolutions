"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { SchemeWeekList } from "@/components/platform/SchemeWeekList";
import type { SchemeClassLevel, SchemeTerm, SchemeWeekSummary, Subject } from "@/lib/platform/types";

type ClassChoice = SchemeClassLevel | "all";
type WeekGroup = { level: SchemeClassLevel; label: string; weeks: SchemeWeekSummary[]; total: number };

const schemeClasses: Array<{ value: SchemeClassLevel; label: string }> = [
  { value: "JSS1", label: "JSS 1" }, { value: "JSS2", label: "JSS 2" }, { value: "JSS3", label: "JSS 3" },
  { value: "SS1", label: "SSS 1" }, { value: "SS2", label: "SSS 2" }, { value: "SS3", label: "SSS 3" },
];
const schemeTerms: Array<{ value: SchemeTerm; label: string }> = [
  { value: "First Term", label: "First term" }, { value: "Second Term", label: "Second term" },
  { value: "Third Term", label: "Third term" }, { value: "Term not specified", label: "Term not specified" },
];

function isSchemeClass(value: string): value is SchemeClassLevel {
  return schemeClasses.some((item) => item.value === value);
}

function levelsFor(classChoice: ClassChoice, section: "jss" | "sss"): SchemeClassLevel[] {
  if (classChoice !== "all") return [classChoice];
  return section === "jss" ? ["JSS1", "JSS2", "JSS3"] : ["SS1", "SS2", "SS3"];
}

function sectionFor(classChoice: ClassChoice, fallback: "jss" | "sss"): "jss" | "sss" {
  return classChoice === "all" ? fallback : classChoice.startsWith("JSS") ? "jss" : "sss";
}

type SchemePickerSubject = Subject & { availableClassLevels?: SchemeClassLevel[] };

function subjectsForSelection(
  subjects: SchemePickerSubject[],
  classChoice: ClassChoice,
  section: "jss" | "sss",
): SchemePickerSubject[] {
  const selectedLevels = levelsFor(classChoice, section);
  return subjects.filter((subject) => {
    const stages = subject.keyStages ?? [];
    const inSection = section === "jss"
      ? stages.some((stage) => stage === "JSS" || stage === "KS3")
      : stages.some((stage) => stage === "SSS" || stage === "KS4");
    return inSection && (!subject.availableClassLevels || selectedLevels.some((level) => subject.availableClassLevels?.includes(level)));
  });
}

export function SchemeSubjectBrowser({
  initialSubjectSlug,
  subjectName,
  subjects,
  initialSection,
  initialClassChoice,
  initialTerm,
  initialPage,
  initialGroups,
  databaseReady,
  databaseError,
}: {
  initialSubjectSlug: string;
  subjectName: string;
  subjects: Array<Subject & { availableClassLevels?: SchemeClassLevel[] }>;
  initialSection: "jss" | "sss";
  initialClassChoice: ClassChoice;
  initialTerm: SchemeTerm;
  initialPage: number;
  initialGroups: WeekGroup[];
  databaseReady: boolean;
  databaseError: boolean;
}) {
  const [subjectSlug, setSubjectSlug] = useState(initialSubjectSlug);
  const [subjectCatalog, setSubjectCatalog] = useState(subjects);
  const [classChoice, setClassChoice] = useState<ClassChoice>(initialClassChoice);
  const [section, setSection] = useState(initialSection);
  const [term, setTerm] = useState(initialTerm);
  const [page, setPage] = useState(initialPage);
  const [groups, setGroups] = useState(initialGroups);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(databaseError);
  const requestNumber = useRef(0);
  const selectedSubject = subjectCatalog.find((subject) => subject.slug === subjectSlug);
  const subjectOptions = useMemo(
    () => subjectsForSelection(subjectCatalog, classChoice, section),
    [classChoice, section, subjectCatalog],
  );

  const updateUrl = (nextSubject: string, nextClass: ClassChoice, nextSection: "jss" | "sss", nextTerm: SchemeTerm, nextPage: number) => {
    const query = new URLSearchParams({
      section: nextSection,
      class: nextClass,
      term: nextTerm,
      ...(nextPage > 0 ? { page: String(nextPage) } : {}),
    });
    window.history.replaceState(null, "", `/learn/subjects/${encodeURIComponent(nextSubject)}?${query.toString()}`);
  };

  async function loadSelection(
    nextSubject: string,
    nextClass: ClassChoice,
    nextSection: "jss" | "sss",
    nextTerm: SchemeTerm,
    nextPage: number,
  ) {
    const activeRequest = ++requestNumber.current;
    setLoading(true);
    setError(false);
    const levels = levelsFor(nextClass, nextSection);
    try {
      const nextGroups = await Promise.all(levels.map(async (level) => {
        const query = new URLSearchParams({
          classLevel: level,
          term: nextTerm,
          subjectSlug: nextSubject,
          page: String(nextPage),
        });
        const response = await fetch(`/api/curriculum/scheme-weeks?${query.toString()}`, { signal: AbortSignal.timeout(15_000) });
        const payload = (await response.json()) as { weeks?: SchemeWeekSummary[]; total?: number; error?: string };
        if (!response.ok) throw new Error(payload.error ?? "Unable to load topics");
        return {
          level,
          label: schemeClasses.find((item) => item.value === level)?.label ?? level,
          weeks: payload.weeks ?? [],
          total: payload.total ?? 0,
        };
      }));
      if (activeRequest !== requestNumber.current) return;
      setGroups(nextGroups);
    } catch {
      if (activeRequest !== requestNumber.current) return;
      setGroups([]);
      setError(true);
    } finally {
      if (activeRequest === requestNumber.current) setLoading(false);
    }
  }

  function changeSubject(nextSubject: string) {
    setSubjectSlug(nextSubject);
    setPage(0);
    updateUrl(nextSubject, classChoice, section, term, 0);
    void loadSelection(nextSubject, classChoice, section, term, 0);
  }

  function changeClass(nextValue: string) {
    const nextClass: ClassChoice = nextValue === "all" || isSchemeClass(nextValue) ? nextValue : classChoice;
    const nextSection = sectionFor(nextClass, section);
    const available = subjectsForSelection(subjectCatalog, nextClass, nextSection);
    const nextSubject = available.some((subject) => subject.slug === subjectSlug) ? subjectSlug : available[0]?.slug ?? subjectSlug;
    setClassChoice(nextClass);
    setSection(nextSection);
    setSubjectSlug(nextSubject);
    setPage(0);
    updateUrl(nextSubject, nextClass, nextSection, term, 0);
    void loadSelection(nextSubject, nextClass, nextSection, term, 0);
  }

  async function changeTerm(nextTerm: SchemeTerm) {
    const catalogRequest = ++requestNumber.current;
    setTerm(nextTerm);
    setPage(0);
    let nextCatalog = subjectCatalog;
    try {
      const query = new URLSearchParams({ section, term: nextTerm });
      const response = await fetch(`/api/curriculum/scheme-subjects?${query.toString()}`, { signal: AbortSignal.timeout(15_000) });
      const payload = (await response.json()) as { subjects?: SchemePickerSubject[] };
      if (!response.ok || !payload.subjects) throw new Error("Unable to refresh available subjects");
      nextCatalog = payload.subjects;
      setSubjectCatalog(nextCatalog);
    } catch {
      // Keep the current dropdown if the optional catalog refresh fails; the
      // scoped topic request below still reports whether this term has rows.
    }
    if (catalogRequest !== requestNumber.current) return;
    const available = subjectsForSelection(nextCatalog, classChoice, section);
    const nextSubject = available.some((subject) => subject.slug === subjectSlug) ? subjectSlug : available[0]?.slug ?? subjectSlug;
    setSubjectSlug(nextSubject);
    updateUrl(nextSubject, classChoice, section, nextTerm, 0);
    void loadSelection(nextSubject, classChoice, section, nextTerm, 0);
  }

  function changePage(nextPage: number) {
    const safePage = Math.max(0, nextPage);
    setPage(safePage);
    updateUrl(subjectSlug, classChoice, section, term, safePage);
    void loadSelection(subjectSlug, classChoice, section, term, safePage);
  }

  const totalWeeks = groups.reduce((sum, group) => sum + group.total, 0);
  const hasNext = groups.some((group) => (page + 1) * 10 < group.total);
  const classLabel = classChoice === "all"
    ? section === "jss" ? "All JSS classes" : "All SSS classes"
    : schemeClasses.find((item) => item.value === classChoice)?.label ?? classChoice;
  const visibleWeeks = groups.flatMap((group) => group.weeks);

  return (
    <div className="min-h-[65vh] bg-[#e7eefc] dark:bg-[#0b0f14]">
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <Link href="/learn" className="hover:underline">Learn</Link><span aria-hidden="true">›</span>
          <Link href={`/learn/subjects?section=${section}&term=${encodeURIComponent(term)}`} className="hover:underline">{section === "jss" ? "Junior secondary" : "Senior secondary"} subjects</Link><span aria-hidden="true">›</span>
          <span aria-current="page" className="font-semibold text-slate-950 dark:text-white">{selectedSubject?.name ?? subjectName}</span>
        </nav>

        <header className="flex items-start gap-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#b7c6ff] text-2xl font-extrabold text-black">{(selectedSubject?.name ?? subjectName).slice(0, 1)}</div>
          <div>
            <p className="text-sm text-black/65 dark:text-white/65">{classLabel}</p>
            <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white md:text-5xl">{selectedSubject?.name ?? subjectName}</h1>
            <p className="mt-1 text-sm text-black/70 dark:text-white/70">{term} · Scheme of Work</p>
          </div>
        </header>

        <div className="grid gap-4 rounded-2xl border border-black/10 bg-white/75 p-4 shadow-sm dark:border-white/10 dark:bg-white/5 sm:grid-cols-2 lg:grid-cols-3">
          <label className="grid gap-2 text-xs font-bold uppercase tracking-wide text-black/60 dark:text-white/60">Subject
            <select value={subjectSlug} onChange={(event) => changeSubject(event.target.value)} className="h-12 rounded-xl border border-black/15 bg-white px-3 text-sm font-semibold text-black dark:border-white/15 dark:bg-[#161616] dark:text-white">
              {!subjectOptions.some((subject) => subject.slug === subjectSlug) ? <option value={subjectSlug}>{selectedSubject?.name ?? subjectName} (not listed for this selection)</option> : null}
              {subjectOptions.map((subject) => <option key={subject.id} value={subject.slug}>{subject.name}</option>)}
            </select>
          </label>
          <label className="grid gap-2 text-xs font-bold uppercase tracking-wide text-black/60 dark:text-white/60">Class
            <select value={classChoice} onChange={(event) => changeClass(event.target.value)} className="h-12 rounded-xl border border-black/15 bg-white px-3 text-sm font-semibold text-black dark:border-white/15 dark:bg-[#161616] dark:text-white">
              <option value="all">All classes</option>
              {schemeClasses.filter((item) => item.value.startsWith(section === "jss" ? "JSS" : "SS")).map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label className="grid gap-2 text-xs font-bold uppercase tracking-wide text-black/60 dark:text-white/60">Term
            <select value={term} onChange={(event) => changeTerm(event.target.value as SchemeTerm)} className="h-12 rounded-xl border border-black/15 bg-white px-3 text-sm font-semibold text-black dark:border-white/15 dark:bg-[#161616] dark:text-white">
              {schemeTerms.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
        </div>

        {!databaseReady || error ? (
          <div role="status" className="rounded-2xl border border-amber-500/30 bg-amber-50 p-6 text-sm leading-6 text-amber-950 dark:bg-amber-950/25 dark:text-amber-100">
            <div className="font-bold">The scheme is not available right now.</div>
            <p className="mt-1">Check that the scheme table, indexes, and imported rows are available in Supabase, then try again.</p>
            <button type="button" onClick={() => void loadSelection(subjectSlug, classChoice, section, term, page)} className="mt-3 font-semibold underline underline-offset-4">Retry</button>
          </div>
        ) : loading ? (
          <div role="status" className="rounded-2xl border border-black/10 bg-white/70 p-6 text-sm text-black/65 dark:border-white/10 dark:bg-white/5 dark:text-white/65">Loading topics…</div>
        ) : visibleWeeks.length === 0 ? (
          <div role="status" className="rounded-xl border border-dashed border-slate-300 bg-white p-6 dark:border-white/20 dark:bg-white/5">
            <h2 className="font-semibold text-slate-900 dark:text-white">No topics yet</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">Content for {selectedSubject?.name ?? subjectName} · {classLabel} · {term} will grow as it is added.</p>
          </div>
        ) : (
          <section aria-label={`${classLabel} ${term} ${selectedSubject?.name ?? subjectName} topics`} className="space-y-5">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-black dark:text-white">Topics ({totalWeeks})</h2>
              <p className="mt-1 text-sm text-black/60 dark:text-white/60">Open a topic to view its imported content and teacher options.</p>
            </div>
            <SchemeWeekList groups={groups} />
            <nav aria-label="Scheme topic pages" className="flex items-center justify-between gap-4 border-t border-black/10 pt-4 dark:border-white/10">
              <p className="text-sm text-black/60 dark:text-white/60">Page {page + 1} · showing up to 10 topics per class</p>
              <div className="flex gap-2">
                {page > 0 ? <button type="button" onClick={() => changePage(page - 1)} className="rounded-lg border border-black/15 px-4 py-2 text-sm font-semibold hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10">Previous</button> : null}
                {hasNext ? <button type="button" onClick={() => changePage(page + 1)} className="rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-black/85 dark:bg-white dark:text-black dark:hover:bg-white/90">Next 10</button> : null}
              </div>
            </nav>
          </section>
        )}
      </div>
    </div>
  );
}
