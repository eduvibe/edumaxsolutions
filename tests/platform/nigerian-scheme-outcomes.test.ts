import { describe, expect, it } from "vitest";
import {
  getNigerianSchemeLearningGoals,
  getNigerianSchemeSubtopicOutcomeCount,
  getNigerianSchemeOutcomeCount,
} from "@/lib/platform/nigerian-scheme-outcomes";
import { getSchemeSubtopicLessons } from "@/lib/platform/scheme-subtopic-lessons";

describe("JSS1 First Term scheme learning goals", () => {
  it("covers 145 instructional scheme topics and 249 subtopic outcomes", () => {
    expect(getNigerianSchemeOutcomeCount()).toBe(145);
    expect(getNigerianSchemeSubtopicOutcomeCount()).toBe(249);
  });

  it("returns personal outcomes for each matching subtopic", () => {
    const maths = getNigerianSchemeLearningGoals("JSS1", "First Term", "mathematics", 1);
    expect(maths?.subtopicOutcomes[0]?.subtopic).toMatch(/whole numbers/i);
    expect(maths?.subtopicOutcomes[0]?.outcome).toMatch(/^I can /);
    expect(maths?.subtopicOutcomes[0]?.outcome).toMatch(/whole numbers/i);

    const citizenship = getNigerianSchemeLearningGoals("JSS1", "First Term", "social-and-citizenship-studies", 1);
    expect(citizenship?.subtopicOutcomes).toHaveLength(4);
    expect(citizenship?.subtopicOutcomes[0]?.subtopic).toMatch(/meaning of citizenship/i);
    expect(citizenship?.subtopicOutcomes[0]?.outcome).toMatch(/^I can explain the meaning of citizenship/i);

    const french = getNigerianSchemeLearningGoals("JSS1", "First Term", "french", 2);
    expect(french?.subtopicOutcomes[0]?.outcome).toContain("French exchange");
    expect(getNigerianSchemeLearningGoals("JSS1", "Second Term", "mathematics", 1)).toBeNull();
    expect(getNigerianSchemeLearningGoals("JSS1", "First Term", "mathematics", 5)).toBeNull();

    const lessons = getSchemeSubtopicLessons({
      classLevel: "JSS1",
      term: "First Term",
      subjectSlug: "social-and-citizenship-studies",
      sequenceNumber: 1,
      subtopics: ["ignored fallback topic"],
    });
    expect(lessons).toHaveLength(4);
    expect(lessons[0]).toEqual({
      title: "Meaning of citizenship",
      outcome: expect.stringMatching(/^I can /),
    });
  });
});
