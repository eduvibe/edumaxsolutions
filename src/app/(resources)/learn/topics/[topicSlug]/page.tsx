import { Button } from "@/components/ui/button";
import { getPlatformRole, hasTutorAccess } from "@/lib/platform/session";
import { getTopicResources, listCurriculumLessonsByTopicSlug, listVideosByTopicSlug } from "@/lib/platform/store";
import { ArrowRight, Bookmark, Download, FileText, Film, HelpCircle, Monitor, Plus, Share2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

type PageProps = {
  params: Promise<{ topicSlug: string }>;
};

export default async function TopicPage({ params }: PageProps) {
  const p = await params;
  const role = await getPlatformRole();
  const resources = await getTopicResources(p.topicSlug);
  if (!resources) notFound();

  const { subject, topic, notes, questions, templates } = resources;
  const lessons = await listCurriculumLessonsByTopicSlug(topic.slug);
  const allVideos = hasTutorAccess(role) ? await listVideosByTopicSlug(topic.slug) : [];
  const section =
    topic.schoolSection === "primary" || topic.schoolSection === "jss" || topic.schoolSection === "sss"
      ? topic.schoolSection
      : "primary";

  if (role === "student") {
    return (
      <main className="relative min-h-[calc(100vh-8rem)] overflow-hidden bg-[#f4e8f3] px-3 py-7 dark:bg-[#0b0f14] sm:px-6 sm:py-10">
        <div aria-hidden="true" className="pointer-events-none absolute -left-16 top-1/3 h-24 w-56 -rotate-12 rounded-full bg-white/50" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 top-2/3 h-20 w-60 rotate-12 rounded-full bg-[#d9b8d8]/50" />
        <div className="relative mx-auto max-w-4xl">
          <section className="overflow-hidden rounded-[28px] border-2 border-[#e5c6e0] bg-white shadow-sm dark:border-white/10 dark:bg-[#111827]">
            <div className="p-5 sm:p-9">
              <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <Link href={`/learn/subjects/${subject.slug}?section=${encodeURIComponent(section)}`} prefetch={false} className="inline-flex min-h-10 items-center gap-2 font-semibold hover:underline">
                  <ArrowRight className="h-4 w-4 rotate-180" /> All {subject.name} topics
                </Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page" className="truncate font-medium">{topic.name}</span>
              </nav>

              <header className="mt-7 grid gap-7 md:grid-cols-[minmax(0,1fr)_minmax(250px,0.75fr)] md:items-start">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#d9c8ff] text-slate-900">
                      <Monitor className="h-7 w-7" strokeWidth={1.7} />
                    </span>
                    <div className="text-sm font-medium text-slate-600 dark:text-slate-300">
                      {topic.yearGroup ? `${topic.yearGroup} · ` : ""}{subject.name}
                    </div>
                  </div>
                  <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-slate-950 dark:text-white sm:text-4xl">{topic.name}</h1>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">A guided sequence of lessons for this topic.</p>
                </div>
                <section aria-labelledby="topic-outcome-heading" className="rounded-2xl border border-indigo-100 bg-indigo-50/80 p-5 dark:border-indigo-300/15 dark:bg-indigo-300/5">
                  <h2 id="topic-outcome-heading" className="text-sm font-bold text-slate-900 dark:text-white">What you will learn</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-200">
                    {topic.learningOutcome ?? topic.description ?? "Work through the lesson goals below to build your understanding step by step."}
                  </p>
                </section>
              </header>

              <div className="mt-9 border-t border-slate-200 pt-6 dark:border-white/10">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-indigo-700 dark:text-indigo-300">Your learning path</p>
                    <h2 className="mt-1 text-xl font-extrabold text-slate-950 dark:text-white">Choose a lesson</h2>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-white/10 dark:text-slate-200">{lessons.length} {lessons.length === 1 ? "lesson" : "lessons"}</span>
                </div>

                {lessons.length === 0 ? (
                  <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm leading-6 text-slate-600 dark:border-white/15 dark:bg-white/5 dark:text-slate-300">
                    Lesson outlines for this topic are being prepared. Please check back as the Nigerian curriculum content is added in batches.
                  </div>
                ) : (
                  <ol className="mt-5 space-y-2">
                    {lessons.map((lesson) => (
                      <li key={lesson.id}>
                        <Link
                          href={`/learn/topics/${topic.slug}/lessons/${lesson.lessonNumber}`}
                          prefetch={false}
                          className="group flex min-h-[76px] items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 transition hover:border-indigo-300 hover:bg-indigo-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:border-white/10 dark:bg-white/[0.03] dark:hover:bg-white/[0.08]"
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-sm font-extrabold text-slate-900 dark:bg-white/10 dark:text-white">{String(lesson.lessonNumber).padStart(2, "0")}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block font-bold leading-5 text-slate-950 dark:text-white">{lesson.title}</span>
                            {lesson.objective ? <span className="mt-1 line-clamp-2 block text-sm leading-5 text-slate-600 dark:text-slate-300">{lesson.objective}</span> : <span className="mt-1 block text-xs text-slate-500">Learning objective to be added</span>}
                          </span>
                          <ArrowRight className="h-5 w-5 shrink-0 text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-indigo-700 dark:text-slate-300" />
                        </Link>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
            <footer className="border-t border-[#e9d7e7] bg-[#fcf9fc] px-5 py-4 text-xs leading-5 text-slate-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300 sm:px-9">
              EduMax Learn · Nigerian curriculum · Lesson notes and activities are added progressively.
            </footer>
          </section>
        </div>
      </main>
    );
  }

  return (
    <div className="bg-[#f3edf6] dark:bg-[#0b0f14]">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-wrap items-center gap-2 text-sm text-black/70 dark:text-white/70">
          <Link href="/learn" prefetch={false} className="hover:underline underline-offset-4">
            Home
          </Link>
          <span>›</span>
          <Link href={`/learn/subjects/${subject.slug}`} prefetch={false} className="hover:underline underline-offset-4">
            {subject.name}
          </Link>
          <span>›</span>
          <span className="font-semibold text-black dark:text-white">{topic.name}</span>
        </div>

        <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="space-y-2">
            {topic.yearGroup ? (
              <div className="text-sm font-semibold text-black/70 dark:text-white/70">{topic.yearGroup}</div>
            ) : null}
            <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white">{topic.name}</h1>
            {topic.description ? (
              <div className="max-w-2xl text-sm text-black/70 dark:text-white/70">{topic.description}</div>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            {hasTutorAccess(role) ? (
              <Button asChild className="rounded-md bg-black text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-white/90">
                <Link href={`/api/topics/${topic.slug}/download`} prefetch={false}>
                  <Download className="mr-2 h-4 w-4" />
                  Download unit (.zip)
                </Link>
              </Button>
            ) : null}
            <Button
              variant="secondary"
              className="rounded-md border-2 border-black bg-white text-black hover:bg-black/5 dark:border-white dark:bg-black dark:text-white dark:hover:bg-white/10"
              type="button"
            >
              <Share2 className="mr-2 h-4 w-4" />
              Share
            </Button>
            <Button
              variant="secondary"
              className="rounded-md border-2 border-black bg-white text-black hover:bg-black/5 dark:border-white dark:bg-black dark:text-white dark:hover:bg-white/10"
              type="button"
            >
              <Bookmark className="mr-2 h-4 w-4" />
              Save
            </Button>
            <div className="flex items-stretch gap-2">
              <Button
                asChild
                variant="secondary"
                className="rounded-md border-2 border-black bg-white text-black hover:bg-black/5 dark:border-white dark:bg-black dark:text-white dark:hover:bg-white/10"
              >
                <Link href={`/learn/quiz/${topic.slug}`} prefetch={false}>Take test</Link>
              </Button>
              <Button
                asChild
                variant="secondary"
                className="rounded-md border-2 border-black bg-white px-3 text-black hover:bg-black/5 dark:border-white dark:bg-black dark:text-white dark:hover:bg-white/10"
              >
                <Link
                  href={`/learn/teacher/create-question?subjectSlug=${encodeURIComponent(subject.slug)}&topicSlug=${encodeURIComponent(topic.slug)}`}
                  aria-label="Add quiz"
                  prefetch={false}
                >
                  <Plus className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-transparent">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <div className="text-2xl font-extrabold tracking-tight">Lessons ({lessons.length})</div>

          <div className="mt-6 space-y-4">
            {lessons.length === 0 ? (
              <div className="rounded-2xl border border-black/10 bg-transparent p-6 text-sm text-black/70 dark:border-white/10 dark:text-white/70">
                No lessons yet.
              </div>
            ) : (
              lessons.map((lesson) => {
                const lessonNotes = notes.filter((n) => (n.lessonNumber ?? null) === lesson.lessonNumber);
                const lessonQuestions = questions.filter((q) => (q.lessonNumber ?? null) === lesson.lessonNumber);
                const lessonSlides = templates.filter(
                  (t) => (t.resourceType ?? "slides") === "slides" && (t.lessonNumber ?? null) === lesson.lessonNumber
                );
                const lessonWorksheets = templates.filter(
                  (t) => (t.resourceType ?? "slides") === "worksheet" && (t.lessonNumber ?? null) === lesson.lessonNumber
                );
                const videos = allVideos.filter((v) => v.lessonNumber === lesson.lessonNumber).length;

                return (
                  <div
                    key={lesson.id}
                    className="overflow-hidden rounded-2xl border-2 border-black/70 bg-white/10 backdrop-blur-md dark:border-white/20 dark:bg-white/5"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-[72px_1fr]">
                      <div className="flex items-stretch">
                        <div className="flex w-full items-center justify-center bg-[#d9b8d8] text-2xl font-extrabold text-black">
                          {lesson.lessonNumber}
                        </div>
                      </div>

                      <div className="p-5 md:p-6">
                        <Link
                          href={`/learn/topics/${topic.slug}/lessons/${lesson.lessonNumber}`}
                          prefetch={false}
                          className="text-lg font-extrabold tracking-tight text-black hover:underline underline-offset-4 dark:text-white"
                        >
                          {lesson.title}
                        </Link>
                        {lesson.objective ? (
                          <div className="mt-1 text-sm text-black/70 dark:text-white/70">{lesson.objective}</div>
                        ) : null}

                        <div className="mt-4 flex flex-wrap items-center gap-6 text-sm text-black/80 dark:text-white/80">
                          <div className="flex items-center gap-2">
                            <Monitor className="h-4 w-4" />
                            <span>{lessonSlides.length} Slide deck</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4" />
                            <span>{lessonWorksheets.length} Worksheet</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <HelpCircle className="h-4 w-4" />
                            <span>{lessonQuestions.length} Quizzes</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Film className="h-4 w-4" />
                            <span>{videos} Video</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4" />
                            <span>{lessonNotes.length} Notes</span>
                          </div>
                        </div>

                        <div className="mt-5 flex flex-wrap gap-2">
                          <Button
                            asChild
                            variant="secondary"
                            className="rounded-md border-2 border-black bg-transparent text-black hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10"
                          >
                            <Link href={`/learn/topics/${topic.slug}/lessons/${lesson.lessonNumber}`} prefetch={false}>Open lesson</Link>
                          </Button>
                          <Button
                            asChild
                            variant="secondary"
                            className="rounded-md border-2 border-black bg-transparent text-black hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10"
                          >
                            <Link href={`/api/topics/${topic.slug}/lessons/${lesson.lessonNumber}/download`} prefetch={false}>
                              <Download className="mr-2 h-4 w-4" />
                              Download lesson
                            </Link>
                          </Button>
                          <Button asChild className="rounded-md bg-black text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-white/90">
                            <Link href={`/learn/quiz/${topic.slug}?lesson=${lesson.lessonNumber}`} prefetch={false}>Take test</Link>
                          </Button>
                          <Button
                            asChild
                            variant="secondary"
                            className="rounded-md border-2 border-black bg-transparent text-black hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10"
                          >
                            <Link
                              href={`/learn/teacher/create-question?subjectSlug=${encodeURIComponent(subject.slug)}&topicSlug=${encodeURIComponent(
                                topic.slug
                              )}&lessonNumber=${encodeURIComponent(String(lesson.lessonNumber))}`}
                              prefetch={false}
                            >
                              <Plus className="mr-2 h-4 w-4" />
                              Add quiz
                            </Link>
                          </Button>
                          <Button
                            asChild
                            variant="secondary"
                            className="rounded-md border-2 border-black bg-transparent text-black hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10"
                          >
                            <Link
                              href={`/learn/teacher/create-essay?subjectSlug=${encodeURIComponent(subject.slug)}&topicSlug=${encodeURIComponent(
                                topic.slug
                              )}&lessonNumber=${encodeURIComponent(String(lesson.lessonNumber))}`}
                              prefetch={false}
                            >
                              <Plus className="mr-2 h-4 w-4" />
                              Add essay
                            </Link>
                          </Button>
                          <Button
                            asChild
                            variant="secondary"
                            className="rounded-md border-2 border-black bg-transparent text-black hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10"
                          >
                            <Link
                              href={`/learn/teacher/notes/create?subjectSlug=${encodeURIComponent(subject.slug)}&topicSlug=${encodeURIComponent(
                                topic.slug
                              )}&lessonNumber=${encodeURIComponent(String(lesson.lessonNumber))}`}
                              prefetch={false}
                            >
                              <Plus className="mr-2 h-4 w-4" />
                              Add note
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {hasTutorAccess(role) ? (
            <div className="mt-10 rounded-2xl border border-black/10 bg-transparent p-5 text-sm text-black/70 dark:border-white/10 dark:text-white/70">
              Teachers can upload slides/worksheets and add questions to specific lessons.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
