import { describe, expect, it } from "vitest";
import { getConsolePath } from "@/lib/bravo/consolePath";
import { getRegistryDashboardPath } from "@/lib/bravo/registryDashboardPath";

describe("getConsolePath", () => {
  it("defaults to /learning/centre/7f2k9", () => {
    expect(getConsolePath({})).toBe("/learning/centre/7f2k9");
  });
  it("honours BRAVO_CONSOLE_PATH, including paths outside /learning", () => {
    expect(getConsolePath({ BRAVO_CONSOLE_PATH: "/papers" })).toBe("/papers");
    expect(getConsolePath({ BRAVO_CONSOLE_PATH: "/a/b/c/" })).toBe("/a/b/c");
  });
  it("falls back to the default for invalid values", () => {
    expect(getConsolePath({ BRAVO_CONSOLE_PATH: "papers" })).toBe("/learning/centre/7f2k9");
    expect(getConsolePath({ BRAVO_CONSOLE_PATH: "  " })).toBe("/learning/centre/7f2k9");
  });
});

describe("getRegistryDashboardPath", () => {
  it("has a distinct default entry from the Edumax staff console", () => {
    const env = {};
    expect(getRegistryDashboardPath(env)).toBe("/bravo-central/dashboard");
    expect(getRegistryDashboardPath(env)).not.toBe(getConsolePath(env));
  });
  it("honours its own environment setting without changing the Edumax console path", () => {
    const env = {
      BRAVO_CONSOLE_PATH: "/learning/centre/private",
      BRAVO_REGISTRY_DASHBOARD_PATH: "/registry-ops",
    };
    expect(getConsolePath(env)).toBe("/learning/centre/private");
    expect(getRegistryDashboardPath(env)).toBe("/registry-ops");
  });
});
