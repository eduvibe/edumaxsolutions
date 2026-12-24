"use client";

import type { SchemeTerm, Subject } from "@/lib/platform/types";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

type SchoolSection = "primary" | "jss" | "sss";

const sectionLabels: Record<SchoolSection, string> = {
  primary: "Primary",
  jss: "JSS",
  sss: "SSS",
};

function sectionKeyStages(section: SchoolSection): string[] {
  if (section === "primary") return ["Primary", "KS1", "KS2"];
  if (section === "jss") return ["JSS", "KS3"];
  return ["SSS", "KS4"];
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

        <div className="mt-10">
          <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white">
            {sectionLabels[section]} subjects
          </h1>
          <p className="mt-2 text-sm text-black/70 dark:text-white/70">
            {section === "primary"
              ? "Browse primary subjects and the existing topic and lesson resources."
              : `Browse the imported weekly scheme for ${yearGroup === "__all__" ? "all classes" : (classLabels[yearGroup] ?? yearGroup)} · ${term}. Choose a subject to view its topics and subtopics.`}
          </p>
        </div>

        {schemeCatalogRefreshFailed && section !== "primary" ? (
          <div role="status" className="mt-6 rounded-xl border border-amber-500/30 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/25 dark:text-amber-100">
            Could not refresh class and term availability. The list may reflect the previous selection; open a subject to verify its imported entries.
          </div>
        ) : null}

        <ul className="mt-8 divide-y divide-black/10 overflow-hidden rounded-xl border border-black/10 bg-white/70 dark:divide-white/10 dark:border-white/10 dark:bg-white/5">
          {filtered.map((s) => {
            const subjectStats = stats[s.slug]?.[section];
            return (
              <li key={s.id}>
                <Link
                  href={section === "primary"
                    ? `/learn/subjects/${s.slug}?section=primary${yearGroup !== "__all__" ? `&year=${encodeURIComponent(yearGroup)}` : ""}`
                    : `/learn/subjects/${s.slug}?section=${section}&class=${classParam}&term=${encodeURIComponent(term)}`}
                  className="group flex min-h-16 items-center gap-4 px-4 py-3 transition-colors hover:bg-black/[0.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black dark:hover:bg-white/[0.06] dark:focus-visible:ring-white sm:px-6"
                >
                  <span className="min-w-0 flex-1 font-semibold text-black dark:text-white">{s.name}</span>
                  {s.isNew ? <span className="rounded bg-black px-2 py-1 text-xs font-semibold text-white dark:bg-white dark:text-black">New</span> : null}
                  {section === "primary" && subjectStats ? (
                    <span className="hidden text-sm text-black/60 dark:text-white/60 sm:inline">{subjectStats.units} topics · {subjectStats.subtopics} subtopics</span>
                  ) : null}
                  <ArrowRight className="h-4 w-4 shrink-0 text-black/45 transition-transform group-hover:translate-x-0.5 dark:text-white/45" />
                </Link>
              </li>
            );
          })}
        </ul>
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
