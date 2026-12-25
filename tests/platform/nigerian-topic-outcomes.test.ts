import { describe, expect, it } from "vitest";
import {
  getNigerianLessonObjective,
  getNigerianLessonObjectiveCount,
  getNigerianTopicOutcome,
  getNigerianTopicOutcomeCount,
} from "@/lib/platform/nigerian-topic-outcomes";

describe("reviewed Nigerian curriculum outcome batch", () => {
  it("provides a complete topic outcome across the six supplied subjects", () => {
    expect(getNigerianTopicOutcomeCount()).toBe(156);
    expect(getNigerianTopicOutcome("nerdc-2025-sss1-biology-cell-structure"))
      .toMatch(/^By the end of this topic, learners should be able to /);
    expect(getNigerianTopicOutcome("nerdc-2025-sss1-english-debate"))
      .toMatch(/spoken or written English/);
    expect(getNigerianTopicOutcome("unknown-topic")).toBeNull();
  });

  it("provides full-sentence objectives for all 417 supplied lesson outlines", () => {
    expect(getNigerianLessonObjectiveCount()).toBe(417);
    expect(getNigerianLessonObjective("nerdc-2025-sss1-biology-lab-safety-rules", 1))
      .toMatch(/^By the end of this lesson, learners should be able to /);
    expect(getNigerianLessonObjective("nerdc-2025-sss1-english-debate", 1))
      .toContain("spoken or written task");
    expect(getNigerianLessonObjective("nerdc-2025-sss1-biology-lab-safety-rules", 0)).toBeNull();
    expect(getNigerianLessonObjective("unknown-topic", 1)).toBeNull();
  });
});
