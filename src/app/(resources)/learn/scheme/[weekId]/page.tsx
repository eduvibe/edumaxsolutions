import { Button } from "@/components/ui/button";
import { getPlatformRole, hasTutorAccess } from "@/lib/platform/session";
import { DigitalLessonExperience } from "@/components/platform/DigitalLessonExperience";
import { digitalTechnologiesJSS1Term1 } from "@/lib/platform/digital-technologies-jss1-term1";
import { digitalTechnologiesJSS23Term1 } from "@/lib/platform/digital-technologies-jss23-term1";
import { digitalTechnologiesSSTerm1, getDigitalTechnologyLesson } from "@/lib/platform/digital-technologies-ss-term1";
import { getSchemeWeekDetailsById, listSchemeOfWorkWeekPage } from "@/lib/platform/store";
import { canonicalSchemeSubjectSlug, displaySchemeSubjectName } from "@/lib/platform/scheme-subjects";
import { getNigerianSchemeLearningGoals } from "@/lib/platform/nigerian-scheme-outcomes";
import type { SchemeWeekSummary } from "@/lib/platform/types";
import { ArrowLeft, ArrowRight, Download, FileQuestion, FileText } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

const WEEKS_PER_PAGE = 10;

function sourceDetails(details: Record<string, unknown>) {
  const hidden = new Set(["page", "week", "topic", "topics", "theme / topic", "thème / unité", "content", "content_items", "cells"]);
  return Object.entries(details)
    .filter(([key, value]) => !hidden.has(key.toLowerCase()) && value !== null && value !== undefined && value !== "")
    .map(([key, value]) => ({
      label: key.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
      value: Array.isArray(value) ? value.map(String).join(" · ") : typeof value === "string" ? value : JSON.stringify(value),
    }));
}

function className(level: string) {
  return level.startsWith("SS") ? `SSS ${level.slice(2)}` : `JSS ${level.slice(3)}`;
}

type PageProps = { params: Promise<{ weekId: string }> };

