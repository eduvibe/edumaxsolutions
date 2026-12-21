import { requireAdmin } from "@/app/api/_lib/supabaseAuth";
import { readBoundedJsonObject } from "@/app/api/_lib/boundedRequestBody";
import { getCurriculumTopicBySlug, listCurriculumLessonsByTopicSlug } from "@/lib/platform/store";
import { learnSubjectForId } from "@/lib/platform/learnCatalog";
import { safeHttpsUrl } from "@/lib/platform/safeHttpsUrl";
import { z } from "zod";
import { revalidatePath } from "next/cache";

const schema = z.object({
  topicSlug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/),
  lessonNumber: z.number().int().min(1).max(1000),
  title: z.string().trim().min(1).max(200),
  videoUrl: z.string().max(2048),
});

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if ("error" in auth) return auth.error;
  const body = await readBoundedJsonObject(request, 8192);
  if (!body.ok) return Response.json({ error: "Invalid request" }, { status: 400 });
  const parsed = schema.safeParse(body.value);
  if (!parsed.success) return Response.json({ error: "Invalid video details" }, { status: 400 });
  const { topicSlug, lessonNumber, title } = parsed.data;
  const videoUrl = safeHttpsUrl(parsed.data.videoUrl);
  if (!videoUrl) return Response.json({ error: "Enter an HTTPS video link" }, { status: 400 });
  const topic = await getCurriculumTopicBySlug(topicSlug);
  if (!topic) return Response.json({ error: "Topic not found" }, { status: 404 });
  const [lessons, subject] = await Promise.all([listCurriculumLessonsByTopicSlug(topicSlug), learnSubjectForId(topic.subjectId)]);
  if (!subject) return Response.json({ error: "Subject not found" }, { status: 404 });
  if (!lessons.some((l) => l.lessonNumber === lessonNumber)) return Response.json({ error: "Subtopic not found" }, { status: 404 });
  const { error } = await auth.supabase.from("lesson_videos").insert({
    subject_slug: subject.slug, topic_slug: topicSlug, lesson_number: lessonNumber, title, video_url: videoUrl, author_id: auth.user.id,
  });
  if (error) return Response.json({ error: "Could not save video" }, { status: 400 });
  revalidatePath(`/learn/topics/${topicSlug}/lessons/${lessonNumber}`);
  return Response.json({ ok: true });
}
