import { afterEach, describe, expect, it, vi } from "vitest";
import { rejectProductionDemoWrite } from "@/app/api/_lib/demoWrites";

const routeMocks = vi.hoisted(() => ({
  getPlatformPublicEnv: vi.fn(() => ({ platformMode: "demo", supabaseConfigured: false })),
  createMcqQuestion: vi.fn(),
}));
vi.mock("@/lib/platform/env", () => ({ getPlatformPublicEnv: routeMocks.getPlatformPublicEnv }));
vi.mock("@/lib/platform/store", () => ({ createMcqQuestion: routeMocks.createMcqQuestion }));
vi.mock("@/app/api/_lib/supabaseAuth", () => ({ requireTutor: vi.fn() }));
import { POST as createQuestion } from "@/app/api/questions/create/route";

describe("production demo-mode write guard", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("rejects mutations in production with a non-cacheable service response", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const response = rejectProductionDemoWrite();

    expect(response?.status).toBe(503);
    expect(response?.headers.get("cache-control")).toBe("no-store");
    await expect(response?.json()).resolves.toEqual({ error: "Demo mode is read-only in production" });
  });

  it("keeps local demo-mode authoring available outside production", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(rejectProductionDemoWrite()).toBeNull();
  });

  it("blocks an anonymous demo-mode question write at the API boundary in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const response = await createQuestion(new Request("https://example.test/api/questions/create", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        subjectSlug: "math", topicSlug: "algebra", lessonNumber: 1,
        questionText: "What is two plus two?", optionAText: "3", optionBText: "4",
        optionCText: "5", optionDText: "6", correctAnswer: "B", explanation: "Two plus two equals four.",
      }),
    }));

    if (!response) throw new Error("Expected the route to return a response");
    expect(response.status).toBe(503);
    expect(routeMocks.createMcqQuestion).not.toHaveBeenCalled();
  });
});
