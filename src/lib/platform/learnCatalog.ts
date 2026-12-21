import "server-only";

import { unstable_cache } from "next/cache";
import { getPlatformPublicEnv } from "@/lib/platform/env";
import { getSupabaseServerClient } from "@/lib/platform/supabase";
import type { Subject } from "@/lib/platform/types";

export type LearnSection = "primary" | "jss" | "sss";
export type LearnTopic = {
  id: string;
  subjectId: string;
  slug: string;
  name: string;
  yearGroup: string | null;
  section: LearnSection | null;
  subtopics: number;
};

const aliases: Record<string, string> = {
  "social-citizenship-studies": "social-and-citizenship-studies",
};
export const sectionNames: Record<LearnSection, string> = {
  primary: "Primary", jss: "Junior secondary", sss: "Senior secondary",
};
export function isLearnSection(value: string | undefined): value is LearnSection {
  return value === "primary" || value === "jss" || value === "sss";
}
function databaseEnabled() {
  const env = getPlatformPublicEnv();
  return env.platformMode === "supabase" && env.supabaseConfigured;
}
function canonical(slug: string) {
  return aliases[slug] ?? slug;
}
function sectionTag(tag: string, section: LearnSection) {
  const tags = { primary: ["Primary", "KS1", "KS2"], jss: ["JSS", "KS3"], sss: ["SSS", "KS4"] };
  const normalized = tag.replace(/\s+[1-6]$/, "");
  return tags[section].some((value) => value.toLowerCase() === normalized.toLowerCase());
}
type TopicRow = {
  id: string; subject_id: string; slug: string; name: string;
  year_group: string | null; school_section: string | null;
  curriculum_lessons?: { count: number }[];
};
function mapTopic(row: TopicRow): LearnTopic {
  return {
    id: row.id, subjectId: row.subject_id, slug: row.slug, name: row.name,
    yearGroup: row.year_group,
    section: isLearnSection(row.school_section ?? undefined) ? row.school_section as LearnSection : null,
    subtopics: row.curriculum_lessons?.[0]?.count ?? 0,
  };
}

async function loadSubjects(): Promise<Subject[]> {
  if (!databaseEnabled()) {
    const { listCurriculumSubjects } = await import("@/lib/platform/store");
    return listCurriculumSubjects();
  }
  const db = getSupabaseServerClient();
  const { data, error } = await db.from("curriculum_subjects")
    .select("id,name,slug,key_stages,is_new").order("name").limit(1000);
  if (error) throw new Error("Unable to load subjects");
  return (data ?? []).map((s) => ({
    id: s.id, name: s.name, slug: s.slug,
    keyStages: s.key_stages as string[] | null, isNew: s.is_new as boolean | null,
  }));
}
const cachedSubjects = unstable_cache(loadSubjects, ["learn-subjects-v1"], { revalidate: 120 });
export async function learnSubjects() {
  const all = await (databaseEnabled() ? cachedSubjects() : loadSubjects());
  return all.filter((s) => !aliases[s.slug] || !all.some((other) => other.slug === canonical(s.slug)));
}
export async function learnSubject(slug: string) {
  const subjects = await learnSubjects();
  return subjects.find((s) => s.slug === canonical(slug)) ?? subjects.find((s) => s.slug === slug);
}
export async function learnSubjectForId(id: string) {
  const raw = await (databaseEnabled() ? cachedSubjects() : loadSubjects());
  const subject = raw.find((s) => s.id === id);
  if (!subject) return undefined;
  return raw.find((s) => s.slug === canonical(subject.slug)) ?? subject;
}
async function subjectIds(slug: string) {
  const subjects = await (databaseEnabled() ? cachedSubjects() : loadSubjects());
  return subjects.filter((s) => canonical(s.slug) === canonical(slug)).map((s) => s.id);
}

async function loadTopics(ids: string[], section?: LearnSection): Promise<LearnTopic[]> {
  if (!ids.length) return [];
  if (!databaseEnabled()) {
    const { listCurriculumTopics, listCurriculumLessons } = await import("@/lib/platform/store");
    const [topics, lessons] = await Promise.all([listCurriculumTopics(), listCurriculumLessons()]);
    const counts = new Map<string, number>();
    for (const lesson of lessons) counts.set(lesson.topicId, (counts.get(lesson.topicId) ?? 0) + 1);
    return topics.filter((t) => ids.includes(t.subjectId) && (!section || t.schoolSection === section))
      .map((t) => ({ id: t.id, subjectId: t.subjectId, slug: t.slug, name: t.name,
        yearGroup: t.yearGroup ?? null, section: t.schoolSection ?? null, subtopics: counts.get(t.id) ?? 0 }));
  }
  const db = getSupabaseServerClient();
  const result: LearnTopic[] = [];
  const size = 500;
  for (let from = 0; ; from += size) {
    let query = db.from("curriculum_topics")
      .select("id,subject_id,slug,name,year_group,school_section,curriculum_lessons(count)")
      .in("subject_id", ids).order("id").range(from, from + size - 1);
    if (section) query = query.eq("school_section", section);
    const { data, error } = await query;
    if (error) throw new Error("Unable to load topics");
    const rows = (data ?? []) as unknown as TopicRow[];
    result.push(...rows.map(mapTopic));
    if (rows.length < size) break;
  }
  return result;
}
const cachedTopics = unstable_cache(loadTopics, ["learn-topics-v1"], { revalidate: 120 });
export async function learnSubjectTopics(slug: string, section?: LearnSection) {
  const ids = await subjectIds(slug);
  return databaseEnabled() ? cachedTopics(ids, section) : loadTopics(ids, section);
}
export async function learnSubjectCards(section: LearnSection, page: number, pageSize: number) {
  const raw = await (databaseEnabled() ? cachedSubjects() : loadSubjects());
  const all = raw.filter((s) => !aliases[s.slug] || !raw.some((other) => other.slug === canonical(s.slug)));
  const eligible = all.filter((s) => s.keyStages?.some((tag) => sectionTag(tag, section)))
    .sort((a, b) => a.name.localeCompare(b.name));
  page = Math.min(page, Math.max(1, Math.ceil(eligible.length / pageSize)));
  const subjects = eligible.slice((page - 1) * pageSize, page * pageSize);
  const selected = new Set(subjects.map((s) => canonical(s.slug)));
  const ids = raw.filter((s) => selected.has(canonical(s.slug))).map((s) => s.id);
  const topics = databaseEnabled() ? await cachedTopics(ids, section) : await loadTopics(ids, section);
  const counts = new Map<string, { topics: number; subtopics: number }>();
  const byId = new Map<string, string>();
  for (const s of raw) if (selected.has(canonical(s.slug))) byId.set(s.id, canonical(s.slug));
  for (const t of topics) {
    const key = byId.get(t.subjectId);
    if (!key) continue;
    const count = counts.get(key) ?? { topics: 0, subtopics: 0 };
    count.topics += 1;
    count.subtopics += t.subtopics;
    counts.set(key, count);
  }
  return { subjects: subjects.map((s) => ({ ...s, ...(counts.get(s.slug) ?? { topics: 0, subtopics: 0 }) })),
    total: eligible.length, page, totalPages: Math.max(1, Math.ceil(eligible.length / pageSize)) };
}

