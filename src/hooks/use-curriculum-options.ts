"use client";

import { useEffect, useState } from "react";
import type { Lesson, Topic } from "@/lib/platform/types";

type TopicApiRow = Partial<Topic> & {
  id: string;
  subject_id?: string;
  subjectId?: string;
  year_group?: string | null;
  yearGroup?: string | null;
  school_section?: Topic["schoolSection"];
  schoolSection?: Topic["schoolSection"];
  lesson_count?: number | null;
  lessonCount?: number | null;
};

type LessonApiRow = Partial<Lesson> & {
  id: string;
  topic_id?: string;
  topicId?: string;
  lesson_number?: number;
  lessonNumber?: number;
};

function mapTopic(row: TopicApiRow): Topic {
  return {
    id: row.id,
    subjectId: row.subjectId ?? row.subject_id ?? "",
    name: row.name ?? "",
    slug: row.slug ?? "",
    description: row.description ?? null,
    yearGroup: row.yearGroup ?? row.year_group ?? null,
    thread: row.thread ?? null,
    metadata: row.metadata ?? null,
    lessonCount: row.lessonCount ?? row.lesson_count ?? null,
    schoolSection: row.schoolSection ?? row.school_section ?? null,
  };
}

function mapLesson(row: LessonApiRow): Lesson {
  return {
    id: row.id,
    topicId: row.topicId ?? row.topic_id ?? "",
    lessonNumber: row.lessonNumber ?? row.lesson_number ?? 0,
    title: row.title ?? "",
    objective: row.objective ?? null,
    metadata: row.metadata ?? null,
  };
}

export function useCurriculumOptions(
  subjectSlug: string,
  topicSlug: string,
  initialTopics: Topic[] = [],
  initialLessons: Lesson[] = [],
  section?: "primary" | "jss" | "sss",
) {
  const [topics, setTopics] = useState(initialTopics);
  const [lessons, setLessons] = useState(initialLessons);
  const [topicsLoading, setTopicsLoading] = useState(false);
  const [lessonsLoading, setLessonsLoading] = useState(Boolean(topicSlug));

  useEffect(() => {
    if (!subjectSlug) {
      setTopics([]);
      setTopicsLoading(false);
      setLessons([]);
      setLessonsLoading(false);
      return;
    }
    setTopics([]);
    setLessons([]);
    const controller = new AbortController();
    setTopicsLoading(true);
    const params = new URLSearchParams({ subjectSlug });
    if (section) params.set("schoolSection", section);
    fetch(`/api/curriculum/topics?${params}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load curriculum topics");
        return (await response.json()) as { topics?: TopicApiRow[] };
      })
      .then((data) => setTopics((data.topics ?? []).map(mapTopic)))
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) setTopics([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setTopicsLoading(false);
      });
    return () => controller.abort();
  }, [subjectSlug, section]);

  useEffect(() => {
    if (!topicSlug) {
      setLessons([]);
      setLessonsLoading(false);
      return;
    }
    const controller = new AbortController();
    setLessonsLoading(true);
    fetch(`/api/curriculum/topics/${encodeURIComponent(topicSlug)}/lessons`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load curriculum lessons");
        return (await response.json()) as { lessons?: LessonApiRow[] };
      })
      .then((data) => setLessons((data.lessons ?? []).map(mapLesson)))
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) setLessons([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLessonsLoading(false);
      });
    return () => controller.abort();
  }, [topicSlug]);

  return { topics, lessons, topicsLoading, lessonsLoading };
}
