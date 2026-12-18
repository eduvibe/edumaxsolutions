"use client";

import type { Subject } from "@/lib/platform/types";
import {
  BookOpen,
  Calculator,
  Dna,
  FlaskConical,
  Globe2,
  Landmark,
  Map,
  Monitor,
  Orbit,
  Palette,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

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

function getIcon(subject: Subject): LucideIcon {
  switch (subject.slug) {
    case "mathematics":
      return Calculator;
    case "physics":
      return Orbit;
    case "chemistry":
      return FlaskConical;
    case "biology":
      return Dna;
    case "english":
      return BookOpen;
    case "art-and-design":
      return Palette;
    case "computing":
      return Monitor;
    case "geography":
      return Map;
    case "history":
      return Landmark;
    default:
      return Globe2;
  }
}

export function SubjectBrowser({
  subjects,
  stats,
  initialSection,
  yearGroups,
  initialYearGroup,
}: {
  subjects: Subject[];
  stats: Record<string, Record<SchoolSection, { units: number; lessons: number }>>;
  initialSection?: SchoolSection;
  yearGroups?: string[];
  initialYearGroup?: string;
}) {
  const router = useRouter();
  const [section, setSection] = useState<SchoolSection>(initialSection ?? "primary");
  const [yearGroup, setYearGroup] = useState(initialYearGroup ?? "__all__");

  useEffect(() => {
    if (initialSection) setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    setYearGroup(initialYearGroup ?? "__all__");
  }, [initialYearGroup]);

  const filtered = useMemo(() => {
    const allowed = sectionKeyStages(section);
    return [...subjects]
      .filter((s) => allowed.some((k) => (s.keyStages ?? []).includes(k)))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [section, subjects]);

  return (
    <div className="bg-[#f9f3ee] dark:bg-[#111827]">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <section aria-label="Browse by school level and class" className="rounded-2xl border border-black/10 bg-white/55 p-4 shadow-sm dark:border-white/10 dark:bg-white/5 sm:p-5">
          <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-end">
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
                    onClick={() => router.push(`/learn/subjects?section=${value}`)}
                    className={`min-h-11 rounded-lg px-2 py-2 text-xs font-bold transition-colors sm:px-4 sm:text-sm ${section === value ? "bg-black text-white shadow-sm dark:bg-white dark:text-black" : "text-black/70 hover:bg-white/70 dark:text-white/75 dark:hover:bg-white/10"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {yearGroups && yearGroups.length > 0 ? (
              <div className="w-full md:w-56">
                <label htmlFor="learn-class" className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-black/55 dark:text-white/55">Class</label>
                <select
                  id="learn-class"
                  value={yearGroup}
                  onChange={(e) => {
                    const v = e.target.value;
                    setYearGroup(v);
                    router.push(v === "__all__" ? `/learn/subjects?section=${section}` : `/learn/subjects?section=${section}&year=${encodeURIComponent(v)}`);
                  }}
                  className="h-12 w-full rounded-xl border border-black/15 bg-white px-4 text-sm font-semibold text-black shadow-sm outline-none transition focus:border-black focus:ring-2 focus:ring-black/15 dark:border-white/15 dark:bg-[#161616] dark:text-white dark:focus:border-white"
                >
                  <option value="__all__">All classes</option>
                  {yearGroups.map((y) => <option key={y} value={y}>{classLabels[y] ?? y}</option>)}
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
            Browse the approved subjects for this school level. Topic counts show what Learn currently has ready for {yearGroup === "__all__" ? "all listed classes" : (classLabels[yearGroup] ?? yearGroup)}; subjects with no topics are still being prepared.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((s) => {
            const Icon = getIcon(s);
            const subjectStats = stats[s.slug]?.[section] ?? { units: 0, lessons: 0 };
            return (
              <Link
                key={s.id}
                href={`/learn/subjects/${s.slug}?section=${section}${yearGroup !== "__all__" ? `&year=${encodeURIComponent(yearGroup)}` : ""}`}
                className="group rounded-xl border border-black/15 bg-white/20 p-6 backdrop-blur-md transition-colors hover:bg-white/30 dark:border-white/15 dark:bg-white/5 dark:hover:bg-white/10"
              >
                <div className="flex items-start justify-between">
                  <Icon className="h-10 w-10 text-black/80 dark:text-white/80" />
                  {s.isNew ? (
                    <span className="rounded-md bg-black px-2 py-1 text-xs font-semibold text-white dark:bg-white dark:text-black">
                      New
                    </span>
                  ) : null}
                </div>
                <div className="mt-5 text-lg font-extrabold tracking-tight text-black dark:text-white">{s.name}</div>

                <div className="mt-6 rounded-lg border border-black/10 bg-white/20 p-4 text-sm text-black backdrop-blur-md dark:border-white/10 dark:bg-white/5 dark:text-white">
                  <div>{subjectStats.units} curriculum topics</div>
                  <div className="mt-1">{subjectStats.lessons > 0 ? `${subjectStats.lessons} curriculum subtopics` : "Topics coming soon"}</div>
                </div>
              </Link>
            );
          })}
        </div>
        {filtered.length === 0 ? (
          <div className="mt-8 rounded-xl border border-black/10 bg-white/30 p-6 text-sm text-black/70 backdrop-blur-md dark:border-white/10 dark:bg-white/5 dark:text-white/70">
            No subjects available for {sectionLabels[section]} yet.
          </div>
        ) : null}
      </div>
    </div>
  );
}
