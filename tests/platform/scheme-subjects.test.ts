import { describe, expect, it } from "vitest";
import {
  canonicalizeSchemeSubject,
  canonicalSchemeSubjectSlug,
  schemeSubjectSlugCandidates,
} from "@/lib/platform/scheme-subjects";

describe("scheme subject labels and aliases", () => {
  it("maps the agriculture catalog slug to the imported Agricultural Science slug", () => {
    expect(canonicalizeSchemeSubject("agricultural-science", "AGRICULTURAL SCIENCE")).toEqual({
      slug: "agriculture",
      name: "Agriculture",
    });
    expect(schemeSubjectSlugCandidates("agriculture")).toContain("agricultural-science");
  });

  it("maps source variants to one stable subject slug and label", () => {
    expect(canonicalizeSchemeSubject("catering-and-craft-practice", "CATERING AND CRAFT PRACTICE")).toEqual({
      slug: "catering-craft",
      name: "Catering Craft",
    });
    expect(canonicalSchemeSubjectSlug("catering-craft")).toBe("catering-craft");
    expect(schemeSubjectSlugCandidates("catering-craft")).toContain("catering-and-craft-practice");
  });

  it("normalizes inconsistent source capitalization while preserving acronyms", () => {
    expect(canonicalizeSchemeSubject("islamic-religious-studies-irs", "ISLAMIC RELIGIOUS STUDIES (IRS)").name)
      .toBe("Islamic Religious Studies");
    expect(canonicalizeSchemeSubject("english-language", "ENGLISH LANGUAGE").name).toBe("English Language");
  });
});
