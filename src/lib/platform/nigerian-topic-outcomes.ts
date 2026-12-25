import outcomeData from "@/lib/platform/data/nerdc-topic-outcomes.json";

type OutcomeEntry = {
  subject: string;
  section: string;
  yearGroup: string;
  outcome: string;
  objectives: string[];
  source: string;
  version: string;
};

const outcomes = outcomeData as Record<string, OutcomeEntry>;

export function getNigerianTopicOutcome(topicSlug: string): string | null {
  return outcomes[topicSlug]?.outcome ?? null;
}

export function getNigerianLessonObjective(topicSlug: string, lessonNumber: number): string | null {
  if (!Number.isInteger(lessonNumber) || lessonNumber < 1) return null;
  return outcomes[topicSlug]?.objectives[lessonNumber - 1] ?? null;
}

export function getNigerianTopicOutcomeCount(): number {
  return Object.keys(outcomes).length;
}

export function getNigerianLessonObjectiveCount(): number {
  return Object.values(outcomes).reduce((total, entry) => total + entry.objectives.length, 0);
}
