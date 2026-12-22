import { CreateTopicDialog } from "@/components/platform/CreateTopicDialog";
import { Button } from "@/components/ui/button";
import { getPlatformRole, hasTutorAccess } from "@/lib/platform/session";
import {
  getCurriculumSubjectBySlug,
  listCurriculumLessonsByTopicSlug,
  listCurriculumTopicsBySubjectAndSection,
  listCurriculumTopicsBySubjectSlug,
  listSchemeOfWorkWeeksByClass,
} from "@/lib/platform/store";
import { getPlatformPublicEnv } from "@/lib/platform/env";
import type { SchemeClassLevel, SchemeOfWorkWeek, SchemeTerm } from "@/lib/platform/types";
import { cn } from "@/lib/utils";
import { ArrowRight, Bookmark, ChevronLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

type PageProps = {
  params: Promise<{ subjectSlug: string }>;
  searchParams?: Promise<{ year?: string; thread?: string; section?: string; class?: string; term?: string }>;
};

const schemeClasses: Array<{ value: SchemeClassLevel; label: string }> = [
  { value: "JSS1", label: "JSS 1" },
  { value: "JSS2", label: "JSS 2" },
  { value: "JSS3", label: "JSS 3" },
  { value: "SS1", label: "SSS 1" },
  { value: "SS2", label: "SSS 2" },
  { value: "SS3", label: "SSS 3" },
];

const schemeTerms: Array<{ value: SchemeTerm; label: string }> = [
  { value: "First Term", label: "First term" },
  { value: "Second Term", label: "Second term" },
  { value: "Third Term", label: "Third term" },
  { value: "Term not specified", label: "Term not specified" },
];

function schemeDetailRows(week: SchemeOfWorkWeek): Array<[string, string]> {
  const omit = new Set(["page", "week", "topic", "topics", "theme / topic", "thème / unité", "content", "content_items", "cells"]);
  const entries = Object.entries(week.details)
    .filter(([key, value]) => !omit.has(key.toLowerCase()) && value !== null && typeof value !== "undefined" && value !== "")
    .map(([key, value]) => [key.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()), Array.isArray(value) ? value.map(String).join(" · ") : typeof value === "string" ? value : JSON.stringify(value)] as [string, string]);
  if (entries.length) return entries;
  const cells = week.details.cells;
  return Array.isArray(cells)
    ? cells.slice(1).flatMap((cell, index) => typeof cell === "string" && cell.trim() ? [[`Source column ${index + 1}`, cell.trim()] as [string, string]] : [])
    : [];
}

const legacySubjectSlugAliases: Record<string, string> = {
  "social-citizenship-studies": "social-and-citizenship-studies",
};

