import { describe, expect, it } from "vitest";
import { nigerianSchemeSubjects } from "@/lib/platform/nigerian-scheme-subjects";

describe("offline Nigerian senior-secondary subject catalog", () => {
  it("lists the supplied Nigerian subjects rather than the demo/Oak placeholder catalog", () => {
    const senior = nigerianSchemeSubjects.filter((subject) => subject.keyStages.includes("SSS"));
    const names = senior.map((subject) => subject.name);
    expect(names).toContain("Digital Technologies");
    expect(names).toContain("Citizenship and Heritage Studies");
    expect(names).toContain("Computer Hardware and GSM Repairs");
    expect(names).not.toContain("Computing");
    expect(names).toContain("Nigerian History");
    expect(senior.length).toBeGreaterThan(20);
  });

  it("includes JSS Digital Technologies from the supplied Nigerian scheme", () => {
    const digital = nigerianSchemeSubjects.find((subject) => subject.id === "ng-jss-digital-technologies");
    expect(digital?.name).toBe("Digital Technologies");
    expect(digital?.availableClassLevels).toEqual(["JSS1", "JSS2", "JSS3"]);
  });

  it("limits trade subjects to the class levels present in the supplied scheme rows", () => {
    const hardware = nigerianSchemeSubjects.find((subject) => subject.id === "ng-ss-computer-repairs");
    expect(hardware?.availableClassLevels).toEqual(["SS2", "SS3"]);
    const digital = nigerianSchemeSubjects.find((subject) => subject.id === "ng-ss-digital-technologies");
    expect(digital?.availableClassLevels).toEqual(["SS1", "SS2", "SS3"]);
  });
});
