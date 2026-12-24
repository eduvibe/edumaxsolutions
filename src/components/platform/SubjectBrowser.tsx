"use client";

import type { SchemeTerm, Subject } from "@/lib/platform/types";
import { ArrowRight, Atom, BookOpen, Calculator, FlaskConical, Globe, Landmark, Languages, Leaf, Monitor, Palette, Utensils } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

type SchoolSection = "primary" | "jss" | "sss";

const sectionLabels: Record<SchoolSection, string> = {
  primary: "Primary",
  jss: "Junior secondary",
  sss: "Senior secondary",
};

function sectionKeyStages(section: SchoolSection): string[] {
  if (section === "primary") return ["Primary", "KS1", "KS2"];
  if (section === "jss") return ["JSS", "KS3"];
  return ["SSS", "KS4"];
}

function iconForSubject(name: string) {
  const value = name.toLowerCase();
  if (value.includes("math")) return Calculator;
  if (["biology", "chemistry", "physics", "science"].some((term) => value.includes(term))) return FlaskConical;
  if (["computer", "digital", "technology", "hardware"].some((term) => value.includes(term))) return Monitor;
  if (["history", "government", "citizenship"].some((term) => value.includes(term))) return Landmark;
  if (["geography"].some((term) => value.includes(term))) return Globe;
  if (["art", "design", "creative", "visual"].some((term) => value.includes(term))) return Palette;
  if (["agricultural", "horticulture", "livestock"].some((term) => value.includes(term))) return Leaf;
  if (["food", "nutrition", "catering"].some((term) => value.includes(term))) return Utensils;
  if (["french", "english", "language", "literature"].some((term) => value.includes(term))) return Languages;
  if (["religious", "islamic", "christian"].some((term) => value.includes(term))) return BookOpen;
  if (["atom"].some((term) => value.includes(term))) return Atom;
  return BookOpen;
}

const classLabels: Record<string, string> = {
  "Year 1": "Primary 1", "Year 2": "Primary 2", "Year 3": "Primary 3",
  "Year 4": "Primary 4", "Year 5": "Primary 5", "Year 6": "Primary 6",
  "Year 7": "JSS 1", "Year 8": "JSS 2", "Year 9": "JSS 3",
  "Year 10": "SSS 1", "Year 11": "SSS 2", "Year 12": "SSS 3",
  "Primary 1": "Primary 1", "Primary 2": "Primary 2", "Primary 3": "Primary 3",
  "Primary 4": "Primary 4", "Primary 5": "Primary 5", "Primary 6": "Primary 6",
  "JSS 1": "JSS 1", "JSS 2": "JSS 2", "JSS 3": "JSS 3",
  "SSS 1": "SSS 1", "SSS 2": "SSS 2", "SSS 3": "SSS 3",
};

