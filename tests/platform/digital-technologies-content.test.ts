import { describe, expect, it } from "vitest";
import { digitalTechnologiesJSS1Term1 } from "@/lib/platform/digital-technologies-jss1-term1";
import { digitalTechnologiesJSS23Term1 } from "@/lib/platform/digital-technologies-jss23-term1";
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

describe("JSS1 Digital Technologies first-term lesson batch", () => {
  it("provides the eight teaching weeks from the supplied JSS1 sequence", () => {
    expect(digitalTechnologiesJSS1Term1).toHaveLength(8);
    expect(digitalTechnologiesJSS1Term1.map((item) => item.week)).toEqual([1, 2, 3, 4, 6, 8, 9, 10]);
    expect(digitalTechnologiesJSS1Term1.map((item) => item.title)).toEqual([
      "Introduction to Digital Technology",
      "Historical Development of Digital Devices",
      "Career Opportunities in Information Technology",
      "Basic Computer Hardware Components I",
      "Basic Computer Hardware Components II: Storage Units",
      "Basic Software Concepts",
      "Computer Booting and Shutdown Processes",
      "MS Word: Introduction",
    ]);
    expect(getDigitalTechnologyLesson("JSS1", 10, "First Term")?.title).toBe("MS Word: Introduction");
    expect(getDigitalTechnologyLesson("JSS1", 5, "First Term")).toBeUndefined();
  });

  it("keeps video links pending and checks every question has valid feedback and answer indexes", () => {
    for (const lesson of digitalTechnologiesJSS1Term1) {
      expect(lesson.classLevel).toBe("JSS1");
      expect(lesson.videoUrl).toBeNull();
      expect(lesson.videoStatus).toBe("awaiting-curation");
      expect(lesson.objectives.length).toBeGreaterThan(0);
      expect(lesson.teachingPoints.length).toBeGreaterThan(0);
      expect(lesson.activity.instructions.length).toBeGreaterThan(0);
      for (const question of [...lesson.starterQuiz, ...lesson.exitQuiz]) {
        expect(question.options).toHaveLength(4);
        expect(question.answer).toBeGreaterThanOrEqual(0);
        expect(question.answer).toBeLessThan(question.options.length);
        expect(question.feedback.length).toBeGreaterThan(10);
      }
    }
  });
});

describe("JSS2–JSS3 Digital Technologies first-term lesson batches", () => {
  it("provides the eight teaching weeks for both classes in scheme order", () => {
    for (const classLevel of ["JSS2", "JSS3"] as const) {
      expect(digitalTechnologiesJSS23Term1.filter((item) => item.classLevel === classLevel)).toHaveLength(8);
    }
    expect(digitalTechnologiesJSS23Term1.filter((item) => item.classLevel === "JSS2").map((item) => item.week)).toEqual([1, 2, 3, 4, 6, 8, 9, 10]);
    expect(digitalTechnologiesJSS23Term1.filter((item) => item.classLevel === "JSS3").map((item) => item.week)).toEqual([1, 2, 3, 4, 6, 8, 9, 10]);
    expect(getDigitalTechnologyLesson("JSS2", 4, "First Term")?.title).toBe("Network Topologies");
    expect(getDigitalTechnologyLesson("JSS3", 10, "First Term")?.title).toBe("Digital Portfolio Creation");
    expect(getDigitalTechnologyLesson("JSS2", 5, "First Term")).toBeUndefined();
  });

  it("includes lesson goals and safe-to-publish pending video slots", () => {
    for (const lesson of digitalTechnologiesJSS23Term1) {
      expect(lesson.outcome.length).toBeGreaterThan(20);
      expect(lesson.objectives.length).toBeGreaterThan(0);
      expect(lesson.teachingPoints.length).toBeGreaterThan(0);
      expect(lesson.activity.instructions.length).toBeGreaterThan(0);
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
