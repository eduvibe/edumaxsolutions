import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import { createTestDb } from "./helpers";

const holder = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@/lib/bravo/db", () => ({ getBravoDb: () => holder.db }));

import { createStaff } from "@/lib/bravo/staff";
import { GET, POST } from "@/app/api/bravo/registry/[operation]/route";

const secret = "test-operator-secret-that-is-at-least-32-characters";
let db: Awaited<ReturnType<typeof createTestDb>>;
let staffToken = "";
let staffId = "";

beforeAll(async () => {
  process.env.BRAVO_REGISTRY_API_URL = "https://registry.vendor.test/";
  process.env.BRAVO_OPERATOR_SECRET = secret;
  db = await createTestDb();
  holder.db = db;
  const created = await createStaff(db, { name: "Registry Operator", permissions: ["registry_manage"] }, "2026-11-02T00:00:00.000Z");
  staffToken = created.token;
  staffId = created.staff.id;
});

afterAll(async () => {
  await db?.close();
  delete process.env.BRAVO_REGISTRY_API_URL;
  delete process.env.BRAVO_OPERATOR_SECRET;
  vi.unstubAllGlobals();
});

const authReq = (url: string, body: unknown, token = staffToken, extraHeaders: Record<string, string> = {}) =>
  new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}), ...extraHeaders },
    body: JSON.stringify(body),
  });

describe("Bravo vendor auth edge", () => {
  it("authenticates staff and signs the stable staff ID server-side, ignoring browser identity headers", async () => {
    let forwarded: Request | null = null;
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      forwarded = new Request(input, init);
      return Response.json({ tenants: [], now: 1793577600 });
    }));

    const response = await POST(
      authReq("https://www.edumaxsolutions.com.ng/api/bravo/registry/state", {}, staffToken, {
        "x-bravo-operator": "forged.browser.assertion",
        "x-registry-operator": "a".repeat(48),
      }),
      { params: Promise.resolve({ operation: "state" }) },
    );
    expect(response.status).toBe(200);
    expect(forwarded).not.toBeNull();
    const assertion = forwarded!.headers.get("x-bravo-operator") || "";
    const [encoded, at, mac, extra] = assertion.split(".");
    expect(extra).toBeUndefined();
    expect(Buffer.from(encoded, "base64url").toString("utf8")).toBe(staffId);
    expect(Number.isInteger(Number(at))).toBe(true);
    expect(mac).toBe(createHmac("sha256", secret).update(`${encoded}.${at}`).digest("hex"));
    expect(forwarded!.headers.get("x-registry-operator")).toBeNull();
    expect(forwarded!.headers.get("authorization")).toBeNull();
    expect(forwarded!.url).toBe("https://registry.vendor.test/api/state");
    expect(await response.json()).toEqual({ tenants: [], now: 1793577600 });
  });

  it("rejects a valid staff token without registry permission before contacting the vendor", async () => {
    const { token } = await createStaff(db, { name: "Report Reviewer", permissions: ["reports_review"] }, "2026-11-02T00:00:00.000Z");
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    const response = await POST(
      authReq("https://www.edumaxsolutions.com.ng/api/bravo/registry/action", { op: "revoke" }, token),
      { params: Promise.resolve({ operation: "action" }) },
    );
    expect(response.status).toBe(403);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("requires staff authentication and only exposes the non-sensitive app probe anonymously", async () => {
    const fetcher = vi.fn(async () => Response.json({ role: "vendor", hostedIssuer: true }));
    vi.stubGlobal("fetch", fetcher);
    const denied = await POST(
      authReq("https://www.edumaxsolutions.com.ng/api/bravo/registry/state", {}, ""),
      { params: Promise.resolve({ operation: "state" }) },
    );
    expect(denied.status).toBe(401);
    expect(fetcher).not.toHaveBeenCalled();

    const app = await GET(new Request("https://www.edumaxsolutions.com.ng/api/bravo/registry/app"), {
      params: Promise.resolve({ operation: "app" }),
    });
    expect(app.status).toBe(200);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("fails closed on non-HTTPS registry origins and on registry transport failures", async () => {
    process.env.BRAVO_REGISTRY_API_URL = "http://registry.vendor.test/";
    let response = await POST(
      authReq("https://www.edumaxsolutions.com.ng/api/bravo/registry/state", {}, staffToken),
      { params: Promise.resolve({ operation: "state" }) },
    );
    expect(response.status).toBe(503);

    process.env.BRAVO_REGISTRY_API_URL = "https://registry.vendor.test/";
    vi.stubGlobal("fetch", vi.fn(async () => { throw Error("offline"); }));
    response = await POST(
      authReq("https://www.edumaxsolutions.com.ng/api/bravo/registry/state", {}, staffToken),
      { params: Promise.resolve({ operation: "state" }) },
    );
    expect(response.status).toBe(503);
  });
});
