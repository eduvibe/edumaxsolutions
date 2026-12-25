import { getNigerianSchemeLearningGoals } from "@/lib/platform/nigerian-scheme-outcomes";
import type { SchemeClassLevel, SchemeTerm } from "@/lib/platform/types";

export type SchemeSubtopicLesson = {
  title: string;
  outcome: string | null;
};

export function getSchemeSubtopicLessons(week: {
  classLevel: SchemeClassLevel;
  term: SchemeTerm;
  subjectSlug: string;
  sequenceNumber: number;
  subtopics: string[];
}): SchemeSubtopicLesson[] {
  const learningGoals = getNigerianSchemeLearningGoals(
    week.classLevel,
    week.term,
    week.subjectSlug,
    week.sequenceNumber,
  );

  if (learningGoals?.subtopicOutcomes.length) {
    return learningGoals.subtopicOutcomes.map(({ subtopic, outcome }) => ({ title: subtopic, outcome }));
  }

  return week.subtopics.map((title) => ({ title, outcome: null }));
}
