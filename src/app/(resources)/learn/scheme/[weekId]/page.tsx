import { Button } from "@/components/ui/button";
import { getPlatformRole, hasTutorAccess } from "@/lib/platform/session";
import { DigitalLessonExperience } from "@/components/platform/DigitalLessonExperience";
import { digitalTechnologiesJSS1Term1 } from "@/lib/platform/digital-technologies-jss1-term1";
import { digitalTechnologiesJSS23Term1 } from "@/lib/platform/digital-technologies-jss23-term1";
import { digitalTechnologiesSSTerm1, getDigitalTechnologyLesson } from "@/lib/platform/digital-technologies-ss-term1";
import { getSchemeWeekDetailsById, listSchemeOfWorkWeekPage } from "@/lib/platform/store";
import { canonicalSchemeSubjectSlug, displaySchemeSubjectName } from "@/lib/platform/scheme-subjects";
import { getSchemeSubtopicLessons } from "@/lib/platform/scheme-subtopic-lessons";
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
  const pageLabel = `Week ${week.weekNumber ?? week.sequenceNumber}`;
  const lessons = getSchemeSubtopicLessons(week);

  return (
    <main className="min-h-[calc(100vh-8rem)] bg-[#f6eaf4] px-4 py-8 text-slate-950 dark:bg-[#0b0f14] dark:text-white sm:py-12">
      <div className="mx-auto max-w-2xl">
        <Link href={backHref} prefetch={false} className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-slate-800 hover:underline dark:text-slate-200">
          <ArrowLeft className="h-4 w-4" /> Change unit
        </Link>

        <header className="mt-6 flex items-center gap-4 border-b border-white/80 pb-5 dark:border-white/10">
          <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#e4c5df] text-slate-900">
            <FileText className="h-7 w-7" strokeWidth={1.6} />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{subjectName}</p>
            <h1 className="mt-1 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{week.topic.trim() || pageLabel}</h1>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{className(week.classLevel)} · {week.term} · {pageLabel}</p>
          </div>
        </header>

        <section className="mt-5" aria-labelledby="choose-lesson-heading">
          <h2 id="choose-lesson-heading" className="flex items-center gap-2 text-sm font-bold">
            <span aria-hidden="true" className="flex h-5 w-5 items-center justify-center rounded-full bg-[#ffe253] text-[11px]">i</span>
            Choose a lesson ({lessons.length})
          </h2>
          {lessons.length ? (
            <ol className="mt-3 space-y-2 rounded-xl bg-[#edd9e9] p-2">
              {lessons.map((lesson, index) => (
                <li key={`${week.id}-lesson-${index}`}>
                  <Link
                    href={`/learn/scheme/${encodeURIComponent(week.id)}/lesson/${index + 1}`}
                    prefetch={false}
                    className="group flex min-h-[58px] items-center gap-4 rounded-md bg-white px-4 py-3 transition hover:bg-[#fffaff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:bg-[#18202b] dark:hover:bg-[#202a38]"
                  >
                    <span className="w-4 shrink-0 text-base font-extrabold">{index + 1}</span>
                    <span className="min-w-0 flex-1 text-sm font-semibold leading-5">{lesson.title}</span>
                    <span className="hidden text-xs text-slate-600 sm:inline">{lesson.outcome ? "Lesson outcome" : "Lesson"}</span>
                    <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 rounded-lg bg-white p-5 text-sm leading-6 text-slate-600 dark:bg-white/5 dark:text-slate-300">Lesson topics are being prepared for this unit.</p>
          )}
        </section>

        {teacher ? (
          <section className="mt-5 rounded-xl border border-white/80 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-bold">Teacher tools</h2>
              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm" className="bg-[#202124] text-white hover:bg-black dark:bg-white dark:text-black">
                  <Link href={`/api/curriculum/scheme-weeks/${encodeURIComponent(week.id)}/download`} prefetch={false}><Download className="mr-2 h-4 w-4" />Download outline</Link>
                </Button>
                <Button asChild variant="outline" size="sm"><Link href={`/learn/teacher/notes/create?subjectSlug=${encodeURIComponent(subjectSlug)}`} prefetch={false}><FileText className="mr-2 h-4 w-4" />Create note</Link></Button>
                <Button asChild variant="outline" size="sm"><Link href={`/learn/teacher/create-question?subjectSlug=${encodeURIComponent(subjectSlug)}`} prefetch={false}><FileQuestion className="mr-2 h-4 w-4" />Create quiz</Link></Button>
              </div>
            </div>
            {extras.length ? (
              <details className="mt-4 border-t border-black/10 pt-3 dark:border-white/10">
                <summary className="cursor-pointer text-sm font-semibold underline underline-offset-4">Source details</summary>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2">{extras.map(({ label, value }) => <div key={label}><dt className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</dt><dd className="mt-1 whitespace-pre-line text-sm leading-6">{value}</dd></div>)}</dl>
              </details>
            ) : null}
          </section>
        ) : null}

        {previousTopic || nextTopic ? (
          <nav aria-label="Unit sequence" className="mt-5 grid gap-2 sm:grid-cols-2">
            {previousTopic ? (
              <Link href={`/learn/scheme/${encodeURIComponent(previousTopic.id)}`} prefetch={false} className="group rounded-lg bg-white/90 p-4 transition hover:bg-white dark:bg-white/5 dark:hover:bg-white/10">
                <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300"><ArrowLeft className="h-4 w-4" />Previous unit</span>
                <span className="mt-2 block text-sm font-semibold group-hover:underline">{previousTopic.topic || `Week ${previousTopic.sequenceNumber}`}</span>
              </Link>
            ) : <div />}
            {nextTopic ? (
              <Link href={`/learn/scheme/${encodeURIComponent(nextTopic.id)}`} prefetch={false} className="group rounded-lg bg-white/90 p-4 text-right transition hover:bg-white dark:bg-white/5 dark:hover:bg-white/10">
                <span className="flex items-center justify-end gap-2 text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">Next unit<ArrowRight className="h-4 w-4" /></span>
                <span className="mt-2 block text-sm font-semibold group-hover:underline">{nextTopic.topic || `Week ${nextTopic.sequenceNumber}`}</span>
              </Link>
            ) : null}
          </nav>
        ) : null}
      </div>
    </main>
  );
}
