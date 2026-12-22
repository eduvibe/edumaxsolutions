import { SubjectBrowser } from "@/components/platform/SubjectBrowser";
import { getPlatformPublicEnv } from "@/lib/platform/env";
import { listCurriculumLessons, listCurriculumSubjects, listCurriculumTopics, listSchemeOfWorkWeeksByClass } from "@/lib/platform/store";
import type { SchemeClassLevel, SchemeTerm, Subject } from "@/lib/platform/types";

export const metadata = {
  title: "Subjects",
};

type PageProps = {
  searchParams?: Promise<{ section?: string; year?: string; term?: string }>;
};

const terms: SchemeTerm[] = ["First Term", "Second Term", "Third Term", "Term not specified"];

function subjectStatsFromLegacyCurriculum(
  subjects: Subject[],
  section: "primary" | "jss" | "sss",
  yearGroup: string | undefined,
  topics: Awaited<ReturnType<typeof listCurriculumTopics>>,
  lessons: Awaited<ReturnType<typeof listCurriculumLessons>>,
  canonicalSlugBySubjectId: Map<string, string>,
) {
  return Object.fromEntries(subjects.map((subject) => {
    const selectedTopics = topics.filter((topic) =>
      canonicalSlugBySubjectId.get(topic.subjectId) === subject.slug &&
      topic.schoolSection === section &&
      (!yearGroup || topic.yearGroup === yearGroup)
    );
    const topicIds = new Set(selectedTopics.map((topic) => topic.id));
    return [subject.slug, {
      primary: section === "primary" ? { units: selectedTopics.length, subtopics: lessons.filter((lesson) => topicIds.has(lesson.topicId)).length } : { units: 0, subtopics: 0 },
      jss: { units: 0, subtopics: 0 },
      sss: { units: 0, subtopics: 0 },
    }];
  }));
}

export default async function SubjectsPage({ searchParams }: PageProps) {
  const sp = searchParams ? await searchParams : undefined;
  const section = sp?.section === "jss" || sp?.section === "sss" ? sp.section : "primary";
  const yearGroups = section === "primary"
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

  if (section === "primary") {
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
    const stats = subjectStatsFromLegacyCurriculum(canonicalSubjects, "primary", initialYearGroup, allTopics, allLessons, canonicalSlugBySubjectId);
    return <SubjectBrowser subjects={canonicalSubjects} stats={stats} initialSection="primary" yearGroups={yearGroups} initialYearGroup={initialYearGroup} />;
  }

  const term = terms.includes(sp?.term as SchemeTerm) ? sp?.term as SchemeTerm : "First Term";
  const classLevelsByYear: Record<string, SchemeClassLevel> = {
    "JSS 1": "JSS1", "JSS 2": "JSS2", "JSS 3": "JSS3",
    "SSS 1": "SS1", "SSS 2": "SS2", "SSS 3": "SS3",
  };
  const classLevels = initialYearGroup
    ? [classLevelsByYear[initialYearGroup]]
    : section === "jss" ? ["JSS1", "JSS2", "JSS3"] as SchemeClassLevel[] : ["SS1", "SS2", "SS3"] as SchemeClassLevel[];
  const env = getPlatformPublicEnv();
  let schemeDataAvailable = env.platformMode === "supabase" && env.supabaseConfigured;
  let allClassWeeks: Awaited<ReturnType<typeof listSchemeOfWorkWeeksByClass>>[] = [];

  if (schemeDataAvailable) {
    try {
      allClassWeeks = await Promise.all(classLevels.map((classLevel) => listSchemeOfWorkWeeksByClass(classLevel)));
    } catch {
      schemeDataAvailable = false;
    }
  }

  const weeks = allClassWeeks.flat().filter((week) => week.term === term);
  const subjectRows = new Map<string, { name: string; weeks: typeof weeks }>();
  for (const week of weeks) {
    const entry = subjectRows.get(week.subjectSlug) ?? { name: week.subjectName, weeks: [] };
    entry.weeks.push(week);
    subjectRows.set(week.subjectSlug, entry);
  }

  const catalogSubjects = await listCurriculumSubjects();
  const catalogNames = new Map(catalogSubjects.map((subject) => [subject.slug, subject.name]));
  const subjects: Subject[] = Array.from(subjectRows.entries())
    .map(([slug, row]) => ({
      id: `scheme-${slug}`,
      name: catalogNames.get(slug) ?? row.name,
      slug,
      keyStages: section === "jss" ? ["JSS", "KS3"] : ["SSS", "KS4"],
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const stats = Object.fromEntries(Array.from(subjectRows.entries()).map(([slug, row]) => [slug, {
    primary: { units: 0, subtopics: 0 },
    jss: section === "jss" ? { units: row.weeks.length, subtopics: row.weeks.reduce((sum, week) => sum + week.subtopics.length, 0) } : { units: 0, subtopics: 0 },
    sss: section === "sss" ? { units: row.weeks.length, subtopics: row.weeks.reduce((sum, week) => sum + week.subtopics.length, 0) } : { units: 0, subtopics: 0 },
  }]));

  return (
    <SubjectBrowser
      subjects={subjects}
      stats={stats}
      initialSection={section}
      yearGroups={yearGroups}
      initialYearGroup={initialYearGroup}
      initialTerm={term}
      schemeDataAvailable={schemeDataAvailable && allClassWeeks.flat().length > 0}
    />
  );
}
