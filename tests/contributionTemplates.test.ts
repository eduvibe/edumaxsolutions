import { describe, expect, it } from "vitest";
import { contributionTypes, formatContribution, printableTemplate } from "../src/lib/platform/contributionTemplates";

describe("contribution templates", () => {
  it("provides printable templates for every resource type", () => {
    for (const type of contributionTypes) {
      expect(printableTemplate(type)).toContain("Learning objectives and outcomes");
      expect(printableTemplate(type)).toContain("Sources and permissions");
    }
  });
  it("formats worksheet sections in order", () => {
    const data = new FormData();
    data.set("draft_instructions", "Complete each task.");
    data.set("draft_questions", "1. Add two fractions.");
    data.set("draft_answers", "1. Three quarters.");
    expect(formatContribution("worksheet", data)).toContain("Learner instructions\nComplete each task.");
    expect(formatContribution("worksheet", data)).toContain("Answer guide\n1. Three quarters.");
  });
});
