import { describe, expect, it } from "vitest";
import {
  getNigerianSchemeLearningGoals,
  getNigerianSchemeSubtopicOutcomeCount,
  getNigerianSchemeOutcomeCount,
} from "@/lib/platform/nigerian-scheme-outcomes";
import { getSchemeSubtopicLessons } from "@/lib/platform/scheme-subtopic-lessons";

describe("JSS1 First and Second Term scheme learning goals", () => {
  it("covers the instructional topics and subtopic outcomes in both terms", () => {
    expect(getNigerianSchemeOutcomeCount("First Term")).toBe(145);
    expect(getNigerianSchemeSubtopicOutcomeCount("First Term")).toBe(249);
    expect(getNigerianSchemeOutcomeCount("Second Term")).toBe(144);
    expect(getNigerianSchemeSubtopicOutcomeCount("Second Term")).toBe(259);
    expect(getNigerianSchemeOutcomeCount()).toBe(289);
    expect(getNigerianSchemeSubtopicOutcomeCount()).toBe(508);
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

    const fractions = getNigerianSchemeLearningGoals("JSS1", "Second Term", "mathematics", 1);
    expect(fractions?.subtopicOutcomes[0]?.subtopic).toMatch(/denominators/i);
    expect(fractions?.subtopicOutcomes[0]?.outcome).toMatch(/add and subtract fractions/i);
    expect(fractions?.subtopicOutcomes[0]?.outcome).toMatch(/^I can /);

    const powerpoint = getNigerianSchemeLearningGoals("JSS1", "Second Term", "digital-technologies", 1);
    expect(powerpoint?.subtopicOutcomes).toHaveLength(3);
    expect(powerpoint?.subtopicOutcomes[0]?.outcome).toMatch(/presentation software/i);
    expect(powerpoint?.subtopicOutcomes[1]?.outcome).toMatch(/create and save/i);
    expect(powerpoint?.subtopicOutcomes[2]?.outcome).toMatch(/add text, images and transitions/i);

    expect(getNigerianSchemeLearningGoals("JSS1", "Second Term", "mathematics", 5)).toBeNull();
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

    const secondTermLessons = getSchemeSubtopicLessons({
      classLevel: "JSS1",
      term: "Second Term",
      subjectSlug: "mathematics",
      sequenceNumber: 1,
      subtopics: [],
    });
    expect(secondTermLessons).toHaveLength(1);
    expect(secondTermLessons[0]?.outcome).toMatch(/add and subtract fractions/i);

    const unmatchedLessons = getSchemeSubtopicLessons({
      classLevel: "JSS2",
      term: "Second Term",
      subjectSlug: "mathematics",
      sequenceNumber: 1,
      subtopics: ["Local scheme topic"],
    });
    expect(unmatchedLessons).toEqual([{ title: "Local scheme topic", outcome: null }]);
  });
});
