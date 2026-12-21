import { learnSubjectForId } from "@/lib/platform/learnCatalog";
import { getCurriculumTopicBySlug, listCurriculumLessonsByTopicSlug } from "@/lib/platform/store";
import { ArrowRight, BookOpen } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

type Props = { params: Promise<{ topicSlug: string }> };
export const revalidate = 120;

export async function generateMetadata({ params }: Props) {
  const { topicSlug } = await params;
  const topic = await getCurriculumTopicBySlug(topicSlug);
  return { title: topic ? `${topic.name} | ${topic.yearGroup ?? "Curriculum"} | EduMax Learn` : "Topic | EduMax Learn",
    description: topic ? `Explore ${topic.name} subtopics, lesson objectives, notes and practice for ${topic.yearGroup ?? "Nigerian schools"}.` : undefined };
}
export default async function TopicPage({ params }: Props) {
  const { topicSlug } = await params;
  const [topic, lessons] = await Promise.all([
    getCurriculumTopicBySlug(topicSlug), listCurriculumLessonsByTopicSlug(topicSlug),
  ]);
  if (!topic) notFound();
  const subject = await learnSubjectForId(topic.subjectId);
  if (!subject) notFound();
  return <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
    <Link href={`/learn/subjects/${subject.slug}?section=${topic.schoolSection ?? "primary"}`} className="text-sm font-semibold">← {subject.name}</Link>
    <div>
      <p className="text-sm font-semibold">{topic.yearGroup} · {subject.name}</p>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight">{topic.name}</h1>
      {topic.description && <p className="mt-3 max-w-2xl text-sm">{topic.description}</p>}
    </div>
    <div className="flex flex-wrap gap-3 text-sm font-semibold">
      <Link href={`/learn/topics/${topicSlug}/notes`} className="inline-flex items-center gap-2 rounded-lg border border-black/20 px-4 py-2 dark:border-white/20"><BookOpen className="h-4 w-4" /> Read unit notes</Link>
    </div>
    <section>
      <h2 className="text-xl font-bold">Subtopics ({lessons.length})</h2>
      <div className="mt-4 divide-y divide-black/10 overflow-hidden rounded-xl border border-black/10 dark:divide-white/10 dark:border-white/10">
        {lessons.map((lesson) => <Link key={lesson.id} prefetch={false}
          href={`/learn/topics/${topicSlug}/lessons/${lesson.lessonNumber}`}
          className="flex items-center gap-4 p-4 hover:bg-black/5 dark:hover:bg-white/10">
          <span className="rounded-md bg-black/5 px-3 py-2 text-sm dark:bg-white/10">{lesson.lessonNumber}</span>
          <span className="flex-1 font-semibold">{lesson.title}</span><ArrowRight className="h-4 w-4" />
        </Link>)}
        {!lessons.length && <p className="p-4 text-sm">No subtopics have been added yet.</p>}
      </div>
    </section>
  </div>;
}
