import { requireAdmin } from "@/app/api/_lib/supabaseAuth";
import { readBoundedJsonObject } from "@/app/api/_lib/boundedRequestBody";
import { getCurriculumTopicBySlug, listCurriculumLessonsByTopicSlug } from "@/lib/platform/store";
import { learnSubjectForId } from "@/lib/platform/learnCatalog";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const schema = z.object({
  topicSlug: z.string().min(2).max(200).regex(/^[a-z0-9-]+$/),
  lessonNumbers: z.array(z.number().int().positive()).min(1).max(20),
  type: z.enum(["lesson_note", "worksheet", "quiz"]),
  title: z.string().trim().min(2).max(200),
  content: z.string().trim().min(20).max(12000),
  options: z.array(z.string().trim().min(1).max(500)).length(4).optional(),
  answer: z.enum(["A", "B", "C", "D"]).optional(),
  explanation: z.string().trim().min(1).max(2000).optional(),
  credit: z.string().trim().max(120).optional(),
});

function paragraphText(value: string) {
  return value.split("\n").map((line) => "<p>" + line.replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;") + "</p>").join("");
}

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if ("error" in auth) return auth.error;
  const body = await readBoundedJsonObject(request, 32 * 1024);
  if (!body.ok) return Response.json({ error: "Invalid request" }, { status: 400 });
  const parsed = schema.safeParse(body.value);
  if (!parsed.success) return Response.json({ error: "Check the resource fields" }, { status: 400 });
  const input = parsed.data;
  const topic = await getCurriculumTopicBySlug(input.topicSlug);
  if (!topic) return Response.json({ error: "Topic not found" }, { status: 404 });
  const [subject, lessons] = await Promise.all([learnSubjectForId(topic.subjectId), listCurriculumLessonsByTopicSlug(topic.slug)]);
  const numbers = [...new Set(input.lessonNumbers)];
  if (!subject || numbers.some((n) => !lessons.some((l) => l.lessonNumber === n))) {
    return Response.json({ error: "Choose subtopics belonging to this topic" }, { status: 400 });
  }
  if (input.type === "quiz" && (!input.options || !input.answer || !input.explanation)) {
    return Response.json({ error: "Quiz options, answer and explanation are required" }, { status: 400 });
  }
  const credit = input.credit ? `\n\nCredit: ${input.credit}` : "";
  const common = { subject_slug: subject.slug, topic_slug: topic.slug, author_id: auth.user.id };
  const result = input.type === "quiz"
    ? await auth.supabase.from("mcq_questions").insert(numbers.map((lesson_number) => ({
      ...common, lesson_number, question_text: input.content,
      option_a_text: input.options![0], option_b_text: input.options![1],
      option_c_text: input.options![2], option_d_text: input.options![3],
      correct_answer: input.answer, explanation: input.explanation + credit,
    })))
    : await auth.supabase.from("notes").insert(numbers.map((lesson_number) => ({
      ...common, lesson_number, title: input.type === "worksheet" ? `Worksheet · ${input.title}` : input.title,
      content: paragraphText(input.content + credit), published: true,
    })));
  if (result.error) return Response.json({ error: "Could not publish resource" }, { status: 400 });
  for (const n of numbers) revalidatePath(`/learn/topics/${topic.slug}/lessons/${n}`);
  revalidatePath(`/learn/topics/${topic.slug}/notes`);
  return Response.json({ ok: true });
}
