import { Button } from "@/components/ui/button";
import { RichTextRenderer } from "@/components/platform/RichTextRenderer";
import { getPlatformRole, hasTutorAccess } from "@/lib/platform/session";
import type { RichTextContent } from "@/lib/platform/types";
import { StudentActionLink } from "@/components/platform/StudentActionLink";
import {
  getTopicResources,
  getTeacherById,
  getCurriculumLessonByTopicAndNumber,
  getOfficialTopicNoteContent,
  listQuestionsByTopicAndLesson,
  listVideosByTopicAndLesson,
} from "@/lib/platform/store";
import { safeHttpsUrl } from "@/lib/platform/safeHttpsUrl";
import { ArrowRight, ChevronLeft, Download, FileText, HelpCircle, PlayCircle, Plus, Video } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

type PageProps = {
  params: Promise<{ topicSlug: string; lessonNumber: string }>;
};

export const revalidate = 3600;

export default async function LessonPage({ params }: PageProps) {
  const p = await params;
  const role = await getPlatformRole();
  const legacyRoleCheck: string = String(role);
  const lessonNumber = Number.parseInt(p.lessonNumber, 10);
  if (!Number.isFinite(lessonNumber) || lessonNumber <= 0) notFound();

  const resources = await getTopicResources(p.topicSlug);
  if (!resources) notFound();

  const { subject, topic } = resources;
  const lesson = await getCurriculumLessonByTopicAndNumber(topic.slug, lessonNumber);
  if (!lesson) notFound();

  const [questions, videos] = await Promise.all([
    listQuestionsByTopicAndLesson(topic.slug, lessonNumber),
    listVideosByTopicAndLesson(topic.slug, lessonNumber),
  ]);

  let officialNoteHtml = "";
  try {
    officialNoteHtml = (await getOfficialTopicNoteContent(topic.slug, lessonNumber)) ?? "";
  } catch {
    // Notes are optional content; keep the lesson page available if this table is unavailable.
  }

  if (role === "student") {
    const flowCards = [
      { label: "Learning goals", stage: "Prepare", detail: "Review what you should be able to do", href: "#learning-objectives", icon: <HelpCircle className="h-5 w-5" />, color: "border-teal-200 bg-teal-50" },
      { label: "Lesson notes", stage: "Explore", detail: officialNoteHtml.trim() ? "Read the lesson explanation" : "Lesson note being prepared", href: "#lesson-notes", icon: <FileText className="h-5 w-5" />, color: "border-lime-200 bg-lime-50" },
      { label: "Lesson video", stage: "Learn", detail: videos.length ? `${videos.length} reviewed ${videos.length === 1 ? "video" : "videos"}` : "Video link pending review", href: "#lesson-videos", icon: <Video className="h-5 w-5" />, color: "border-fuchsia-200 bg-fuchsia-50" },
      { label: "Check your learning", stage: "Practise", detail: questions.length ? `${questions.length} ${questions.length === 1 ? "question" : "questions"}` : "Questions being prepared", href: `/learn/quiz/${topic.slug}?lesson=${lessonNumber}`, icon: <HelpCircle className="h-5 w-5" />, color: "border-amber-200 bg-amber-50" },
    ];

    return (
      <main className="relative min-h-[calc(100vh-8rem)] overflow-hidden bg-[#f4e8f3] px-3 py-7 dark:bg-[#0b0f14] sm:px-6 sm:py-10">
        <div aria-hidden="true" className="pointer-events-none absolute -left-16 top-1/3 h-24 w-56 -rotate-12 rounded-full bg-white/50" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 top-2/3 h-20 w-60 rotate-12 rounded-full bg-[#d9b8d8]/50" />
        <div className="relative mx-auto max-w-5xl">
          <section className="overflow-hidden rounded-[28px] border-2 border-[#e5c6e0] bg-white shadow-sm dark:border-white/10 dark:bg-[#111827]">
            <div className="p-5 sm:p-9">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link href={`/learn/topics/${topic.slug}`} prefetch={false} className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-slate-800 hover:underline dark:text-slate-100">
                  <ChevronLeft className="h-4 w-4" /> View all lessons
                </Link>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-white/10 dark:text-slate-200">
                  Lesson {lessonNumber} of {topic.lessonCount ?? "—"}
                </span>
              </div>

              <div className="mt-7 grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(300px,0.95fr)] md:items-start lg:gap-12">
                <div>
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#d9c8ff] text-slate-900"><FileText className="h-8 w-8" strokeWidth={1.6} /></div>
                  <p className="mt-4 text-sm font-medium text-slate-600 dark:text-slate-300">{topic.yearGroup ? `${topic.yearGroup} · ` : ""}{subject.name}</p>
                  <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight text-slate-950 dark:text-white sm:text-4xl">{lesson.title}</h1>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{topic.name}</p>

                  <section className="mt-7 rounded-2xl border border-indigo-100 bg-indigo-50/80 p-5 dark:border-indigo-300/15 dark:bg-indigo-300/5">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">Topic learning outcome</h2>
                    <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-200">{topic.learningOutcome ?? topic.description ?? "The topic outcome is being prepared; use the lesson objective below to guide your study."}</p>
                  </section>

                  <section id="learning-objectives" className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">By the end of this lesson</h2>
                    <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-200">{lesson.objective ?? "The lesson objective is being prepared."}</p>
                  </section>
                </div>

                <nav aria-label="Lesson steps" className="space-y-3">
                  {flowCards.map((card, index) => (
                    <Link key={card.label} href={card.href} prefetch={false} className={`group flex min-h-[76px] items-center gap-4 rounded-2xl border px-4 py-3 transition hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${card.color}`}>
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/80 text-slate-900">{card.icon}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">{String(index + 1).padStart(2, "0")} · {card.stage}</span>
                        <span className="mt-0.5 block font-bold text-slate-950">{card.label}</span>
                        <span className="mt-0.5 block text-xs text-slate-600">{card.detail}</span>
                      </span>
                      <ArrowRight className="h-5 w-5 shrink-0 text-slate-800 transition-transform group-hover:translate-x-1" />
                    </Link>
                  ))}
                </nav>
              </div>
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e9d7e7] bg-[#fcf9fc] px-5 py-4 dark:border-white/10 dark:bg-white/[0.03] sm:px-9">
              <p className="text-xs text-slate-600 dark:text-slate-300">EduMax Learn · Nigerian curriculum · Content is being developed in batches.</p>
              <Link href={officialNoteHtml.trim() ? "#lesson-notes" : "#learning-objectives"} className="inline-flex min-h-11 items-center rounded-lg bg-slate-950 px-5 text-sm font-bold text-white hover:bg-slate-800">
                Start this lesson <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </footer>
          </section>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <section id="lesson-notes" className="scroll-mt-24 rounded-2xl border border-[#e5c6e0] bg-white p-5 sm:p-7 dark:border-white/10 dark:bg-[#111827]">
              <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-900"><FileText className="h-5 w-5" /></span><div><h2 className="font-bold text-slate-950 dark:text-white">Lesson notes</h2><p className="text-xs text-slate-600 dark:text-slate-300">Read and make your own notes</p></div></div>
              {officialNoteHtml.trim() ? <div className="mt-5"><RichTextRenderer doc={{ type: "html", html: officialNoteHtml } as unknown as RichTextContent} className="prose prose-sm max-w-none dark:prose-invert" /></div> : <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600 dark:bg-white/5 dark:text-slate-300">A reviewed lesson note is being prepared. Start with the learning objective above; no unreviewed material is shown as official content.</p>}
            </section>
            <section id="lesson-videos" className="scroll-mt-24 rounded-2xl border border-[#e5c6e0] bg-white p-5 sm:p-7 dark:border-white/10 dark:bg-[#111827]">
              <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-fuchsia-50 text-fuchsia-900"><Video className="h-5 w-5" /></span><div><h2 className="font-bold text-slate-950 dark:text-white">Lesson video</h2><p className="text-xs text-slate-600 dark:text-slate-300">Teacher-reviewed learning support</p></div></div>
              {videos.length ? <div className="mt-5 space-y-3">{videos.map((video) => { const videoUrl = safeHttpsUrl(video.videoUrl); if (!videoUrl) return null; return <a key={video.id} href={videoUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5"><span><span className="block font-semibold text-slate-900 dark:text-white">{video.title}</span><span className="mt-1 block text-xs text-slate-500">{getTeacherById(video.authorId)?.name ?? "EduMax educator"}</span></span><PlayCircle className="h-5 w-5 shrink-0" /></a>; })}</div> : <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600 dark:bg-white/5 dark:text-slate-300">A verified video link has not been selected for this lesson yet.</p>}
            </section>
          </div>
          <div className="mt-5 flex justify-between"><Link href={`/learn/topics/${topic.slug}`} prefetch={false} className="text-sm font-semibold text-slate-700 underline underline-offset-4 dark:text-slate-200">Back to all lessons</Link><Link href={`/learn/quiz/${topic.slug}?lesson=${lessonNumber}`} prefetch={false} className="text-sm font-semibold text-slate-700 underline underline-offset-4 dark:text-slate-200">Open lesson quiz ({questions.length})</Link></div>
        </div>
      </main>
    );
  }

  return (
    <div className="bg-[#e7eefc] dark:bg-[#0b0f14]">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <Link href="/learn" prefetch={false} className="hover:underline">Learn</Link><span aria-hidden="true">›</span>
          <Link href={`/learn/subjects?section=${encodeURIComponent(topic.schoolSection ?? "primary")}`} prefetch={false} className="hover:underline">Browse subjects</Link><span aria-hidden="true">›</span>
          <Link href={`/learn/subjects/${subject.slug}?section=${encodeURIComponent(topic.schoolSection ?? "primary")}`} prefetch={false} className="hover:underline">{subject.name}</Link><span aria-hidden="true">›</span>
          <Link href={`/learn/topics/${topic.slug}`} prefetch={false} className="hover:underline">{topic.name}</Link><span aria-hidden="true">›</span>
          <span aria-current="page" className="font-semibold text-slate-950 dark:text-white">Lesson {lessonNumber}</span>
        </nav>

        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_380px] lg:items-start">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-3">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#b7c6ff] text-black">
                <FileText className="h-7 w-7" />
              </div>
              <div className="text-sm text-black/70 dark:text-white/70">
                {topic.yearGroup ? `${topic.yearGroup} • ${subject.name}` : subject.name}
              </div>
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white">{lesson.title}</h1>

            <div className="rounded-2xl border border-black/10 bg-white/10 p-6 backdrop-blur-md dark:border-white/10 dark:bg-white/5">
              <div className="text-sm font-semibold text-black/80 dark:text-white/80">Lesson outcome</div>
              <div className="mt-2 text-sm text-black/70 dark:text-white/70">
                {lesson.objective ?? "This lesson will help you understand the key ideas step by step."}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {legacyRoleCheck === "student" ? (
                <Button asChild className="rounded-md bg-black text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-white/90">
                  <Link href="/learn/teacher/login" prefetch={false}>
                    <Download className="mr-2 h-4 w-4" />
                    Teacher downloads — sign in
                  </Link>
                </Button>
              ) : (
                <>
                  <Button asChild className="rounded-md bg-black text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-white/90">
                    <Link href={`/api/topics/${topic.slug}/lessons/${lessonNumber}/download`} prefetch={false}>
                      <Download className="mr-2 h-4 w-4" />
                      Download lesson (.zip)
                    </Link>
                  </Button>
                  <Button asChild variant="secondary" className="rounded-md border-2 border-black bg-transparent text-black hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10">
                    <Link href={`/api/topics/${topic.slug}/download`} prefetch={false}>
                      <Download className="mr-2 h-4 w-4" />
                      Download unit (.zip)
                    </Link>
                  </Button>
                </>
              )}
            </div>

            <div className="space-y-4 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div id="notes" className="text-xl font-extrabold tracking-tight text-black dark:text-white">Notes</div>
                {officialNoteHtml.trim().length > 0 ? (
                  <Button asChild variant="secondary" className="rounded-md border-2 border-black bg-transparent text-black hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10">
                    <Link href={`/api/topics/${topic.slug}/lessons/${lessonNumber}/note`} prefetch={false}>
                      <Download className="mr-2 h-4 w-4" /> Download note
                    </Link>
                  </Button>
                ) : null}
              </div>
              {officialNoteHtml.trim().length === 0 ? (
                <div className="rounded-2xl border border-black/10 bg-white/10 p-6 text-sm text-black/70 backdrop-blur-md dark:border-white/10 dark:bg-white/5 dark:text-white/70">
                  No official note for this lesson yet.
                </div>
              ) : (
                <div className="rounded-2xl border border-black/10 bg-white/10 p-6 backdrop-blur-md dark:border-white/10 dark:bg-white/5">
                  <RichTextRenderer
                    doc={{ type: "html", html: officialNoteHtml } as unknown as RichTextContent}
                    className="prose prose-sm max-w-none dark:prose-invert"
                  />
                </div>
              )}
            </div>

            <div className="space-y-4 pt-6">
              <div id="videos" className="text-xl font-extrabold tracking-tight text-black dark:text-white">Videos</div>
              {videos.length === 0 ? (
                <div className="rounded-2xl border border-black/10 bg-white/10 p-6 text-sm text-black/70 backdrop-blur-md dark:border-white/10 dark:bg-white/5 dark:text-white/70">
                  No videos for this lesson yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {videos.map((v) => {
                    const author = getTeacherById(v.authorId);
                    const videoUrl = safeHttpsUrl(v.videoUrl);
                    if (!videoUrl) return null;
                    return (
                      <a
                        key={v.id}
                        href={videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block rounded-2xl border border-black/10 bg-white/10 p-5 backdrop-blur-md transition-colors hover:bg-white/20 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
                      >
                        <div className="flex items-start justify-between gap-6">
                          <div className="min-w-0">
                            <div className="truncate text-base font-extrabold tracking-tight text-black dark:text-white">{v.title}</div>
                            <div className="mt-1 text-sm text-black/70 dark:text-white/70">{author?.name ?? "Tutor"}</div>
                          </div>
                          <div className="inline-flex items-center gap-2 text-sm font-semibold text-black/80 dark:text-white/80">
                            <PlayCircle className="h-5 w-5" />
                            <span>Watch</span>
                          </div>
                        </div>
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            {hasTutorAccess(role) ? (
              <div className="pt-8">
                <div className="rounded-2xl border border-black/10 bg-white/10 p-6 backdrop-blur-md dark:border-white/10 dark:bg-white/5">
                  <div className="text-sm font-semibold text-black/80 dark:text-white/80">Tutor tools</div>
                  <div className="mt-2 text-sm text-black/70 dark:text-white/70">
                    Improve the official note, add quizzes and upload resources for this sub-topic.
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button asChild className="rounded-md bg-black text-white hover:bg-black/90 dark:bg-white dark:text-black dark:hover:bg-white/90">
                      <Link href={`/learn/teacher/topic-notes/${topic.slug}/lessons/${lessonNumber}`} prefetch={false}>Suggest note edit</Link>
                    </Button>
                    <Button
                      asChild
                      variant="secondary"
                      className="rounded-md border-2 border-black bg-transparent text-black hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10"
                    >
                      <Link
                        href={`/learn/teacher/create-question?subjectSlug=${encodeURIComponent(subject.slug)}&topicSlug=${encodeURIComponent(
                          topic.slug
                        )}&lessonNumber=${encodeURIComponent(String(lessonNumber))}`}
                        prefetch={false}
                      >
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
                        )}&lessonNumber=${encodeURIComponent(String(lessonNumber))}`}
                        prefetch={false}
                      >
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
                        )}&lessonNumber=${encodeURIComponent(String(lessonNumber))}`}
                        prefetch={false}
                      >
                        Add note
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="secondary"
                      className="rounded-md border-2 border-black bg-transparent text-black hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10"
                    >
                      <Link href="/learn/teacher/upload-template?type=slides" prefetch={false}>Upload slides</Link>
                    </Button>
                    <Button
                      asChild
                      variant="secondary"
                      className="rounded-md border-2 border-black bg-transparent text-black hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10"
                    >
                      <Link href="/learn/teacher/upload-template?type=worksheet" prefetch={false}>Upload worksheet</Link>
                    </Button>
                    <Button
                      asChild
                      variant="secondary"
                      className="rounded-md border-2 border-black bg-transparent text-black hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10"
                    >
                      <Link href="/learn/templates" prefetch={false}>Browse templates</Link>
                    </Button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <aside className="space-y-4">
            <div className="rounded-3xl border border-black/10 bg-white/10 p-6 backdrop-blur-md dark:border-white/10 dark:bg-white/5">
              <div className="text-sm font-semibold text-black/80 dark:text-white/80">Choose a resource</div>
              <div className="mt-3 space-y-3">
                <a
                  href="#notes"
                  className="flex items-center justify-between gap-4 rounded-2xl border border-black/10 bg-white/10 px-4 py-4 text-black backdrop-blur-md transition-colors hover:bg-white/20 dark:border-white/10 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5" />
                    <div>
                      <div className="text-sm font-extrabold">Mission</div>
                      <div className="text-xs text-black/60 dark:text-white/60">{officialNoteHtml.trim().length ? "1 note" : "0 notes"}</div>
                    </div>
                  </div>
                  <ChevronLeft className="h-5 w-5 rotate-180" />
                </a>

                {legacyRoleCheck === "student" ? (
                  <StudentActionLink
                    href={`/learn/quiz/${topic.slug}?lesson=${lessonNumber}`}
                    mode="navigate"
                    className="flex items-center justify-between gap-4 rounded-2xl border border-black/10 bg-white/10 px-4 py-4 text-black backdrop-blur-md transition-colors hover:bg-white/20 dark:border-white/10 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
                  >
                    <div className="flex items-center gap-3">
                      <HelpCircle className="h-5 w-5" />
                      <div>
                        <div className="text-sm font-extrabold">Quiz</div>
                        <div className="text-xs text-black/60 dark:text-white/60">{questions.length} questions</div>
                      </div>
                    </div>
                    <ChevronLeft className="h-5 w-5 rotate-180" />
                  </StudentActionLink>
                ) : (
                  <div className="flex items-stretch gap-2">
                    <Link
                      href={`/learn/quiz/${topic.slug}?lesson=${lessonNumber}`}
                      className="flex flex-1 items-center justify-between gap-4 rounded-2xl border border-black/10 bg-white/10 px-4 py-4 text-black backdrop-blur-md transition-colors hover:bg-white/20 dark:border-white/10 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
                      prefetch={false}
                    >
                      <div className="flex items-center gap-3">
                        <HelpCircle className="h-5 w-5" />
                        <div>
                          <div className="text-sm font-extrabold">Quiz</div>
                          <div className="text-xs text-black/60 dark:text-white/60">{questions.length} questions</div>
                        </div>
                      </div>
                      <ChevronLeft className="h-5 w-5 rotate-180" />
                    </Link>
                    <Link
                      href={`/learn/teacher/create-question?subjectSlug=${encodeURIComponent(subject.slug)}&topicSlug=${encodeURIComponent(
                        topic.slug
                      )}&lessonNumber=${encodeURIComponent(String(lessonNumber))}`}
                      className="flex w-14 items-center justify-center rounded-2xl border border-black/10 bg-white/10 text-black backdrop-blur-md transition-colors hover:bg-white/20 dark:border-white/10 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
                      aria-label="Add quiz"
                      prefetch={false}
                    >
                      <Plus className="h-5 w-5" />
                    </Link>
                  </div>
                )}

                <a
                  href="#videos"
                  className="flex items-center justify-between gap-4 rounded-2xl border border-black/10 bg-white/10 px-4 py-4 text-black backdrop-blur-md transition-colors hover:bg-white/20 dark:border-white/10 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
                >
                  <div className="flex items-center gap-3">
                    <Video className="h-5 w-5" />
                    <div>
                      <div className="text-sm font-extrabold">Lesson video</div>
                      <div className="text-xs text-black/60 dark:text-white/60">{videos.length} videos</div>
                    </div>
                  </div>
                  <ChevronLeft className="h-5 w-5 rotate-180" />
                </a>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
