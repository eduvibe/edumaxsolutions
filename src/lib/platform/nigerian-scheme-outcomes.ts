import schemeOutcomeData from "@/lib/platform/data/jss1-first-term-scheme-outcomes.json";
import type { SchemeClassLevel, SchemeTerm } from "@/lib/platform/types";

type SchemeOutcomeEntry = {
  classLevel: SchemeClassLevel;
  term: SchemeTerm;
  subjectSlug: string;
  subjectName: string;
  sequenceNumber: number;
  topic: string;
  subtopicOutcomes: Array<{ subtopic: string; outcome: string }>;
  sourcePage: number | null;
};

const outcomes = schemeOutcomeData as Record<string, SchemeOutcomeEntry>;

function key(classLevel: SchemeClassLevel, term: SchemeTerm, subjectSlug: string, sequenceNumber: number) {
  return `${classLevel}|${term}|${subjectSlug}|${sequenceNumber}`;
}

export function getNigerianSchemeLearningGoals(
  classLevel: SchemeClassLevel,
  term: SchemeTerm,
  subjectSlug: string,
  sequenceNumber: number,
): Pick<SchemeOutcomeEntry, "subtopicOutcomes"> | null {
  if (!Number.isInteger(sequenceNumber) || sequenceNumber < 1) return null;
  const entry = outcomes[key(classLevel, term, subjectSlug, sequenceNumber)];
  return entry ? { subtopicOutcomes: entry.subtopicOutcomes } : null;
}

export function getNigerianSchemeOutcomeCount() {
  return Object.keys(outcomes).length;
}

export function getNigerianSchemeSubtopicOutcomeCount() {
  return Object.values(outcomes).reduce((total, entry) => total + entry.subtopicOutcomes.length, 0);
}
