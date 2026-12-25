import { getSchemeSubtopicLessons } from "@/lib/platform/scheme-subtopic-lessons";
import { getSchemeWeekDetailsById } from "@/lib/platform/store";
import { displaySchemeSubjectName } from "@/lib/platform/scheme-subjects";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, CircleHelp, Hand } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

type PageProps = { params: Promise<{ weekId: string; lessonNumber: string }> };

function className(level: string) {
  return level.startsWith("SS") ? `SSS ${level.slice(2)}` : `JSS ${level.slice(3)}`;
}

export default async function SchemeSubtopicLessonPage({ params }: PageProps) {
  const { weekId, lessonNumber } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(weekId) || !/^\d+$/.test(lessonNumber)) notFound();

  const week = await getSchemeWeekDetailsById(weekId);
  if (!week) notFound();

  const lessonIndex = Number(lessonNumber) - 1;
  const lessons = getSchemeSubtopicLessons(week);
  const lesson = lessons[lessonIndex];
  if (!lesson) notFound();

  const subjectName = displaySchemeSubjectName(week.subjectSlug, week.subjectName);
  const backHref = `/learn/scheme/${encodeURIComponent(week.id)}`;
  const previousLesson = lessons[lessonIndex - 1];
  const nextLesson = lessons[lessonIndex + 1];

  const stages = [
    { label: "Introduction", detail: "Prepare · review your lesson outcome", href: "#lesson-outcome", icon: Hand, color: "border-teal-300 bg-[#e5f7f4]" },
    { label: "Starter quiz", detail: "Activate · questions being prepared", icon: CircleHelp, color: "border-green-300 bg-[#edf9eb]" },
    { label: "Lesson materials", detail: "Learn · use the scheme focus", href: "#lesson-focus", icon: BookOpen, color: "border-fuchsia-300 bg-[#faedf7]" },
    { label: "Exit quiz", detail: "Check · questions being prepared", icon: CheckCircle2, color: "border-amber-300 bg-[#fff6cf]" },
  ];

  return (
    <main className="relative min-h-[calc(100vh-8rem)] overflow-hidden bg-[#f4e8f3] px-3 py-6 text-slate-950 dark:bg-[#0b0f14] sm:px-6 sm:py-10">
      <div aria-hidden="true" className="pointer-events-none absolute -left-16 top-[32%] h-24 w-56 -rotate-12 rounded-full bg-white/50" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 top-[62%] h-20 w-60 rotate-12 rounded-full bg-[#d9b8d8]/50" />
      <div className="relative mx-auto max-w-5xl">
        <section className="flex min-h-[min(700px,calc(100vh-11rem))] flex-col overflow-hidden rounded-[28px] border-2 border-[#e5c6e0] bg-white shadow-sm dark:border-white/10 dark:bg-[#111827]">
          <div className="flex items-center justify-between gap-4 px-5 pt-5 sm:px-10 sm:pt-8">
            <Link href={backHref} prefetch={false} className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-slate-800 hover:underline dark:text-slate-100">
              <ArrowLeft className="h-4 w-4" /> View all lessons
            </Link>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-300">Lesson {lessonIndex + 1} of {lessons.length}</span>
          </div>

          <div className="grid flex-1 content-start gap-8 px-5 pb-8 pt-7 sm:px-10 sm:pt-10 md:grid-cols-[0.95fr_1.05fr] md:gap-12">
            <div>
              <div aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#e4c5df] text-slate-900">
                <BookOpen className="h-8 w-8" strokeWidth={1.6} />
              </div>
              <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-300">{className(week.classLevel)} · {subjectName} · {week.term}</p>
              <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-slate-950 dark:text-white sm:text-4xl">{lesson.title}</h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{week.topic}</p>
              <section id="lesson-outcome" className="mt-7 scroll-mt-8">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Lesson outcome</h2>
                <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-200">{lesson.outcome ?? "A learner-focused outcome is being prepared for this subtopic."}</p>
              </section>
            </div>

            <nav aria-label="Lesson stages" className="space-y-3 md:pt-1">
              {stages.map(({ label, detail, href, icon: Icon, color }) => {
                const content = (
                  <>
                    <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/80 text-slate-900"><Icon className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold text-slate-950">{label}</span>
                      <span className="mt-0.5 block text-xs text-slate-600">{detail}</span>
                    </span>
                    {href ? <ArrowRight className="h-5 w-5 shrink-0 text-slate-800" /> : null}
                  </>
                );
                return href ? (
                  <a key={label} href={href} className={`flex min-h-[68px] items-center gap-3 rounded-xl border px-4 py-3 transition hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${color}`}>
                    {content}
                  </a>
                ) : (
                  <div key={label} aria-disabled="true" className={`flex min-h-[68px] items-center gap-3 rounded-xl border px-4 py-3 opacity-80 ${color}`}>
                    {content}
                  </div>
                );
              })}
            </nav>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e9d7e7] bg-[#fcf9fc] px-5 py-4 dark:border-white/10 dark:bg-white/[0.03] sm:px-10">
            <div className="flex gap-4 text-xs font-semibold">
              {previousLesson ? <Link href={`/learn/scheme/${encodeURIComponent(week.id)}/lesson/${lessonIndex}`} prefetch={false} className="inline-flex min-h-10 items-center gap-1 text-slate-700 hover:underline dark:text-slate-200"><ArrowLeft className="h-4 w-4" />Previous lesson</Link> : <span />}
              {nextLesson ? <Link href={`/learn/scheme/${encodeURIComponent(week.id)}/lesson/${lessonIndex + 2}`} prefetch={false} className="inline-flex min-h-10 items-center gap-1 text-slate-700 hover:underline dark:text-slate-200">Next lesson<ArrowRight className="h-4 w-4" /></Link> : null}
            </div>
            <a href="#lesson-focus" className="inline-flex min-h-11 items-center rounded-lg bg-slate-950 px-5 text-sm font-bold text-white hover:bg-slate-800">Let’s get ready <ArrowRight className="ml-2 h-4 w-4" /></a>
          </footer>
        </section>

        <section id="lesson-focus" className="mt-5 scroll-mt-8 rounded-2xl border border-[#e5c6e0] bg-white p-5 sm:p-7 dark:border-white/10 dark:bg-[#111827]">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-300">{subjectName} · {className(week.classLevel)}</p>
          <h2 className="mt-2 text-xl font-bold text-slate-950 dark:text-white">Today’s lesson focus</h2>
          <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-200">{lesson.title}</p>
          <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">Full lesson notes, videos and quiz questions are being prepared for this subtopic. The scheme focus and learning outcome above are available now.</p>
          <div className="mt-5 flex flex-wrap justify-between gap-3">
            <Link href={backHref} prefetch={false} className="text-sm font-semibold text-slate-700 underline underline-offset-4 dark:text-slate-200">Back to all lessons</Link>
            {nextLesson ? <Link href={`/learn/scheme/${encodeURIComponent(week.id)}/lesson/${lessonIndex + 2}`} prefetch={false} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700 underline underline-offset-4 dark:text-slate-200">Continue to next lesson<ArrowRight className="h-4 w-4" /></Link> : null}
          </div>
        </section>
      </div>
    </main>
  );
}
