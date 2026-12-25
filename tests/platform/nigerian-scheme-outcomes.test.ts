import { describe, expect, it } from "vitest";
import {
  getNigerianSchemeLearningGoals,
  getNigerianSchemeObjectiveCount,
  getNigerianSchemeOutcomeCount,
} from "@/lib/platform/nigerian-scheme-outcomes";

describe("JSS1 First Term scheme learning goals", () => {
  it("covers 145 instructional scheme topics and 249 complete objectives", () => {
    expect(getNigerianSchemeOutcomeCount()).toBe(145);
    expect(getNigerianSchemeObjectiveCount()).toBe(249);
  });

  it("returns subject-specific outcomes for the matching class, term and sequence", () => {
    const maths = getNigerianSchemeLearningGoals("JSS1", "First Term", "mathematics", 1);
    expect(maths?.outcome).toMatch(/whole numbers/i);
    expect(maths?.objectives[0]).toMatch(/place value/i);

    const french = getNigerianSchemeLearningGoals("JSS1", "First Term", "french", 2);
    expect(french?.objectives[0]).toContain("French exchange");
    expect(getNigerianSchemeLearningGoals("JSS1", "Second Term", "mathematics", 1)).toBeNull();
    expect(getNigerianSchemeLearningGoals("JSS1", "First Term", "mathematics", 5)).toBeNull();
  });
});
