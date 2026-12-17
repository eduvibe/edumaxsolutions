import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createTestDb } from "./helpers";

const runtime = vi.hoisted(() => ({
  assertionFor: "",
  receivedOperator: "",
  receivedWorkspace: "",
  lastAction: null as unknown,
  durable: true,
  drainCalls: 0,
}));
const holder = vi.hoisted(() => ({ db: null as unknown }));
const github = vi.hoisted(() => ({
  latest: { version: "1.4.2", bytes: 123456, sha256: "a".repeat(64), url: "https://github.com/eduvibe/bravo-central/releases/download/v1.4.2/BravoCentral.exe", notes: "Release test." },
}));
vi.mock("@/lib/bravo/db", () => ({ getBravoDb: () => holder.db }));
vi.mock("@/lib/bravo/github-release", () => ({
  githubReleaseConfig: () => ({ enabled: true, repository: "eduvibe/bravo-central", assetName: "BravoCentral.exe" }),
  fetchLatestBravoRelease: async () => github.latest,
}));
vi.mock("@/lib/bravo/registry-runtime", () => ({
  makeRegistryAssertion: (staffId: string) => { runtime.assertionFor = staffId; return `signed:${staffId}`; },
  registryOperator: (assertion: string) => {
    if (!assertion.startsWith("signed:")) throw Object.assign(Error("Not a signed operator assertion."), { status: 403 });
    return `operator:${assertion.slice(7)}`;
  },
  registryWorkspace: (operator: string) => `space:${operator}`,
  withRegistry: async (work: (ctx: { reg: unknown }) => unknown) => work({
    reg: {
      mergeWorkspace: () => 0,
      list: (space: string, operator: string) => {
        runtime.receivedWorkspace = space;
        runtime.receivedOperator = operator;
        return [{ id: "tenant-1" }];
      },
      action: (space: string, body: unknown, operator: string) => {
        runtime.receivedWorkspace = space;
        runtime.receivedOperator = operator;
        runtime.lastAction = body;
        return { ok: true };
      },
      settled: async () => {},
      health: () => ({ ok: runtime.durable }),
      billing: { drain: async () => { runtime.drainCalls += 1; } },
    },
  }),
}));

import { createStaff } from "@/lib/bravo/staff";
import { GET, POST } from "@/app/api/bravo/registry/[operation]/route";
import { GET as drainGET } from "@/app/api/cron/bravo-billing-drain/route";

let db: Awaited<ReturnType<typeof createTestDb>>;
let staffToken = "";
let staffId = "";

beforeAll(async () => {
  process.env.BRAVO_OPERATOR_SECRET = "test-operator-secret-that-is-at-least-32-characters";
  db = await createTestDb();
  holder.db = db;
  const created = await createStaff(db, { name: "Registry Operator", permissions: ["registry_manage"] }, "2026-11-02T00:00:00.000Z");
  staffToken = created.token;
  staffId = created.staff.id;
});

afterAll(async () => {
  await db?.close();
  delete process.env.BRAVO_OPERATOR_SECRET;
});

const authReq = (url: string, body: unknown, token = staffToken, extraHeaders: Record<string, string> = {}) =>
  new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}), ...extraHeaders },
    body: JSON.stringify(body),
  });

