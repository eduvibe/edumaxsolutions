import { SubjectBrowser } from "@/components/platform/SubjectBrowser";
import { getCurriculumSubjectStatsBySlugAndSection, listCurriculumSubjects, listCurriculumTopics } from "@/lib/platform/store";

export const metadata = {
  title: "Subjects",
};

type PageProps = {
  searchParams?: Promise<{ section?: string; year?: string }>;
};

export default async function SubjectsPage({ searchParams }: PageProps) {
  const sp = searchParams ? await searchParams : undefined;
  const allSubjects = await listCurriculumSubjects();
  const statsEntries = await Promise.all(
    allSubjects.map(async (s) => [
      s.slug,
      {
        primary: await getCurriculumSubjectStatsBySlugAndSection(s.slug, "primary"),
        jss: await getCurriculumSubjectStatsBySlugAndSection(s.slug, "jss"),
        sss: await getCurriculumSubjectStatsBySlugAndSection(s.slug, "sss"),
      },
    ])
  );
  const stats = Object.fromEntries(statsEntries);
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

  let subjects = allSubjects;
  if (initialYearGroup) {
    const topics = await listCurriculumTopics();
    const allowedSubjectIds = new Set(
      topics
        .filter((t) => (t.schoolSection ?? null) === section && (t.yearGroup ?? null) === initialYearGroup)
        .map((t) => t.subjectId)
    );
    subjects = allSubjects.filter((s) => allowedSubjectIds.has(s.id));
  }
  return (
    <SubjectBrowser
      subjects={subjects}
      stats={stats}
      initialSection={initialSection}
      yearGroups={yearGroups}
      initialYearGroup={initialYearGroup}
    />
  );
}
