import { getLearnNotes } from "@/lib/platform/learnNotes";
import { makeLearnPdf } from "@/lib/platform/learnPdf";
import { getCurriculumTopicBySlug, listCurriculumLessonsByTopicSlug } from "@/lib/platform/store";

export const runtime = "nodejs";
export async function GET(request: Request, { params }: { params: Promise<{ topicSlug: string }> }) {
  const { topicSlug } = await params;
  const raw = new URL(request.url).searchParams.get("lesson");
  if (raw !== null && (!/^\d{1,6}$/.test(raw) || Number(raw) < 1)) return new Response("Invalid subtopic", { status: 400 });
  const number = raw === null ? undefined : Number(raw);
  const topic = await getCurriculumTopicBySlug(topicSlug);
  if (!topic) return new Response("Topic not found", { status: 404 });
  const [lessons, notes] = await Promise.all([listCurriculumLessonsByTopicSlug(topicSlug), getLearnNotes(topicSlug, number)]);
  if (number !== undefined && !lessons.some((l) => l.lessonNumber === number)) return new Response("Subtopic not found", { status: 404 });
  if (!notes.length) return new Response("No published notes", { status: 404 });
  const sections = number === undefined ? lessons.map((l) => ({
    title: l.title, objective: l.objective, notes: notes.filter((n) => n.lessonNumber === l.lessonNumber),
  })).filter((s) => s.notes.length) : [{
    title: lessons.find((l) => l.lessonNumber === number)!.title,
    objective: lessons.find((l) => l.lessonNumber === number)!.objective, notes,
  }];
  const unitNotes = number === undefined ? notes.filter((n) => n.lessonNumber === null) : [];
  if (unitNotes.length) sections.unshift({ title: "Unit notes", objective: null, notes: unitNotes });
  const pdf = makeLearnPdf(`EduMax Learn — ${topic.name}`, sections);
  return new Response(new Uint8Array(pdf), { headers: {
    "Content-Type": "application/pdf",
    "Content-Disposition": `attachment; filename="learn-notes${number ? `-${number}` : ""}.pdf"`,
  } });
}