describe("Bravo same-origin registry edge", () => {
  it("authenticates staff and scopes registry operations to the server-derived staff identity", async () => {
    runtime.assertionFor = "";
    const response = await POST(
      authReq("https://www.edumaxsolutions.com.ng/api/bravo/registry/state", {}, staffToken, {
        "x-bravo-operator": "forged.browser.assertion",
        "x-registry-operator": "a".repeat(48),
      }),
      { params: Promise.resolve({ operation: "state" }) },
    );
    expect(response.status).toBe(200);
    expect(runtime.assertionFor).toBe(staffId);
    expect(runtime.receivedOperator).toBe(`operator:${staffId}`);
    expect(runtime.receivedWorkspace).toBe("space:hosted-staff-registry");
    expect(await response.json()).toEqual({ tenants: [{ id: "tenant-1" }], now: expect.any(Number) });
  });

  it("keeps one staff identity stable across sessions and gives different staff distinct audit actors in one workspace", async () => {
    const firstState = await POST(
      authReq("https://www.edumaxsolutions.com.ng/api/bravo/registry/state", {}, staffToken),
      { params: Promise.resolve({ operation: "state" }) },
    );
    expect(firstState.status).toBe(200);
    const firstActor = runtime.receivedOperator;
    const firstWorkspace = runtime.receivedWorkspace;

    const second = await createStaff(db, { name: "Second Registry Operator", permissions: ["registry_manage"] }, "2026-11-02T00:00:00.000Z");
    const secondState = await POST(
      authReq("https://www.edumaxsolutions.com.ng/api/bravo/registry/state", {}, second.token),
      { params: Promise.resolve({ operation: "state" }) },
    );
    expect(secondState.status).toBe(200);
    const secondActor = runtime.receivedOperator;
    expect(secondActor).toBe(`operator:${second.staff.id}`);
    expect(secondActor).not.toBe(firstActor);
    expect(runtime.receivedWorkspace).toBe(firstWorkspace);
    expect(firstWorkspace).toBe("space:hosted-staff-registry");

    for (const token of [staffToken, second.token]) {
      const acted = await POST(
        authReq("https://www.edumaxsolutions.com.ng/api/bravo/registry/action", { op: "hold", school: "SCH-AUDIT0001", why: "audit attribution test" }, token),
        { params: Promise.resolve({ operation: "action" }) },
      );
      expect(acted.status).toBe(200);
      expect(runtime.receivedWorkspace).toBe(firstWorkspace);
      expect(runtime.receivedOperator).toBe(token === staffToken ? firstActor : secondActor);
    }

    const sameStaffAgain = await POST(
      authReq("https://www.edumaxsolutions.com.ng/api/bravo/registry/state", {}, staffToken),
      { params: Promise.resolve({ operation: "state" }) },
    );
    expect(sameStaffAgain.status).toBe(200);
    expect(runtime.receivedOperator).toBe(firstActor);
    expect(runtime.receivedWorkspace).toBe(firstWorkspace);
  });

  it("fetches latest GitHub metadata server-side and publishes only as an allowlisted operator", async () => {
    const previous = process.env.BRAVO_RELEASE_OPERATORS;
    process.env.BRAVO_RELEASE_OPERATORS = `operator:${staffId}`;
    runtime.lastAction = null;
    try {
      const response = await POST(
        authReq("https://www.edumaxsolutions.com.ng/api/bravo/registry/action", { op: "syncGithubRelease" }),
        { params: Promise.resolve({ operation: "action" }) },
      );
      expect(response.status).toBe(200);
      expect(runtime.lastAction).toEqual({ op: "publishRelease", ...github.latest });
      expect(await response.json()).toMatchObject({ source: "github", unchanged: false });
    } finally {
      if (previous === undefined) delete process.env.BRAVO_RELEASE_OPERATORS;
      else process.env.BRAVO_RELEASE_OPERATORS = previous;
    }
  });

  it("passes authorized action bodies through to registry and rejects staff without registry permission", async () => {
    const action = { op: "revoke", tenantId: "tenant-1" };
    const accepted = await POST(
      authReq("https://www.edumaxsolutions.com.ng/api/bravo/registry/action", action),
      { params: Promise.resolve({ operation: "action" }) },
    );
    expect(accepted.status).toBe(200);
    expect(runtime.lastAction).toEqual(action);

    const { token } = await createStaff(db, { name: "Report Reviewer", permissions: ["reports_review"] }, "2026-11-02T00:00:00.000Z");
    const denied = await POST(
      authReq("https://www.edumaxsolutions.com.ng/api/bravo/registry/action", action, token),
      { params: Promise.resolve({ operation: "action" }) },
    );
    expect(denied.status).toBe(403);
  });

  it("protects the optional billing drain with the app-owned Cron secret", async () => {
    const previous = process.env.CRON_SECRET;
    process.env.CRON_SECRET = "cron-test-secret-with-more-than-32-characters";
    runtime.drainCalls = 0;
    try {
      const denied = await drainGET(new Request("https://www.edumaxsolutions.com.ng/api/cron/bravo-billing-drain"));
      expect(denied.status).toBe(403);

      const accepted = await drainGET(new Request("https://www.edumaxsolutions.com.ng/api/cron/bravo-billing-drain", {
        headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
      }));
      expect(accepted.status).toBe(200);
      expect(await accepted.json()).toEqual({ drained: true });
      expect(runtime.drainCalls).toBe(1);
    } finally {
      if (previous === undefined) delete process.env.CRON_SECRET;
      else process.env.CRON_SECRET = previous;
    }
  });

  it("keeps the anonymous health probe local and fails closed on undurable writes", async () => {
    const app = await GET(new Request("https://www.edumaxsolutions.com.ng/api/bravo/registry/app"), {
      params: Promise.resolve({ operation: "app" }),
    });
    expect(app.status).toBe(200);
    expect(await app.json()).toEqual({ role: "vendor", hostedIssuer: true, store: "libsql", githubReleaseSync: true });

    runtime.durable = false;
    const response = await POST(
      authReq("https://www.edumaxsolutions.com.ng/api/bravo/registry/action", { op: "revoke" }),
      { params: Promise.resolve({ operation: "action" }) },
    );
    expect(response.status).toBe(503);
    runtime.durable = true;
  });
});