export default async function SubjectPage({ params, searchParams }: PageProps) {
  const p = await params;
  const sp = searchParams ? await searchParams : undefined;
  const role = await getPlatformRole();
  const section =
    sp?.section === "primary" || sp?.section === "jss" || sp?.section === "sss"
      ? sp.section
      : undefined;
  const canonicalSlug = legacySubjectSlugAliases[p.subjectSlug];
  if (canonicalSlug) redirect(`/learn/subjects/${canonicalSlug}${section ? `?section=${section}` : ""}`);
  const subject = await getCurriculumSubjectBySlug(p.subjectSlug);
  const classIsAll = sp?.class === "all";
  const queriedClass = schemeClasses.some((item) => item.value === sp?.class)
    ? (sp?.class as SchemeClassLevel)
    : undefined;
  const subjectHasSecondaryScheme = subject?.keyStages?.some((stage) => stage === "JSS" || stage === "SSS") ?? false;
  const showScheme = section === "jss" || section === "sss" || Boolean(queriedClass) || classIsAll || (!section && subjectHasSecondaryScheme);

  if (showScheme) {
    const classChoice: SchemeClassLevel | "all" = classIsAll
      ? "all"
      : queriedClass ?? (section === "sss" ? "SS1" : "JSS1");
    const selectedSection = classChoice === "all"
      ? section === "sss" ? "sss" : "jss"
      : classChoice.startsWith("JSS") ? "jss" : "sss";
    const selectedClassLevels: SchemeClassLevel[] = classChoice === "all"
      ? selectedSection === "jss" ? ["JSS1", "JSS2", "JSS3"] : ["SS1", "SS2", "SS3"]
      : [classChoice];
    const classLabel = classChoice === "all"
      ? selectedSection === "jss" ? "All JSS classes" : "All SSS classes"
      : schemeClasses.find((item) => item.value === classChoice)?.label ?? classChoice;
    const term = schemeTerms.some((item) => item.value === sp?.term) ? (sp?.term as SchemeTerm) : "First Term";
    const selectedTermLabel = schemeTerms.find((item) => item.value === term)?.label ?? term;
    const env = getPlatformPublicEnv();
    let schemeDatabaseReady = env.platformMode === "supabase" && env.supabaseConfigured;
    let schemeDatabaseError = false;
    let schemeWeeks: SchemeOfWorkWeek[] = [];

    if (schemeDatabaseReady) {
      try {
        const classWeeks = await Promise.all(selectedClassLevels.map((level) => listSchemeOfWorkWeeksByClass(level)));
        schemeWeeks = classWeeks.flat().filter((week) => week.subjectSlug === p.subjectSlug && week.term === term);
      } catch {
        schemeDatabaseReady = false;
        schemeDatabaseError = true;
      }
    }

    const subjectName = subject?.name ?? schemeWeeks[0]?.subjectName ?? p.subjectSlug.replace(/[-_]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
    const printableWeeks = schemeWeeks.filter((week) => week.topic.trim() || week.subtopics.length || schemeDetailRows(week).length);
    const weekGroups = selectedClassLevels.map((level) => ({
      level,
      label: schemeClasses.find((item) => item.value === level)?.label ?? level,
      weeks: printableWeeks.filter((week) => week.classLevel === level),
    })).filter((group) => group.weeks.length > 0);
    const subjectHref = `/learn/subjects/${p.subjectSlug}`;

    return (
      <div className="min-h-[65vh] bg-[#e7eefc] dark:bg-[#0b0f14]">
        <div className="mx-auto max-w-6xl space-y-8 px-4 py-10">
          <div className="flex items-center gap-3 text-sm font-semibold text-black/80 dark:text-white/80">
            <Link href={`/learn/subjects?section=${selectedSection}&term=${encodeURIComponent(term)}`} className="inline-flex items-center gap-2 hover:underline underline-offset-4">
              <ChevronLeft className="h-4 w-4" /> Change subject
            </Link>
          </div>
          <header className="flex items-start gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#b7c6ff] text-2xl font-extrabold text-black">{subjectName.slice(0, 1)}</div>
            <div>
              <p className="text-sm text-black/65 dark:text-white/65">{classLabel}</p>
              <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white md:text-5xl">{subjectName}</h1>
              <p className="mt-1 text-sm text-black/70 dark:text-white/70">{selectedTermLabel} · Scheme of Work</p>
            </div>
          </header>

          <form action={subjectHref} method="get" className="grid gap-4 rounded-2xl border border-black/10 bg-white/75 p-4 shadow-sm dark:border-white/10 dark:bg-white/5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
            <input type="hidden" name="section" value={selectedSection} />
            <label className="grid gap-2 text-xs font-bold uppercase tracking-wide text-black/60 dark:text-white/60">Class
              <select name="class" defaultValue={classChoice} className="h-12 rounded-xl border border-black/15 bg-white px-3 text-sm font-semibold text-black dark:border-white/15 dark:bg-[#161616] dark:text-white">
                <option value="all">All classes</option>
                {schemeClasses.filter((item) => !section || item.value.startsWith(selectedSection === "jss" ? "JSS" : "SS")).map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <label className="grid gap-2 text-xs font-bold uppercase tracking-wide text-black/60 dark:text-white/60">Term
              <select name="term" defaultValue={term} className="h-12 rounded-xl border border-black/15 bg-white px-3 text-sm font-semibold text-black dark:border-white/15 dark:bg-[#161616] dark:text-white">
                {schemeTerms.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <button type="submit" className="h-12 rounded-xl bg-black px-5 text-sm font-bold text-white hover:bg-black/85 dark:bg-white dark:text-black dark:hover:bg-white/90">Show topics</button>
          </form>

          {!schemeDatabaseReady ? (
            <div role="status" className="rounded-2xl border border-amber-500/30 bg-amber-50 p-6 text-sm leading-6 text-amber-950 dark:bg-amber-950/25 dark:text-amber-100">
              <div className="font-bold">The replacement scheme is not available yet.</div>
              <p className="mt-1">{schemeDatabaseError
                ? "The scheme table is missing or could not be read. Apply the SQL scripts in supabase/learn_scheme_of_work_seed/, then reload this page."
                : "The uploaded scheme has not been loaded into the connected database yet. Apply the SQL scripts in supabase/learn_scheme_of_work_seed/, then reload this page."}</p>
            </div>
          ) : printableWeeks.length === 0 ? (
            <div role="status" className="rounded-2xl border border-black/10 bg-white/70 p-6 text-sm leading-6 text-black/70 dark:border-white/10 dark:bg-white/5 dark:text-white/70">
              No imported topics are available for {classLabel}, {selectedTermLabel}, {subjectName}.
            </div>
          ) : (
            <section aria-label={`${classLabel} ${selectedTermLabel} ${subjectName} topics`} className="space-y-5">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-black dark:text-white">Topics ({printableWeeks.length})</h2>
                <p className="mt-1 text-sm text-black/60 dark:text-white/60">Open a topic to see its subtopics.</p>
              </div>
              {weekGroups.map((group) => (
                <div key={group.level} className="space-y-3">
                  {classChoice === "all" ? <h3 className="text-lg font-bold text-black dark:text-white">{group.label}</h3> : null}
                  <ol className="overflow-hidden rounded-2xl border border-black/10 bg-white/70 dark:border-white/10 dark:bg-white/5">
                    {group.weeks.map((week) => {
                      const extraDetails = schemeDetailRows(week);
                      return (
                        <li key={week.id} className="border-b border-black/10 last:border-0 dark:border-white/10">
                          <details>
                            <summary className="flex cursor-pointer list-none items-center gap-4 px-4 py-4 transition-colors hover:bg-white/60 dark:hover:bg-white/10">
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/75 text-sm font-extrabold text-black dark:bg-white/10 dark:text-white">{week.weekNumber ?? week.sequenceNumber}</span>
                              <span className="min-w-0 flex-1 font-extrabold tracking-tight text-black dark:text-white">{week.topic.trim() || `Week ${week.sequenceNumber}`}</span>
                              <span className="text-sm font-semibold text-black/60 dark:text-white/60">{week.subtopics.length} subtopics</span>
                              <span aria-hidden="true" className="text-xl leading-none text-black/50 dark:text-white/50">+</span>
                            </summary>
                            <div className="border-t border-black/10 px-5 py-5 dark:border-white/10">
                              {week.subtopics.length ? (
                                <ol className="ml-6 list-decimal space-y-2 text-sm leading-6 text-black/80 dark:text-white/80">
                                  {week.subtopics.map((subtopic, index) => <li key={`${week.id}-${index}`}>{subtopic}</li>)}
                                </ol>
                              ) : <p className="text-sm text-black/60 dark:text-white/60">No subtopics were listed for this week.</p>}
                              {extraDetails.length ? (
                                <details className="mt-5 border-t border-black/10 pt-4 dark:border-white/10">
                                  <summary className="cursor-pointer text-sm font-semibold text-black/65 underline underline-offset-4 dark:text-white/65">Additional source breakdown</summary>
                                  <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                                    {extraDetails.map(([label, value]) => <div key={label}><dt className="text-xs font-bold uppercase text-black/50 dark:text-white/50">{label}</dt><dd className="mt-1 whitespace-pre-line text-sm text-black/75 dark:text-white/75">{value}</dd></div>)}
                                  </dl>
                                </details>
                              ) : null}
                              {week.sourcePage ? <p className="mt-4 text-xs text-black/45 dark:text-white/45">Source page {week.sourcePage}</p> : null}
                            </div>
                          </details>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ))}
            </section>
          )}
        </div>
      </div>
    );
  }

  if (!subject) {
    redirect(`/learn/subjects${section ? `?section=${section}` : ""}`);
  }

  const allTopics = section
    ? await listCurriculumTopicsBySubjectAndSection(subject.slug, section)
    : await listCurriculumTopicsBySubjectSlug(subject.slug);

  const years = Array.from(new Set(allTopics.map((t) => t.yearGroup).filter(Boolean))) as string[];
  const threads = Array.from(new Set(allTopics.map((t) => t.thread).filter(Boolean))) as string[];
  const yearFilter = sp?.year ?? "All";
  const threadFilter = sp?.thread ?? "All";

  const topics = allTopics.filter((t) => {
    const yearOk = yearFilter === "All" ? true : t.yearGroup === yearFilter;
    const threadOk = threadFilter === "All" ? true : t.thread === threadFilter;
    return yearOk && threadOk;
  });

  const lessonCountEntries = await Promise.all(topics.map(async (t) => [t.slug, (await listCurriculumLessonsByTopicSlug(t.slug)).length] as const));
  const lessonCounts = Object.fromEntries(lessonCountEntries);

  const sectionLabel = section === "primary" ? "Primary" : section === "jss" ? "Junior Secondary" : section === "sss" ? "Senior Secondary" : "All sections";

  if (role === "student") {
    return (
      <div className="bg-[#e7eefc] dark:bg-[#0b0f14]">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <div className="flex items-center gap-3 text-sm font-semibold text-black/80 dark:text-white/80">
            <Link
              href={`/learn/subjects${section ? `?section=${encodeURIComponent(section)}` : ""}`}
              className="inline-flex items-center gap-2 hover:underline underline-offset-4"
            >
              <ChevronLeft className="h-4 w-4" />
              Change subject
            </Link>
          </div>

          <div className="mt-8 flex items-start gap-5">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#b7c6ff] text-black">
              <div className="text-2xl font-extrabold">{subject.name.slice(0, 1)}</div>
            </div>
            <div className="min-w-0">
              <h1 className="text-5xl font-extrabold tracking-tight text-black dark:text-white">{subject.name}</h1>
              <div className="mt-1 text-sm text-black/70 dark:text-white/70">{sectionLabel}</div>
            </div>
          </div>

          <div className="mt-10">
            <div className="flex items-center gap-3 text-lg font-extrabold tracking-tight text-black dark:text-white">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-yellow-300 text-black">
                i
              </span>
              Choose a topic ({topics.length})
            </div>

            <div className="mt-5 overflow-hidden rounded-2xl border border-black/10 bg-white/10 backdrop-blur-md dark:border-white/10 dark:bg-white/5">
              <div className="divide-y divide-black/10 dark:divide-white/10">
                {topics.map((t, idx) => {
                  const lessons = lessonCounts[t.slug] ?? 0;
                  return (
                    <Link
                      key={t.id}
                      href={`/learn/topics/${t.slug}`}
                      className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-white/10 dark:hover:bg-white/10"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-md bg-white/40 text-sm font-extrabold text-black dark:bg-white/10 dark:text-white">
                        {idx + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-base font-extrabold tracking-tight text-black dark:text-white">
                          {t.name}
                        </div>
                      </div>
                      <div className="hidden text-sm font-semibold text-black/70 dark:text-white/70 md:block">
                        {lessons} subtopics
                      </div>
                      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-white/10 text-black dark:border-white/10 dark:text-white">
                        <ArrowRight className="h-4 w-4" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#cbd7ff] dark:bg-[#1f2a44]">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex items-start gap-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-black bg-[#cbd7ff] text-black dark:border-white dark:bg-[#1f2a44] dark:text-white">
            <div className="text-2xl font-extrabold">{subject.name.slice(0, 1)}</div>
          </div>
          <div className="min-w-0 space-y-1">
            <div className="text-sm font-semibold text-black/70 dark:text-white/70">{sectionLabel}</div>
            <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white">{subject.name}</h1>
            <div className="text-sm text-black/70 dark:text-white/70">
              Browse the topics and subtopics currently listed for this subject.
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-transparent">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_320px]">
            <div className="space-y-10">
              <div className="rounded-2xl border border-black/10 bg-white/15 p-8 backdrop-blur-md dark:border-white/10 dark:bg-white/5">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_180px] lg:items-center">
                  <div className="space-y-3">
                    <div className="text-2xl font-extrabold tracking-tight">
                      Curriculum topics and learning resources for {subject.name.toLowerCase()}.
                    </div>
                    <div className="text-sm text-black/70 dark:text-white/70">
                      Browse the topics currently available for this subject and class.
                    </div>
                    <Link href="#curriculum-topics" className="mt-2 inline-flex h-10 items-center justify-center rounded-md bg-black px-4 text-sm font-medium text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-white/90">
                      Browse topics
                    </Link>
                  </div>
                  <div className="hidden lg:flex items-center justify-end">
                    <div className="h-24 w-24 rounded-2xl bg-black/5 dark:bg-white/10" />
                  </div>
                </div>
              </div>

              <div id="curriculum-topics" className="space-y-4">
                <div className="text-2xl font-extrabold tracking-tight">Units ({topics.length})</div>

                <div className="rounded-2xl border border-black/10 bg-white/10 p-6 backdrop-blur-md dark:border-white/10 dark:bg-white/5">
                  <div className="flex items-start justify-between gap-6">
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <div className="text-2xl font-extrabold tracking-tight">{subject.name} units</div>
                        {subject.isNew ? (
                          <span className="rounded-md bg-black px-2 py-1 text-xs font-semibold text-white dark:bg-white dark:text-black">
                            New
                          </span>
                        ) : null}
                      </div>
                      <div className="text-sm text-black/70 dark:text-white/70">
                        Brand-new teaching resources, thoughtfully crafted by teachers for classroom needs.
                      </div>
                    </div>

                    <Link
                      href={`/learn/subjects/${subject.slug}${section ? `?section=${section}` : ""}`}
                      className="hidden items-center gap-2 text-sm font-semibold text-black/80 hover:underline underline-offset-4 dark:text-white/80 lg:flex"
                    >
                      Full {section === "primary" ? "primary" : section === "jss" ? "junior" : section === "sss" ? "senior" : ""} curriculum
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black text-white dark:bg-white dark:text-black">
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </Link>
                  </div>

                  <div className="mt-6 space-y-3">
                    {topics.length === 0 ? (
                      <div className="rounded-xl border border-black/10 bg-white/10 p-5 text-sm text-black/70 backdrop-blur-md dark:border-white/10 dark:bg-white/5 dark:text-white/70">
                        Topic outlines for this subject and class are being prepared. Check back as Learn’s curriculum coverage expands.
                      </div>
                    ) : (
                      topics.map((t, idx) => {
                        const lessons = lessonCounts[t.slug] ?? 0;
                        return (
                          <div
                            key={t.id}
                            className="flex items-center gap-4 rounded-xl border border-black/10 bg-white/10 px-4 py-3 backdrop-blur-md dark:border-white/10 dark:bg-white/5"
                          >
                            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#b7c6ff] text-sm font-extrabold text-black dark:bg-[#1f2a44] dark:text-white">
                              {idx + 1}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="truncate font-semibold tracking-tight text-black dark:text-white">{t.name}</div>
                            </div>


                            <div className="hidden items-center gap-6 text-sm text-black/70 dark:text-white/70 md:flex">
                              <div className="min-w-[72px] text-right">{t.yearGroup ?? "Year"}</div>
                              <div className="min-w-[84px] text-right">{lessons} subtopics</div>
                              <button
                                type="button"
                                className="flex h-9 w-9 items-center justify-center rounded-md border border-black/20 text-black/70 hover:bg-black/5 hover:text-black dark:border-white/15 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white"
                                aria-label="Save"
                              >
                                <Bookmark className="h-4 w-4" />
                              </button>
                            </div>

                            <Button
                              asChild
                              variant="secondary"
                              className="rounded-md border-2 border-black bg-transparent text-black hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10"
                            >
                              <Link href={`/learn/topics/${t.slug}`}>View</Link>
                            </Button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>

            <aside className="space-y-10">
              <div className="space-y-4">
                <div className="text-sm font-semibold tracking-tight">Filters</div>

                <div className="space-y-3">
                  <div className="text-xs font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">Year</div>
                  <div className="flex flex-wrap gap-2">
                    {["All", ...years].map((y) => (
                      <Link
                        key={y}
                        href={`/learn/subjects/${subject.slug}?${section ? `section=${encodeURIComponent(section)}&` : ""}year=${encodeURIComponent(y)}&thread=${encodeURIComponent(threadFilter)}`}
                        className={cn(
                          "rounded-md border-2 px-4 py-2 text-sm font-semibold",
                          y === yearFilter
                            ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                            : "border-black bg-white text-black hover:bg-black/5 dark:border-white dark:bg-black dark:text-white dark:hover:bg-white/10"
                        )}
                      >
                        {y}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="text-xs font-semibold uppercase tracking-wide text-black/60 dark:text-white/60">Threads</div>
                  <div className="space-y-2">
                    {["All", ...threads].map((th) => {
                      const active = th === threadFilter;
                      return (
                        <Link
                          key={th}
                          href={`/learn/subjects/${subject.slug}?${section ? `section=${encodeURIComponent(section)}&` : ""}year=${encodeURIComponent(yearFilter)}&thread=${encodeURIComponent(th)}`}
                          className={cn(
                            "flex items-center gap-3 rounded-md border-2 px-4 py-3 text-sm",
                            active
                              ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                              : "border-black bg-white text-black hover:bg-black/5 dark:border-white dark:bg-black dark:text-white dark:hover:bg-white/10"
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-4 w-4 items-center justify-center rounded-full border",
                              active ? "border-white dark:border-black" : "border-black/40 dark:border-white/40"
                            )}
                          >
                            {active ? <span className={cn("h-2 w-2 rounded-full", active ? "bg-white dark:bg-black" : "")} /> : null}
                          </span>
                          <span className="font-semibold">{th}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>

              {hasTutorAccess(role) ? (
                <div className="rounded-2xl border border-black/10 bg-transparent p-5 dark:border-white/10">
                  <div className="text-sm font-semibold tracking-tight">Teacher tools</div>
                  <div className="mt-2 text-sm text-black/70 dark:text-white/70">
                    Create units and add lesson slides, worksheets, quizzes and schemes.
                  </div>
                  <div className="mt-4 flex flex-col gap-2">
                    <CreateTopicDialog subjectSlug={subject.slug} defaultSchoolSection={section ?? "jss"} />
                    <Button
                      asChild
                      variant="secondary"
                      className="rounded-md border-2 border-black bg-transparent text-black hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10"
                    >
                      <Link href="/learn/teacher/upload-template?type=slides">Upload slides</Link>
                    </Button>
                    <Button
                      asChild
                      variant="secondary"
                      className="rounded-md border-2 border-black bg-transparent text-black hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10"
                    >
                      <Link href="/learn/teacher/upload-template?type=worksheet">Upload worksheet</Link>
                    </Button>
                    <Button
                      asChild
                      variant="secondary"
                      className="rounded-md border-2 border-black bg-transparent text-black hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10"
                    >
                      <Link href={`/learn/teacher/create-question?subjectSlug=${encodeURIComponent(subject.slug)}`}>
                        Create quiz
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="secondary"
                      className="rounded-md border-2 border-black bg-transparent text-black hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10"
                    >
                      <Link href={`/learn/teacher/create-essay?subjectSlug=${encodeURIComponent(subject.slug)}`}>
                        Create essay
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="secondary"
                      className="rounded-md border-2 border-black bg-transparent text-black hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10"
                    >
                      <Link href={`/learn/teacher/notes/create?subjectSlug=${encodeURIComponent(subject.slug)}`}>
                        Create note
                      </Link>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-black/10 bg-transparent p-5 dark:border-white/10">
                  <div className="text-sm font-semibold tracking-tight">Student access</div>
                  <div className="mt-2 text-sm text-black/70 dark:text-white/70">
                    Students can access notes, quizzes and worksheets.
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
