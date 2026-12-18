import { SubjectBrowser } from "@/components/platform/SubjectBrowser";
import { listCurriculumLessons, listCurriculumSubjects, listCurriculumTopics } from "@/lib/platform/store";

export const metadata = {
  title: "Subjects",
};

type PageProps = {
  searchParams?: Promise<{ section?: string; year?: string }>;
};

export default async function SubjectsPage({ searchParams }: PageProps) {
  const sp = searchParams ? await searchParams : undefined;
  const allSubjects = await listCurriculumSubjects();
  const [allTopics, allLessons] = await Promise.all([listCurriculumTopics(), listCurriculumLessons()]);
  const subjectAliases: Record<string, string> = {
    "social-citizenship-studies": "social-and-citizenship-studies",
  };
  const canonicalSlug = (slug: string) => subjectAliases[slug] ?? slug;
  const canonicalSubjects = allSubjects.filter((subject) =>
    !subjectAliases[subject.slug] || !allSubjects.some((candidate) => candidate.slug === subjectAliases[subject.slug])
  );
  const canonicalSlugBySubjectId = new Map(allSubjects.map((subject) => [subject.id, canonicalSlug(subject.slug)]));
  const initialSection =
    sp?.section === "primary" || sp?.section === "jss" || sp?.section === "sss"
      ? sp.section
      : undefined;

  const section = initialSection ?? "primary";
  const yearGroups =
    section === "primary"
      ? ["Primary 1", "Primary 2", "Primary 3", "Primary 4", "Primary 5", "Primary 6"]
      : section === "jss"
        ? ["JSS 1", "JSS 2", "JSS 3"]
        : ["SSS 1", "SSS 2", "SSS 3"];

  const legacyYearNumber = sp?.year?.match(/^Year\s+(\d+)$/i)?.[1];
  const legacyYearGroup = legacyYearNumber
    ? section === "primary"
      ? `Primary ${legacyYearNumber}`
      : section === "jss"
        ? `JSS ${Number(legacyYearNumber) - 6}`
        : `SSS ${Number(legacyYearNumber) - 9}`
    : undefined;
  const requestedYearGroup = yearGroups.includes(sp?.year ?? "") ? sp?.year : legacyYearGroup;
  const initialYearGroup = yearGroups.includes(requestedYearGroup ?? "") ? requestedYearGroup : undefined;

  const stats = Object.fromEntries(canonicalSubjects.map((subject) => {
    const sectionStats = (schoolSection: "primary" | "jss" | "sss") => {
      const topics = allTopics.filter((topic) =>
        canonicalSlugBySubjectId.get(topic.subjectId) === canonicalSlug(subject.slug) && topic.schoolSection === schoolSection &&
        (!initialYearGroup || topic.yearGroup === initialYearGroup)
      );
      const topicIds = new Set(topics.map((topic) => topic.id));
      return {
        units: topics.length,
        subtopics: allLessons.filter((lesson) => topicIds.has(lesson.topicId)).length,
      };
    };
    return [subject.slug, {
      primary: sectionStats("primary"),
      jss: sectionStats("jss"),
      sss: sectionStats("sss"),
    }];
  }));
  return (
    <SubjectBrowser
      subjects={canonicalSubjects}
      stats={stats}
      initialSection={initialSection}
      yearGroups={yearGroups}
      initialYearGroup={initialYearGroup}
    />
  );
}
