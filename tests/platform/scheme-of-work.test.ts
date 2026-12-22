import { describe, expect, it } from "vitest";
import { parseSchemeSubtopics } from "@/lib/platform/scheme-of-work";

describe("parseSchemeSubtopics", () => {
  it("splits comma-separated lesson breakdowns into distinct counted subtopics", () => {
    expect(parseSchemeSubtopics("Meaning, scope, relevance in modern society")).toEqual([
      "Meaning",
      "scope",
      "relevance in modern society",
    ]);
  });

  it("uses extracted content items and keeps commas inside parenthetical examples", () => {
    expect(parseSchemeSubtopics("ignored", {
      content_items: ["Meaning of hardware", "Early tools (abacus, Napier’s Bones)", "Generations of computers"],
    })).toEqual([
      "Meaning of hardware",
      "Early tools (abacus, Napier’s Bones)",
      "Generations of computers",
    ]);
  });

  it("normalizes bullet lists and removes empty or duplicate separators", () => {
    expect(parseSchemeSubtopics("• Meaning of digital technology\n• Importance in modern life\n• Meaning of digital technology")).toEqual([
      "Meaning of digital technology",
      "Importance in modern life",
    ]);
  });
});