export default async function SchemeTopicPage({ params }: PageProps) {
  const { weekId } = await params;
  const localLessonMatch = weekId.match(/^digital-technologies-(JSS[123]|SS[123])-week-(\d+)$/i);
  if (localLessonMatch) {
    const classLevel = localLessonMatch[1].toUpperCase() as "JSS1" | "JSS2" | "JSS3" | "SS1" | "SS2" | "SS3";
    const lessonWeek = Number(localLessonMatch[2]);
    const authoredLesson = getDigitalTechnologyLesson(classLevel, lessonWeek, "First Term");
    if (!authoredLesson) notFound();
    const classLessons = [...digitalTechnologiesJSS1Term1, ...digitalTechnologiesJSS23Term1, ...digitalTechnologiesSSTerm1]
      .filter((item) => item.classLevel === classLevel)
      .sort((a, b) => a.week - b.week);
    const position = classLessons.findIndex((item) => item.week === lessonWeek);
    const previousLesson = classLessons[position - 1];
    const nextLesson = classLessons[position + 1];
    const section = classLevel.startsWith("JSS") ? "jss" : "sss";
    return (
      <DigitalLessonExperience
        lesson={authoredLesson}
        backHref={`/learn/subjects/digital-technologies?section=${section}&class=${classLevel}&term=${encodeURIComponent("First Term")}`}
        previousHref={previousLesson ? `/learn/scheme/digital-technologies-${classLevel}-week-${previousLesson.week}` : undefined}
        nextHref={nextLesson ? `/learn/scheme/digital-technologies-${classLevel}-week-${nextLesson.week}` : undefined}
      />
    );
  }
  if (!/^[0-9a-f-]{36}$/i.test(weekId)) notFound();
  const [week, role] = await Promise.all([getSchemeWeekDetailsById(weekId), getPlatformRole()]);
  if (!week) notFound();

  const teacher = hasTutorAccess(role);
  const subjectSlug = canonicalSchemeSubjectSlug(week.subjectSlug);
  const subjectName = displaySchemeSubjectName(week.subjectSlug, week.subjectName);
  const backHref = `/learn/subjects/${encodeURIComponent(subjectSlug)}?section=${week.schoolSection}&class=${week.classLevel}&term=${encodeURIComponent(week.term)}`;

  // Resolve adjacent topics so the lesson-like page can offer an explicit
  // previous/next route without requiring the learner to return to the list.
  const currentPage = Math.floor(Math.max(0, week.sequenceNumber - 1) / WEEKS_PER_PAGE);
  const currentPageResult = await listSchemeOfWorkWeekPage(week.classLevel, week.term, week.subjectSlug, currentPage).catch(() => ({ weeks: [], total: 0 }));
  const currentIndex = currentPageResult.weeks.findIndex((item) => item.id === week.id);
  let previousTopic: SchemeWeekSummary | undefined = currentIndex > 0 ? currentPageResult.weeks[currentIndex - 1] : undefined;
  let nextTopic: SchemeWeekSummary | undefined = currentIndex >= 0 ? currentPageResult.weeks[currentIndex + 1] : undefined;
  if (!previousTopic && currentPage > 0) {
    const previousPage = await listSchemeOfWorkWeekPage(week.classLevel, week.term, week.subjectSlug, currentPage - 1).catch(() => null);
    previousTopic = previousPage?.weeks.at(-1);
  }
  if (!nextTopic && currentPageResult.total > (currentPage + 1) * WEEKS_PER_PAGE) {
    const nextPage = await listSchemeOfWorkWeekPage(week.classLevel, week.term, week.subjectSlug, currentPage + 1).catch(() => null);
    nextTopic = nextPage?.weeks[0];
  }

  const extras = teacher ? sourceDetails(week.details) : [];
  const topics = week.subtopics;
  const pageLabel = `Week ${week.weekNumber ?? week.sequenceNumber}`;
  const authoredLesson = week.schoolSection === "jss" || week.schoolSection === "sss"
    ? getDigitalTechnologyLesson(week.classLevel, week.weekNumber ?? week.sequenceNumber, week.term)
    : undefined;

  if (authoredLesson && subjectSlug === "digital-technologies") {
    const authoredNeighbors = currentPageResult.weeks
      .filter((item) => item.id !== week.id && getDigitalTechnologyLesson(item.classLevel, item.weekNumber ?? item.sequenceNumber, item.term))
      .sort((a, b) => a.sequenceNumber - b.sequenceNumber);
    const priorAuthoredTopic = authoredNeighbors.filter((item) => item.sequenceNumber < week.sequenceNumber).at(-1);
    const nextAuthoredTopic = authoredNeighbors.find((item) => item.sequenceNumber > week.sequenceNumber);
    return (
      <DigitalLessonExperience
        lesson={authoredLesson}
        backHref={backHref}
        previousHref={priorAuthoredTopic ? `/learn/scheme/${encodeURIComponent(priorAuthoredTopic.id)}` : undefined}
        nextHref={nextAuthoredTopic ? `/learn/scheme/${encodeURIComponent(nextAuthoredTopic.id)}` : undefined}
      />
    );
  }

  const learningGoals = getNigerianSchemeLearningGoals(week.classLevel, week.term, week.subjectSlug, week.sequenceNumber);

  return (
    <main className="min-h-[70vh] bg-[#f7f8fc] text-[#111827] dark:bg-[#0b0f14] dark:text-white">
      <section className="border-b border-indigo-100 bg-[#e7edff] dark:border-white/10 dark:bg-[#151e32]">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-5 sm:px-6 sm:pb-10">
          <nav aria-label="Breadcrumb" className="mb-7 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-600 dark:text-slate-300 sm:text-sm">
            <Link href="/learn/subjects" prefetch={false} className="hover:underline">Subjects</Link>
            <span aria-hidden="true">›</span>
            <Link href={`/learn/subjects?section=${week.schoolSection}`} prefetch={false} className="hover:underline">{week.schoolSection === "jss" ? "Junior secondary" : "Senior secondary"}</Link>
            <span aria-hidden="true">›</span>
            <Link href={backHref} className="hover:underline" prefetch={false}>{subjectName}</Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page">{week.term} · {pageLabel}</span>
          </nav>

          <div className="flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-4xl">
              <div className="mb-3 flex flex-wrap gap-2">
                <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-indigo-950 shadow-sm dark:bg-white/10 dark:text-white">{className(week.classLevel)}</span>
                <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-indigo-950 shadow-sm dark:bg-white/10 dark:text-white">{week.term}</span>
                <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-indigo-950 shadow-sm dark:bg-white/10 dark:text-white">{pageLabel}</span>
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl">{week.topic.trim() || pageLabel}</h1>
              <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{subjectName} <span aria-hidden="true">·</span> Nigerian Scheme of Work</p>
            </div>
            {teacher ? (
              <Button asChild className="rounded-md bg-[#202124] text-white hover:bg-black dark:bg-white dark:text-black dark:hover:bg-white/90">
                <Link href={`/api/curriculum/scheme-weeks/${encodeURIComponent(week.id)}/download`} prefetch={false}><Download className="mr-2 h-4 w-4" />Download outline</Link>
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      <div className="sticky top-[9.5rem] z-30 border-b lg:top-[6.5rem] border-black/10 bg-white/95 shadow-sm backdrop-blur dark:border-white/10 dark:bg-[#111827]/95">
        <div className="mx-auto flex min-h-14 max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <Link href={backHref} className="inline-flex min-h-10 items-center gap-2 rounded-md px-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10" prefetch={false}>
            <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">All {subjectName} topics</span><span className="sm:hidden">All topics</span>
          </Link>
          <nav aria-label="Topic sequence" className="flex items-center gap-2">
            {previousTopic ? (
              <Button asChild variant="outline" size="sm" className="max-w-[45vw] rounded-md border-black/15 dark:border-white/15">
                <Link href={`/learn/scheme/${encodeURIComponent(previousTopic.id)}`} prefetch={false} aria-label={`Previous topic: ${previousTopic.topic}`}><ArrowLeft className="mr-1 h-4 w-4 shrink-0" /><span className="truncate">Previous</span></Link>
              </Button>
            ) : null}
            {nextTopic ? (
              <Button asChild size="sm" className="max-w-[45vw] rounded-md bg-[#202124] text-white hover:bg-black dark:bg-white dark:text-black">
                <Link href={`/learn/scheme/${encodeURIComponent(nextTopic.id)}`} prefetch={false} aria-label={`Next topic: ${nextTopic.topic}`}><span className="truncate">Next topic</span><ArrowRight className="ml-1 h-4 w-4 shrink-0" /></Link>
              </Button>
            ) : null}
          </nav>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8 lg:py-10">
        <aside className="space-y-4 lg:sticky lg:top-[11rem] lg:self-start">
          <section className="rounded-xl border border-black/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/5" aria-labelledby="topic-details-heading">
            <h2 id="topic-details-heading" className="text-sm font-bold">Topic details</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Class</dt><dd className="text-right font-semibold">{className(week.classLevel)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Term</dt><dd className="text-right font-semibold">{week.term}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Sequence</dt><dd className="text-right font-semibold">{pageLabel}</dd></div>
              {week.sourcePage ? <div className="flex justify-between gap-3"><dt className="text-slate-500 dark:text-slate-400">Source page</dt><dd className="text-right font-semibold">{week.sourcePage}</dd></div> : null}
            </dl>
          </section>

          {topics.length ? (
            <nav aria-label="On this page" className="rounded-xl border border-black/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/5">
              <h2 className="text-sm font-bold">On this page</h2>
              <ol className="mt-3 space-y-2">
                {topics.map((topic, index) => <li key={`${week.id}-nav-${index}`}><a href={`#topic-part-${index + 1}`} className="block rounded-md px-2 py-1.5 text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white">{index + 1}. {topic}</a></li>)}
              </ol>
            </nav>
          ) : null}
        </aside>

        <article className="min-w-0 space-y-6">
          {learningGoals ? (
            <section className="rounded-xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-7 dark:border-white/10 dark:bg-white/5" aria-labelledby="learning-goals-heading">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-indigo-800 dark:bg-indigo-300/10 dark:text-indigo-200">JSS 1 · First Term</span>
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Learning goals</span>
              </div>
              <h2 id="learning-goals-heading" className="mt-3 text-lg font-bold">Learning outcome</h2>
              <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-200">{learningGoals.outcome}</p>
              {learningGoals.objectives.length ? (
                <div className="mt-5 border-t border-black/10 pt-4 dark:border-white/10">
                  <h3 className="text-sm font-bold">Lesson objectives</h3>
                  <ul className="mt-3 space-y-2">
                    {learningGoals.objectives.map((objective, index) => (
                      <li key={`${week.id}-objective-${index}`} className="flex gap-3 text-sm leading-6 text-slate-700 dark:text-slate-200">
                        <span aria-hidden="true" className="mt-2 h-2 w-2 shrink-0 rounded-full bg-indigo-500" />
                        <span>{objective}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          ) : null}

          <section className="rounded-xl border border-black/10 bg-white p-5 shadow-sm sm:p-7 dark:border-white/10 dark:bg-white/5" aria-labelledby="learning-outline-heading">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-black/10 pb-4 dark:border-white/10">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-indigo-700 dark:text-indigo-300">{subjectName}</p>
                <h2 id="learning-outline-heading" className="mt-1 text-xl font-bold">Learning outline</h2>
              </div>
              <span className="text-sm text-slate-500 dark:text-slate-400">{topics.length ? `${topics.length} focus points` : "Curriculum outline"}</span>
            </div>

            {topics.length ? (
              <ol className="mt-5 space-y-3">
                {topics.map((topic, index) => (
                  <li id={`topic-part-${index + 1}`} key={`${week.id}-${index}`} className="scroll-mt-40 rounded-lg border border-black/10 bg-[#fafbff] p-4 sm:p-5 dark:border-white/10 dark:bg-white/[0.03]">
                    <div className="flex items-start gap-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#dbe4ff] text-sm font-extrabold text-indigo-950 dark:bg-white/15 dark:text-white">{index + 1}</span>
                      <h3 className="pt-1 text-base font-semibold leading-6">{topic}</h3>
                    </div>
                  </li>
                ))}
              </ol>
            ) : week.content.trim() ? (
              <div className="mt-5 whitespace-pre-line rounded-lg bg-[#fafbff] p-4 text-base leading-7 text-slate-800 dark:bg-white/[0.03] dark:text-slate-200">{week.content}</div>
            ) : (
              <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-[#fafbff] p-6 dark:border-white/20 dark:bg-white/[0.03]">
                <h3 className="font-semibold">No topics yet</h3>
                <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">More learning content will appear here as it is added.</p>
              </div>
            )}
          </section>

          <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">This page presents the curriculum outline. Full lesson materials appear here as they are created and published.</p>

          {teacher ? (
            <section className="rounded-xl border border-black/10 bg-white p-5 shadow-sm sm:p-6 dark:border-white/10 dark:bg-white/5" aria-labelledby="teacher-tools-heading">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div><h2 id="teacher-tools-heading" className="text-lg font-bold">Teacher tools</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Build resources for this curriculum topic.</p></div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="outline" size="sm"><Link href={`/learn/teacher/notes/create?subjectSlug=${encodeURIComponent(subjectSlug)}`} prefetch={false}><FileText className="mr-2 h-4 w-4" />Create lesson note</Link></Button>
                  <Button asChild variant="outline" size="sm"><Link href={`/learn/teacher/create-question?subjectSlug=${encodeURIComponent(subjectSlug)}`} prefetch={false}><FileQuestion className="mr-2 h-4 w-4" />Create quiz</Link></Button>
                </div>
              </div>
              {extras.length ? (
                <details className="mt-5 border-t border-black/10 pt-4 dark:border-white/10">
                  <summary className="cursor-pointer text-sm font-semibold underline underline-offset-4">Source details</summary>
                  <dl className="mt-4 grid gap-4 sm:grid-cols-2">{extras.map(({ label, value }) => <div key={label}><dt className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</dt><dd className="mt-1 whitespace-pre-line text-sm leading-6">{value}</dd></div>)}</dl>
                </details>
              ) : null}
            </section>
          ) : null}
        </article>

        {previousTopic || nextTopic ? (
        <nav aria-label="Continue through topics" className="grid gap-3 lg:col-start-2 lg:grid-cols-2">
          {previousTopic ? (
            <Link href={`/learn/scheme/${encodeURIComponent(previousTopic.id)}`} prefetch={false} className="group rounded-xl border border-black/10 bg-white p-5 transition hover:border-indigo-300 hover:bg-indigo-50 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10">
              <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400"><ArrowLeft className="h-4 w-4" />Previous topic</span>
              <span className="mt-2 block font-semibold group-hover:underline">{previousTopic.topic || `Week ${previousTopic.sequenceNumber}`}</span>
            </Link>
          ) : <div />}
          {nextTopic ? (
            <Link href={`/learn/scheme/${encodeURIComponent(nextTopic.id)}`} prefetch={false} className="group rounded-xl border border-black/10 bg-white p-5 text-right transition hover:border-indigo-300 hover:bg-indigo-50 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10">
              <span className="flex items-center justify-end gap-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Next topic<ArrowRight className="h-4 w-4" /></span>
              <span className="mt-2 block font-semibold group-hover:underline">{nextTopic.topic || `Week ${nextTopic.sequenceNumber}`}</span>
            </Link>
          ) : null}
        </nav>
        ) : null}
      </div>
    </main>
  );
}
