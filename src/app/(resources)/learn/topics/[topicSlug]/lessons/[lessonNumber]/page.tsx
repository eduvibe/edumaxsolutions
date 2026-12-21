import { LessonVideoPlayer } from "@/components/platform/LessonVideoPlayer";
import { LearnNoteContent } from "@/components/platform/LearnNoteContent";
import { getLearnNotes, noteText } from "@/lib/platform/learnNotes";
import { learnSubjectForId } from "@/lib/platform/learnCatalog";
import { getCurriculumTopicBySlug, listCurriculumLessonsByTopicSlug, listVideosByTopicAndLesson } from "@/lib/platform/store";
import { Download, FileText, HelpCircle } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ topicSlug: string; lessonNumber: string }> };
export const revalidate = 120;

export async function generateMetadata({ params }: Props) {
  const { topicSlug, lessonNumber } = await params;
  const topic = await getCurriculumTopicBySlug(topicSlug);
  const lesson = topic && (await listCurriculumLessonsByTopicSlug(topicSlug)).find((l) => String(l.lessonNumber) === lessonNumber);
  return { title: lesson ? `${lesson.title} | Lesson Notes and Practice | EduMax Learn` : "Lesson | EduMax Learn",
    description: lesson ? `Explore ${lesson.title} in ${topic?.name}. Read available notes, learning objectives and practice quizzes for Nigerian schools.` : undefined };
}

export default async function LessonPage({ params }: Props) {
  const { topicSlug, lessonNumber: rawNumber } = await params;
  if (!/^\d+$/.test(rawNumber)) notFound();
  const number = Number(rawNumber);
  const topic = await getCurriculumTopicBySlug(topicSlug);
  if (!topic || !Number.isSafeInteger(number) || number < 1) notFound();
  const [lessons, subject, notes, videos] = await Promise.all([
    listCurriculumLessonsByTopicSlug(topicSlug), learnSubjectForId(topic.subjectId), getLearnNotes(topicSlug, number),
    listVideosByTopicAndLesson(topicSlug, number),
  ]);
  const lesson = lessons.find((l) => l.lessonNumber === number);
  if (!lesson || !subject) notFound();
  const pdf = `/api/learn/notes/${encodeURIComponent(topicSlug)}/pdf`;
  return <div className="bg-[#e7eefc] dark:bg-[#0b0f14]">
    <div className="mx-auto max-w-6xl px-4 py-10">
      <nav className="flex flex-wrap gap-3 text-sm font-semibold">
        <Link href={`/learn/subjects/${subject.slug}?section=${topic.schoolSection ?? "primary"}`}>← {subject.name}</Link>
        <Link href={`/learn/topics/${topicSlug}`}>← {topic.name}</Link>
      </nav>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <main className="min-w-0 space-y-6">
          <div className="text-sm font-semibold">{topic.yearGroup} · {subject.name}</div>
          <h1 className="text-4xl font-extrabold tracking-tight">{lesson.title}</h1>
          <section className="rounded-2xl border border-black/10 p-5 dark:border-white/10">
            <h2 className="font-bold">Learning objective and outcome</h2>
            <p className="mt-2 text-sm">{lesson.objective?.trim() || "A learning objective has not been added for this subtopic yet."}</p>
          </section>
          <section id="notes" className="space-y-4">
            <h2 className="text-2xl font-bold">Lesson notes</h2>
            {notes.length > 0 && <div className="flex flex-wrap gap-3 text-sm font-semibold">
              <a className="inline-flex items-center gap-2 rounded-lg bg-black px-4 py-2 text-white" href={`${pdf}?lesson=${number}`}>
                <Download className="h-4 w-4" /> Download subtopic PDF
              </a>
              <Link className="rounded-lg border border-black/20 px-4 py-2 dark:border-white/20" href={`/learn/topics/${topicSlug}/notes`}>Read unit notes</Link>
            </div>}
            {notes.length ? notes.map((note) => <div key={note.id} className="rounded-2xl border border-black/10 bg-white/40 p-5 dark:border-white/10 dark:bg-white/5">
              <h3 className="mb-3 font-bold">{note.title}</h3>
              <LearnNoteContent html={note.content} text={noteText(note.content)} />
            </div>) : <p className="text-sm">Lesson notes have not been published for this subtopic yet.</p>}
          </section>
          <section id="videos" className="space-y-4">
            <h2 className="text-2xl font-bold">Lesson videos</h2>
            {videos.length ? videos.map((video) => <LessonVideoPlayer key={video.id} title={video.title} url={video.videoUrl} />)
              : <p className="text-sm">No lesson video has been added yet.</p>}
          </section>
          <details className="space-y-3 rounded-2xl border border-black/10 p-5 dark:border-white/10">
            <summary className="cursor-pointer font-bold">Teacher tools</summary>
            <div className="flex flex-wrap gap-4 text-sm underline">
              <Link href={`/learn/teacher/topic-notes/${topicSlug}/lessons/${number}`}>Suggest note edit</Link>
              <Link href={`/learn/teacher/create-question?subjectSlug=${subject.slug}&topicSlug=${topicSlug}&lessonNumber=${number}`}>Add quiz</Link>
              <Link href={`/learn/teacher/notes/create?subjectSlug=${subject.slug}&topicSlug=${topicSlug}&lessonNumber=${number}`}>Add note</Link>
              <Link href={`/learn/teacher/create-essay?subjectSlug=${subject.slug}&topicSlug=${topicSlug}&lessonNumber=${number}`}>Add essay</Link>
              <Link href="/learn/teacher/upload-template?type=slides">Upload slides</Link>
              <Link href="/learn/teacher/upload-template?type=worksheet">Upload worksheet</Link>
              <Link href="/learn/templates">Browse templates</Link>
              <Link href={`/learn/teacher/admin/lesson-videos?topic=${encodeURIComponent(topicSlug)}&lesson=${number}`}>Add video as admin</Link>
            </div>
          </details>
        </main>
        <aside className="space-y-3 rounded-2xl border border-black/10 p-5 dark:border-white/10">
          <h2 className="font-bold">Study this lesson</h2>
          <a className="flex items-center gap-3 rounded-lg border border-black/10 p-3 dark:border-white/10" href="#notes"><FileText className="h-5 w-5" /> Read notes</a>
          <Link className="flex items-center gap-3 rounded-lg border border-black/10 p-3 dark:border-white/10" href={`/learn/quiz/${topicSlug}?lesson=${number}`} prefetch={false}><HelpCircle className="h-5 w-5" /> Online quiz</Link>
          <a className="block rounded-lg border border-black/10 p-3 dark:border-white/10" href="#videos">Watch lesson videos</a>
          <Link className="block text-sm underline" href={`/learn/topics/${topicSlug}/notes`}>Unit notes</Link>
        </aside>
      </div>
    </div>
  </div>;
}
