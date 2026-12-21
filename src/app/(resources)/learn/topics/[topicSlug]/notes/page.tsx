import { LearnNoteContent } from "@/components/platform/LearnNoteContent";
import { getLearnNotes, noteText } from "@/lib/platform/learnNotes";
import { getCurriculumTopicBySlug, listCurriculumLessonsByTopicSlug } from "@/lib/platform/store";
import Link from "next/link";
import { notFound } from "next/navigation";

export const revalidate = 120;
export default async function UnitNotes({ params }: { params: Promise<{ topicSlug: string }> }) {
  const { topicSlug } = await params;
  const topic = await getCurriculumTopicBySlug(topicSlug);
  if (!topic) notFound();
  const [notes, lessons] = await Promise.all([getLearnNotes(topicSlug), listCurriculumLessonsByTopicSlug(topicSlug)]);
  return <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
    <Link href={`/learn/topics/${topicSlug}`} className="text-sm font-semibold">← Back to topic</Link>
    <h1 className="text-4xl font-extrabold">{topic.name} — unit notes</h1>
    {notes.length > 0 && <a href={`/api/learn/notes/${encodeURIComponent(topicSlug)}/pdf`}
      className="inline-block rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white">Download unit PDF</a>}
    {!notes.length && <p>Unit notes have not been published yet.</p>}
    {notes.map((note) => <section key={note.id} className="space-y-3 rounded-xl border border-black/10 p-5 dark:border-white/10">
      <h2 className="text-xl font-bold">{lessons.find((l) => l.lessonNumber === note.lessonNumber)?.title ?? note.title}</h2>
      {note.lessonNumber !== null && <Link className="text-sm underline" href={`/learn/topics/${topicSlug}/lessons/${note.lessonNumber}`}>Open subtopic</Link>}
      <LearnNoteContent html={note.content} text={noteText(note.content)} />
    </section>)}
  </div>;
}
