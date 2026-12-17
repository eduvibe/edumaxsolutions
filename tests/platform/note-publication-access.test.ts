import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  client: { from: vi.fn() },
  query: { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn() },
}));

vi.mock("@/lib/platform/env", () => ({
  getPlatformPublicEnv: () => ({ platformMode: "supabase", supabaseConfigured: true }),
}));
vi.mock("@/lib/platform/supabase", () => ({ getSupabaseServerClient: () => mocks.client }));

import { getNoteById } from "@/lib/platform/store";

describe("public note lookup authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.client.from.mockReturnValue(mocks.query);
    mocks.query.select.mockReturnValue(mocks.query);
    mocks.query.eq.mockReturnValue(mocks.query);
    mocks.query.maybeSingle.mockResolvedValue({ data: null, error: null });
  });

  it("filters by publication status before returning a note by ID", async () => {
    await expect(getNoteById("unpublished-note-id")).resolves.toBeUndefined();
    expect(mocks.client.from).toHaveBeenCalledWith("notes");
    expect(mocks.query.eq).toHaveBeenNthCalledWith(1, "id", "unpublished-note-id");
    expect(mocks.query.eq).toHaveBeenNthCalledWith(2, "published", true);
  });
});
