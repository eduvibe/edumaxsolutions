import { describe, expect, it } from "vitest";
import { digitalTechnologiesSSTerm1, getDigitalTechnologyLesson } from "@/lib/platform/digital-technologies-ss-term1";

describe("SS1–SS3 Digital Technologies first-term lesson batches", () => {
  it("provides eight authored teaching weeks for each senior class", () => {
    for (const classLevel of ["SS1", "SS2", "SS3"] as const) {
      expect(digitalTechnologiesSSTerm1.filter((item) => item.classLevel === classLevel)).toHaveLength(8);
    }
    expect(digitalTechnologiesSSTerm1).toHaveLength(24);
  });

  it("matches lesson drafts to the imported first-term class and week", () => {
    expect(getDigitalTechnologyLesson("SS1", 3, "First Term")?.title).toBe("Number Systems");
    expect(getDigitalTechnologyLesson("SS2", 9, "First Term")?.title).toContain("Web Design II");
    expect(getDigitalTechnologyLesson("SS3", 10, "First Term")?.title).toContain("Data Protection");
    expect(getDigitalTechnologyLesson("SS1", 3, "Second Term")).toBeUndefined();
    expect(getDigitalTechnologyLesson("SS1", 5, "First Term")).toBeUndefined();
  });

  it("keeps every quiz answer in range and the video slot explicitly pending", () => {
    for (const lesson of digitalTechnologiesSSTerm1) {
      expect(lesson.outcome.length).toBeGreaterThan(20);
      expect(lesson.objectives.length).toBeGreaterThan(0);
      expect(lesson.successCriteria.length).toBeGreaterThan(0);
      expect(lesson.videoUrl).toBeNull();
      expect(lesson.videoStatus).toBe("awaiting-curation");
      for (const question of [...lesson.starterQuiz, ...lesson.exitQuiz]) {
        expect(question.options).toHaveLength(4);
        expect(question.answer).toBeGreaterThanOrEqual(0);
        expect(question.answer).toBeLessThan(question.options.length);
        expect(question.feedback.length).toBeGreaterThan(10);
      }
    }
  });
});
