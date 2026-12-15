import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const storage = (initial: Record<string, string> = {}) => {
  const values = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => values.set(key, String(value))),
    removeItem: vi.fn((key: string) => values.delete(key)),
  };
};

describe("hosted Bravo dashboard browser transport", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal("location", {
      hash: "",
      search: "",
      href: "https://www.edumaxsolutions.com.ng/bravo-central/dashboard",
    });
    vi.stubGlobal("sessionStorage", storage({ "bravo-registry-staff-token": "tab-scoped-staff-token" }));
    vi.stubGlobal("localStorage", storage({ "bravo-registry-operator": "forged-local-operator" }));
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", {
      status: 200,
      headers: { "content-type": "application/json" },
    })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("uses same-origin dashboard routes and never sends browser-minted operator or workspace identity", async () => {
    const { configure, request } = await import("../../services/bravo-central/dashboard/web/connection.js");
    configure("vendor");
    await request("state", { refresh: true });
    await request("action", { op: "hold", school: "SCH-TEST0001" });

    expect(fetch).toHaveBeenCalledTimes(2);
    const calls = vi.mocked(fetch).mock.calls as unknown as Array<[string, RequestInit]>;
    expect(calls.map(([url]) => url)).toEqual([
      "/bravo-central/api/state",
      "/bravo-central/api/action",
    ]);
    for (const [, init] of calls) {
      expect(init.credentials).toBe("same-origin");
      expect(init.cache).toBe("no-store");
      expect(init.headers).toMatchObject({
        "Content-Type": "application/json",
        Authorization: "Bearer tab-scoped-staff-token",
      });
      expect(init.headers).not.toHaveProperty("X-Bravo-Operator");
      expect(init.headers).not.toHaveProperty("X-Registry-Operator");
      expect(init.headers).not.toHaveProperty("X-Studio-Space");
    }
    expect(localStorage.getItem).not.toHaveBeenCalled();
    expect(localStorage.setItem).not.toHaveBeenCalled();
  });

  it("persists activity in the same tab and clears it with the staff token on sign-out", async () => {
    const connection = await import("../../services/bravo-central/dashboard/web/connection.js");
    connection.setVendorLastActivity(1760000000000);
    expect(connection.readVendorLastActivity()).toBe(1760000000000);
    expect(connection.VENDOR_IDLE_TIMEOUT_MS).toBe(10 * 60 * 1000);

    connection.setVendorCredential("");
    expect(connection.readVendorCredential()).toBe("");
    expect(connection.readVendorLastActivity()).toBe(0);
  });
});