export function SubjectBrowser({
  subjects,
  allSubjects,
  stats,
  initialSection,
  initialYearGroup,
  initialTerm,
  schemeDataAvailable,
}: {
  subjects: Array<Subject & { availableClassLevels?: string[] }>;
  allSubjects?: Array<Subject & { availableClassLevels?: string[] }>;
  stats: Record<string, Record<SchoolSection, { units: number; subtopics: number }>>;
  initialSection?: SchoolSection;
  initialYearGroup?: string;
  initialTerm?: SchemeTerm;
  schemeDataAvailable?: boolean;
}) {
  const [section, setSection] = useState<SchoolSection>(initialSection ?? "primary");
  const [yearGroup, setYearGroup] = useState(initialYearGroup ?? "__all__");
  const [term, setTerm] = useState<SchemeTerm>(initialTerm ?? "First Term");
  const [schemeSubjects, setSchemeSubjects] = useState(subjects);
  const [schemeCatalogRefreshFailed, setSchemeCatalogRefreshFailed] = useState(false);
  const lastSchemeQuery = useRef(`${initialSection ?? "primary"}|${initialTerm ?? "First Term"}`);

  useEffect(() => {
    setSchemeSubjects(subjects);
  }, [subjects]);

  useEffect(() => {
    if (initialSection) setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    setYearGroup(initialYearGroup ?? "__all__");
  }, [initialYearGroup]);

  useEffect(() => {
    setTerm(initialTerm ?? "First Term");
  }, [initialTerm]);

  useEffect(() => {
    if (section === "primary") return;
    const key = `${section}|${term}`;
    if (key === lastSchemeQuery.current) return;
    lastSchemeQuery.current = key;
    let active = true;
    setSchemeCatalogRefreshFailed(false);
    const query = new URLSearchParams({ section, term });
    void fetch(`/api/curriculum/scheme-subjects?${query.toString()}`, { signal: AbortSignal.timeout(15_000) })
      .then(async (response) => {
        const payload = (await response.json()) as { subjects?: Array<Subject & { availableClassLevels?: string[] }> };
        if (!response.ok || !payload.subjects) throw new Error("Unable to refresh subject list");
        if (active) {
          setSchemeSubjects(payload.subjects);
          setSchemeCatalogRefreshFailed(false);
        }
      })
      .catch(() => {
        // Keep the server-rendered list if a refresh fails; don't imply the
        // selected term has no subjects merely because the catalog request failed.
        if (active) setSchemeCatalogRefreshFailed(true);
      });
    return () => { active = false; };
  }, [section, term]);

  const filtersForUrl = (nextSection: SchoolSection, nextYearGroup: string, nextTerm: SchemeTerm) => {
    const query = new URLSearchParams({ section: nextSection });
    if (nextSection !== "primary") {
      query.set("term", nextTerm);
      if (nextYearGroup !== "__all__") query.set("year", nextYearGroup);
    } else if (nextYearGroup !== "__all__") {
      query.set("year", nextYearGroup);
    }
    return `/learn/subjects?${query.toString()}`;
  };

  const classParam = yearGroup === "__all__"
    ? "all"
    : yearGroup.replace(/^JSS\s+(\d)$/i, "JSS$1").replace(/^SSS\s+(\d)$/i, "SS$1");

  const filtered = useMemo(() => {
    const allowed = sectionKeyStages(section);
    const browseSubjects = section === "primary" ? allSubjects ?? schemeSubjects : schemeSubjects;
    return [...browseSubjects]
      .filter((subject) => allowed.some((stage) => (subject.keyStages ?? []).includes(stage)))
      .filter((subject) => section === "primary" || yearGroup === "__all__" || !subject.availableClassLevels || subject.availableClassLevels.includes(classParam))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [allSubjects, classParam, schemeSubjects, section, yearGroup]);
  const classOptions = section === "primary"
    ? ["Primary 1", "Primary 2", "Primary 3", "Primary 4", "Primary 5", "Primary 6"]
    : section === "jss"
      ? ["JSS 1", "JSS 2", "JSS 3"]
      : ["SSS 1", "SSS 2", "SSS 3"];

  return (
    <div className="bg-[#f9f3ee] dark:bg-[#111827]">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <section aria-label="Browse by school level and class" className="rounded-2xl border border-black/10 bg-white/55 p-4 shadow-sm dark:border-white/10 dark:bg-white/5 sm:p-5">
          <div className={`grid gap-5 md:items-end ${section === "primary" ? "md:grid-cols-[1fr_auto]" : "md:grid-cols-[1fr_auto_auto]"}`}>
            <div>
              <div className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-black/55 dark:text-white/55">School level</div>
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-black/5 p-1 dark:bg-white/10" role="group" aria-label="School level">
                {([
                  ["primary", "Primary"],
                  ["jss", "Junior secondary"],
                  ["sss", "Senior secondary"],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={section === value}
                    onClick={() => {
                      setSection(value);
                      setYearGroup("__all__");
                      window.history.replaceState(null, "", filtersForUrl(value, "__all__", term));
                    }}
                    className={`min-h-11 rounded-lg px-2 py-2 text-xs font-bold transition-colors sm:px-4 sm:text-sm ${section === value ? "bg-black text-white shadow-sm dark:bg-white dark:text-black" : "text-black/70 hover:bg-white/70 dark:text-white/75 dark:hover:bg-white/10"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {classOptions.length > 0 ? (
              <div className="w-full md:w-56">
                <label htmlFor="learn-class" className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-black/55 dark:text-white/55">Class</label>
                <select
                  id="learn-class"
                  value={yearGroup}
                  onChange={(e) => {
                    const v = e.target.value;
                    setYearGroup(v);
                    window.history.replaceState(null, "", filtersForUrl(section, v, term));
                  }}
                  className="h-12 w-full rounded-xl border border-black/15 bg-white px-4 text-sm font-semibold text-black shadow-sm outline-none transition focus:border-black focus:ring-2 focus:ring-black/15 dark:border-white/15 dark:bg-[#161616] dark:text-white dark:focus:border-white"
                >
                  <option value="__all__">All classes</option>
                  {classOptions.map((y) => <option key={y} value={y}>{classLabels[y] ?? y}</option>)}
                </select>
              </div>
            ) : null}
            {section !== "primary" ? (
              <div className="w-full md:w-56">
                <label htmlFor="learn-term" className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-black/55 dark:text-white/55">Term</label>
                <select
                  id="learn-term"
                  value={term}
                  onChange={(e) => {
                    const value = e.target.value as SchemeTerm;
                    setTerm(value);
                    window.history.replaceState(null, "", filtersForUrl(section, yearGroup, value));
                  }}
                  className="h-12 w-full rounded-xl border border-black/15 bg-white px-4 text-sm font-semibold text-black shadow-sm outline-none transition focus:border-black focus:ring-2 focus:ring-black/15 dark:border-white/15 dark:bg-[#161616] dark:text-white dark:focus:border-white"
                >
                  <option value="First Term">First term</option>
                  <option value="Second Term">Second term</option>
                  <option value="Third Term">Third term</option>
                  <option value="Term not specified">Term not specified</option>
                </select>
              </div>
            ) : null}
          </div>
        </section>

        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <Link href="/learn" className="hover:underline">Learn</Link><span aria-hidden="true">›</span><span aria-current="page">{sectionLabels[section]}</span>
        </nav>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-indigo-700 dark:text-indigo-300">Choose a subject</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white sm:text-4xl">{sectionLabels[section]}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
              {section === "primary"
                ? "Explore subjects, topics and lesson resources by class."
                : `Choose a subject${yearGroup === "__all__" ? "" : ` for ${classLabels[yearGroup] ?? yearGroup}`} · ${term}. You can move from each topic into its lesson outline.`}
            </p>
          </div>
          <span className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-slate-600 shadow-sm dark:bg-white/10 dark:text-slate-300">{filtered.length} subjects</span>
        </div>

        {schemeCatalogRefreshFailed && section !== "primary" ? (
          <div role="status" className="mt-6 rounded-xl border border-amber-500/30 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/25 dark:text-amber-100">
            Could not refresh class and term availability. The list may reflect the previous selection; open a subject to verify its imported entries.
          </div>
        ) : null}

        {filtered.length > 0 ? (
          <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((subject) => {
              const Icon = iconForSubject(subject.name);
              const subjectStats = stats[subject.slug]?.[section];
              const destination = section === "primary"
                ? `/learn/subjects/${subject.slug}?section=primary${yearGroup !== "__all__" ? `&year=${encodeURIComponent(yearGroup)}` : ""}`
                : `/learn/subjects/${subject.slug}?section=${section}&class=${classParam}&term=${encodeURIComponent(term)}`;
              const available = subject.availableClassLevels?.map((level) => classLabels[level] ?? level) ?? [];
              return (
                <Link key={subject.id} href={destination} className="group flex min-h-48 flex-col rounded-2xl border border-black/10 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:border-white/10 dark:bg-white/5 dark:hover:border-indigo-300/50">
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#f1edff] text-indigo-900 dark:bg-white/10 dark:text-indigo-200"><Icon className="h-6 w-6" aria-hidden="true" /></span>
                    {subject.isNew ? <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-900 dark:bg-indigo-400/15 dark:text-indigo-200">New</span> : null}
                  </div>
                  <h2 className="mt-5 text-lg font-bold leading-6 text-slate-950 dark:text-white">{subject.name}</h2>
                  <div className="mt-2 min-h-5 text-xs text-slate-500 dark:text-slate-400">
                    {section === "primary" && subjectStats ? `${subjectStats.units} topics · ${subjectStats.subtopics} lessons` : available.length ? available.join(" · ") : "Curriculum topics"}
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-5 text-sm font-semibold text-indigo-800 dark:text-indigo-200"><span>View topics</span><ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></div>
                </Link>
              );
            })}
          </div>
        ) : null}
        {schemeDataAvailable === false && section !== "primary" ? (
          <div role="status" className="mt-8 rounded-xl border border-amber-500/30 bg-amber-50 p-6 text-sm leading-6 text-amber-950 dark:bg-amber-950/25 dark:text-amber-100">
            The scheme table or its source rows are not available. Apply `supabase/learn_scheme_of_work.sql`, `supabase/curriculum_query_indexes.sql`, and the numbered files under `supabase/learn_scheme_of_work_seed/`, then reload.
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-8 rounded-xl border border-black/10 bg-white/30 p-6 text-sm text-black/70 backdrop-blur-md dark:border-white/10 dark:bg-white/5 dark:text-white/70">
            No subjects available for {sectionLabels[section]}{section === "primary" ? "" : ` · ${term}`} yet.
          </div>
        ) : null}
      </div>
    </div>
  );
}
