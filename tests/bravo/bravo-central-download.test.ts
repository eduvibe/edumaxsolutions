import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("Bravo Central public Windows download", () => {
  it("redirects to the latest configured GitHub release asset", async () => {
    vi.stubEnv("BRAVO_CENTRAL_GITHUB_REPOSITORY", "eduvibe/bravo-central");
    vi.stubEnv("BRAVO_CENTRAL_GITHUB_ASSET", "BravoCentral.exe");
    const { GET } = await import("@/app/bravo-central/download/route");
    const response = await GET();
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(
      "https://github.com/eduvibe/bravo-central/releases/latest/download/BravoCentral.exe",
    );
  });

  it("fails closed when the repository has not been configured", async () => {
    vi.stubEnv("BRAVO_CENTRAL_GITHUB_REPOSITORY", "");
    const { GET } = await import("@/app/bravo-central/download/route");
    const response = await GET();
    expect(response.status).toBe(503);
    expect((await response.json()).error).toBe("download_not_available");
  });
});
