import type { Lesson, Topic } from "@/lib/platform/types";
import { getPlatformRole, hasTutorAccess } from "@/lib/platform/session";
import { TeacherEssayForm } from "@/components/platform/TeacherEssayForm";

import { getCurriculumTopicBySlug, listCurriculumSubjects } from "@/lib/platform/store";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Create Essay Question",
};

export default async function CreateEssayPage({
  searchParams,
}: {
  searchParams?: Promise<{ subjectSlug?: string; topicSlug?: string; lessonNumber?: string }>;
}) {
  if (!hasTutorAccess(await getPlatformRole())) {
    redirect("/learn/teacher/login");
  }

  const sp = searchParams ? await searchParams : undefined;
  const subjects = await listCurriculumSubjects();
  const topics: Topic[] = [];
  const lessons: Lesson[] = [];
  const subjectSlug = sp?.subjectSlug && subjects.some((s) => s.slug === sp.subjectSlug) ? sp.subjectSlug : undefined;
  const requestedTopicSlug = sp?.topicSlug && /^[a-z0-9-]{2,120}$/i.test(sp.topicSlug) ? sp.topicSlug : undefined;
  const topic = requestedTopicSlug ? await getCurriculumTopicBySlug(requestedTopicSlug) : undefined;
  const topicSlug = topic?.slug;
  const derivedSubjectSlug = topic ? subjects.find((subject) => subject.id === topic.subjectId)?.slug : undefined;
  const lessonNumberParsed = sp?.lessonNumber ? Number.parseInt(sp.lessonNumber, 10) : NaN;
  const lessonNumber = Number.isFinite(lessonNumberParsed) && lessonNumberParsed > 0 ? lessonNumberParsed : undefined;
  const initialValues =
    subjectSlug || topicSlug || lessonNumber
      ? { subjectSlug: derivedSubjectSlug ?? subjectSlug ?? subjects[0]?.slug ?? "", topicSlug: topicSlug ?? "", lessonNumber: lessonNumber ?? null }
      : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Create essay question</h1>
        <p className="text-sm text-black/70 dark:text-white/70">Publish prompts for students to practice writing.</p>
      </header>

      <div className="rounded-3xl border border-black/10 bg-transparent p-6 dark:border-white/10 md:p-8">
        <TeacherEssayForm subjects={subjects} topics={topics} lessons={lessons} initialValues={initialValues} />
      </div>
    </div>
  );
}