export type LearnSearchResult = {
  subjects: Subject[];
  topics: LearnTopic[];
  subtopics: { title: string; number: number; topic: LearnTopic }[];
};
function catalogueQuery(input: string) {
  return input.trim().slice(0, 80).toLowerCase()
    .replace(/home economics/g, "home management")
    .replace(/\b(powerpoint|power point|presentation|templates?|slides?|lesson notes?|worksheets?|online quizzes|quizzes)\b/g, " ")
    .replace(/\s+/g, " ").trim();
}
export async function searchLearn(input: string, limit = 25): Promise<LearnSearchResult> {
  const q = catalogueQuery(input);
  if (q.length < 2) return { subjects: [], topics: [], subtopics: [] };
  const subjects = await learnSubjects();
  const lower = q.toLocaleLowerCase();
  const matches = subjects.filter((s) => s.name.toLocaleLowerCase().includes(lower) ||
    s.slug.includes(lower)).slice(0, limit);
  if (!databaseEnabled()) {
    const { listCurriculumTopics, listCurriculumLessons } = await import("@/lib/platform/store");
    const [topics, lessons] = await Promise.all([listCurriculumTopics(), listCurriculumLessons()]);
    const mapped = topics.map((t) => ({ id: t.id, subjectId: t.subjectId, slug: t.slug, name: t.name,
      yearGroup: t.yearGroup ?? null, section: t.schoolSection ?? null, subtopics: 0 }));
    const byId = new Map(mapped.map((t) => [t.id, t]));
    return { subjects: matches, topics: mapped.filter((t) => t.name.toLocaleLowerCase().includes(lower)).slice(0, limit),
      subtopics: lessons.filter((l) => l.title.toLocaleLowerCase().includes(lower) && byId.has(l.topicId))
        .slice(0, limit).map((l) => ({ title: l.title, number: l.lessonNumber, topic: byId.get(l.topicId)! })) };
  }
  const db = getSupabaseServerClient();
  const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const [topicResult, lessonResult] = await Promise.all([
    db.from("curriculum_topics").select("id,subject_id,slug,name,year_group,school_section")
      .ilike("name", pattern).order("name").limit(limit),
    db.from("curriculum_lessons")
      .select("title,lesson_number,curriculum_topics!inner(id,subject_id,slug,name,year_group,school_section)")
      .ilike("title", pattern).order("title").limit(limit),
  ]);
  if (topicResult.error || lessonResult.error) throw new Error("Unable to search the catalogue");
  const lessons = (lessonResult.data ?? []) as unknown as {
    title: string; lesson_number: number; curriculum_topics: TopicRow | TopicRow[];
  }[];
  return { subjects: matches, topics: ((topicResult.data ?? []) as unknown as TopicRow[]).map(mapTopic),
    subtopics: lessons.flatMap((l) => {
      const topic = Array.isArray(l.curriculum_topics) ? l.curriculum_topics[0] : l.curriculum_topics;
      return topic ? [{ title: l.title, number: l.lesson_number, topic: mapTopic(topic) }] : [];
    }) };
}

export async function searchLearnNotes(input: string): Promise<{ id: string; title: string }[]> {
  const q = catalogueQuery(input);
  if (q.length < 2) return [];
  if (!databaseEnabled()) {
    const { listRecentNotes } = await import("@/lib/platform/store");
    const notes = await listRecentNotes(50);
    return notes.filter((n) => n.title.toLocaleLowerCase().includes(q.toLocaleLowerCase()))
      .slice(0, 10).map(({ id, title }) => ({ id, title }));
  }
  const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const { data, error } = await getSupabaseServerClient().from("notes")
    .select("id,title").eq("published", true).ilike("title", pattern).limit(10);
  return error ? [] : (data ?? []).map((n) => ({ id: n.id, title: n.title }));
}
