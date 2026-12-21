import "server-only";
import { getPlatformPublicEnv } from "@/lib/platform/env";
import { getSupabaseServerClient } from "@/lib/platform/supabase";
import { listNotesByTopicAndLesson, listNotesByTopicSlug } from "@/lib/platform/store";

export type LearnNote = { id: string; title: string; content: string; lessonNumber: number | null };

export async function getLearnNotes(topicSlug: string, lessonNumber?: number): Promise<LearnNote[]> {
  const env = getPlatformPublicEnv();
  const official = async (): Promise<LearnNote[]> => {
    if (env.platformMode !== "supabase" || !env.supabaseConfigured) return [];
    let query = getSupabaseServerClient().from("topic_notes")
      .select("id,lesson_number,content").eq("topic_slug", topicSlug).order("lesson_number");
    if (lessonNumber !== undefined) query = query.eq("lesson_number", lessonNumber);
    const { data } = await query;
    return (data ?? []).filter((row) => row.content?.trim()).map((row) => ({
      id: row.id, title: `Subtopic ${row.lesson_number}`, content: row.content, lessonNumber: row.lesson_number,
    }));
  };
  const primary = await official();
  if (lessonNumber !== undefined && primary.length) return primary;
  const published = await (lessonNumber === undefined
    ? listNotesByTopicSlug(topicSlug) : listNotesByTopicAndLesson(topicSlug, lessonNumber));
  const covered = new Set(primary.map((n) => n.lessonNumber));
  return [...primary, ...published.filter((n) => n.content.trim() &&
    (lessonNumber === undefined || n.lessonNumber === lessonNumber) && !covered.has(n.lessonNumber ?? null))
    .map((n) => ({ id: n.id, title: n.title, content: n.content, lessonNumber: n.lessonNumber ?? null }))]
    .sort((a, b) => (a.lessonNumber ?? 0) - (b.lessonNumber ?? 0));
}

export function noteText(content: string): string {
  return content.replace(/<(br\s*\/?|\/p|\/div|\/li|\/h[1-6])>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (whole, entity: string) => {
      const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
      const key = entity.toLowerCase();
      if (key in named) return named[key];
      const number = key.startsWith("#x") ? parseInt(key.slice(2), 16) : parseInt(key.slice(1), 10);
      return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : whole;
    }).replace(/\r/g, "").trim();
}
