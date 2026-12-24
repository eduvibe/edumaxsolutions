import { SubjectBrowser } from "@/components/platform/SubjectBrowser";
import { getPlatformPublicEnv } from "@/lib/platform/env";
import { listCurriculumSubjects, listCurriculumSubjectTopicStats, listSchemeSubjects } from "@/lib/platform/store";
import type { SchemeTerm } from "@/lib/platform/types";

export const metadata = {
  title: "Subjects",
};

type PageProps = {
  searchParams?: Promise<{ section?: string; year?: string; term?: string }>;
};

const terms: SchemeTerm[] = ["First Term", "Second Term", "Third Term", "Term not specified"];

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
    const subjectAliases: Record<string, string> = {
      "social-citizenship-studies": "social-and-citizenship-studies",
    };
    const canonicalSubjects = allSubjects.filter((subject) =>
      !subjectAliases[subject.slug] || !allSubjects.some((candidate) => candidate.slug === subjectAliases[subject.slug])
    );
    const topicStats = await listCurriculumSubjectTopicStats("primary", initialYearGroup).catch(() => []);
    const stats = Object.fromEntries(topicStats.map(({ subjectSlug, units, subtopics }) => [subjectSlug, {
      primary: { units, subtopics },
      jss: { units: 0, subtopics: 0 },
      sss: { units: 0, subtopics: 0 },
    }]));
    return <SubjectBrowser subjects={canonicalSubjects} allSubjects={canonicalSubjects} stats={stats} initialSection="primary" initialYearGroup={initialYearGroup} />;
  }

  const term = terms.includes(sp?.term as SchemeTerm) ? sp?.term as SchemeTerm : "First Term";
  const env = getPlatformPublicEnv();
  const [catalogSubjects, jssSchemeSubjects, sssSchemeSubjects] = await Promise.all([
    listCurriculumSubjects(),
    listSchemeSubjects("jss").catch(() => null),
    listSchemeSubjects("sss").catch(() => null),
  ]);
  const schemeDataAvailable = env.platformMode === "supabase" && env.supabaseConfigured && jssSchemeSubjects !== null && sssSchemeSubjects !== null;
  const subjectAliases: Record<string, string> = {
    "social-citizenship-studies": "social-and-citizenship-studies",
  };
  const canonicalCatalog = catalogSubjects.filter((subject) =>
    !subjectAliases[subject.slug] || !catalogSubjects.some((candidate) => candidate.slug === subjectAliases[subject.slug])
  );
  // Scheme subject names and availability are stable across terms, so supply
  // both section catalogs from the server once instead of refetching on each
  // client-side level or term change.
  const catalogBySlug = new Map(canonicalCatalog.map((subject) => [subject.slug, subject]));
  const subjectsBySlug = new Map<string, (typeof canonicalCatalog)[number] & { availableClassLevels?: string[] }>();
  const sectionCatalogs = [
    { imported: jssSchemeSubjects, stages: ["JSS", "KS3"] },
    { imported: sssSchemeSubjects, stages: ["SSS", "KS4"] },
  ] as const;
  for (const { imported, stages } of sectionCatalogs) {
    const sectionSubjects: Array<(typeof canonicalCatalog)[number] & { availableClassLevels?: string[] }> = imported?.length
      ? imported
      : canonicalCatalog.filter((subject) => stages.some((stage) => (subject.keyStages ?? []).includes(stage)));
    for (const schemeSubject of sectionSubjects) {
      const catalogSubject = catalogBySlug.get(schemeSubject.slug) ?? schemeSubject;
      const existing = subjectsBySlug.get(schemeSubject.slug);
      subjectsBySlug.set(schemeSubject.slug, existing
        ? {
            ...existing,
            keyStages: [...new Set([...(existing.keyStages ?? []), ...(schemeSubject.keyStages ?? [])])],
            availableClassLevels: [...new Set([...(existing.availableClassLevels ?? []), ...(schemeSubject.availableClassLevels ?? [])])],
          }
        : { ...catalogSubject, availableClassLevels: schemeSubject.availableClassLevels });
    }
  }
  if (!subjectsBySlug.has("digital-technologies")) {
    subjectsBySlug.set("digital-technologies", {
      id: "local-digital-technologies",
      name: "Digital Technologies",
      slug: "digital-technologies",
      keyStages: ["SSS", "KS4"],
      availableClassLevels: ["SS1", "SS2", "SS3"],
    });
  }
  const subjects = [...subjectsBySlug.values()];

  return (
    <SubjectBrowser
      subjects={subjects}
      allSubjects={canonicalCatalog}
      stats={{}}
      initialSection={section}
      initialYearGroup={initialYearGroup}
      initialTerm={term}
      schemeDataAvailable={schemeDataAvailable}
    />
  );
}
