import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createPublicKey } from "node:crypto";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { createTestDb } from "./helpers";

const harness = vi.hoisted(() => ({
  libsql: null as unknown,
  staffDb: null as unknown,
}));

// Exercise the production adapter and route without a hosted Turso credential. The fake is a real
// SQLite database shared across client instances, so records survive each withRegistry() call and
// the mutex/store SQL is executed rather than mocked away.
vi.mock("@libsql/client", () => ({
  createClient: () => {
    const db = harness.libsql as DatabaseSync;
    const execute = async (query: string | { sql: string; args?: unknown[] }) => {
      const sql = typeof query === "string" ? query : query.sql;
      const args = (typeof query === "string" ? [] : query.args || []) as SQLInputValue[];
      if (/^\s*(SELECT|PRAGMA)\b/i.test(sql)) {
        return { rows: db.prepare(sql).all(...args), rowsAffected: 0 };
      }
      const result = db.prepare(sql).run(...args);
      return { rows: [], rowsAffected: Number(result.changes) };
    };
    return {
      execute,
      executeMultiple: async (sql: string) => { db.exec(sql); },
      batch: async (statements: Array<string | { sql: string; args?: unknown[] }>) => {
        db.exec("BEGIN IMMEDIATE");
        try {
          const results = [];
          for (const statement of statements) results.push(await execute(statement));
          db.exec("COMMIT");
          return results;
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
      },
      close: () => {},
    };
  },
}));
vi.mock("@/lib/bravo/db", () => ({ getBravoDb: () => harness.staffDb }));

import { GET, POST } from "@/app/api/bravo/registry/[operation]/route";
import { withRegistry, registrySigningPair } from "@/lib/bravo/registry-runtime";
import { createStaff } from "@/lib/bravo/staff";
import { verifyLease } from "../../services/bravo-central/licensing/src/core.mjs";

const envNames = [
  "BRAVO_TURSO_URL",
  "BRAVO_TURSO_TOKEN",
  "BRAVO_OPERATOR_SECRET",
  "BRAVO_REGISTRY_SIGNING_KEY",
  "BRAVO_REGISTRY_BILLING_KEY",
  "BRAVO_RELEASE_OPERATORS",
  "VERCEL_ENV",
] as const;
const savedEnv = new Map<string, string | undefined>();
let staffDb: Awaited<ReturnType<typeof createTestDb>>;
let staffToken = "";
let publicKey: ReturnType<typeof createPublicKey>;

const action = async (body: unknown, token = staffToken) => POST(
  new Request("https://edumax.example/api/bravo/registry/action", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  }),
  { params: Promise.resolve({ operation: "action" }) },
);

const state = async (token = staffToken) => POST(
  new Request("https://edumax.example/api/bravo/registry/state", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: "{}",
  }),
  { params: Promise.resolve({ operation: "state" }) },
);

beforeAll(async () => {
  for (const name of envNames) savedEnv.set(name, process.env[name]);
  process.env.BRAVO_TURSO_URL = "libsql://test-only.invalid";
  process.env.BRAVO_TURSO_TOKEN = "test-only-token-with-sufficient-length";
  process.env.BRAVO_OPERATOR_SECRET = "test-only-operator-secret-with-more-than-thirty-two-characters";
  process.env.VERCEL_ENV = "preview";
  delete process.env.BRAVO_REGISTRY_SIGNING_KEY;
  delete process.env.BRAVO_REGISTRY_BILLING_KEY;
  delete process.env.BRAVO_RELEASE_OPERATORS;

  harness.libsql = new DatabaseSync(":memory:");
  staffDb = await createTestDb();
  harness.staffDb = staffDb;
  const created = await createStaff(
    staffDb,
    { name: "Registry E2E Operator", permissions: ["registry_manage"] },
    "2026-11-02T00:00:00.000Z",
  );
  staffToken = created.token;
  publicKey = createPublicKey(registrySigningPair().publicPem);
});

afterAll(async () => {
  await staffDb?.close();
  (harness.libsql as DatabaseSync | null)?.close();
  for (const name of envNames) {
    const value = savedEnv.get(name);
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

describe("same-origin Bravo route over the real registry runtime adapter", () => {
  it("keeps dashboard state, school activation, holds and revocation on one durable store", async () => {
    const school = "SCH-ROUTEFLOW01";
    const server = "DEVSRV-ROUTE-FLOW";
    const credential = "route-flow-registration-secret-0123456789";
    const now = Math.floor(Date.now() / 1000);

    const app = await GET(new Request("https://edumax.example/api/bravo/registry/app"), {
      params: Promise.resolve({ operation: "app" }),
    });
    expect(app.status).toBe(200);
    expect(await app.json()).toMatchObject({ role: "vendor", hostedIssuer: true, store: "libsql" });

    const unauthenticated = await state("");
    expect(unauthenticated.status).toBe(401);

    // The authenticated dashboard route issues a signed key into the real registry. The data is
    // persisted to the shared SQLite test database through the production LibsqlStore adapter.
    const issuedResponse = await action({
      op: "register",
      product: school,
      name: "Route Integration School",
      plan: "termly",
      start: now,
      seats: 12,
    });
    expect(issuedResponse.status, await issuedResponse.clone().text()).toBe(200);
    const issued = await issuedResponse.json();
    expect(issued.key).toMatch(/^BRAVO-A1-/);

    // Exercise the same registry API used by a school-server request, across a fresh adapter
    // instance, and verify the exact signed lease against the registry's configured public key.
    const enrolled = await withRegistry(({ reg }) => reg.internal("enrol", {
      school,
      server,
      credential,
      key: issued.key,
    }));
    const lease = verifyLease(enrolled.envelope, publicKey, { id: school, server, floor: 0 }, now);
    expect(lease.status).toBe("active");
    expect(lease.seats).toBe(12);

    const dashboardState = await state();
    expect(dashboardState.status).toBe(200);
    const schoolRecord = (await dashboardState.json()).tenants.find((row: { id: string }) => row.id === school);
    expect(schoolRecord).toMatchObject({ status: "active", server, seats: 12, registered: true });

    const heldResponse = await action({ op: "hold", school, reason: "Integration hold" });
    expect(heldResponse.status).toBe(200);
    const held = await withRegistry(({ reg }) => reg.internal("refresh", { school, server, credential }));
    const heldLease = verifyLease(held.envelope, publicKey, {
      id: school, server, floor: lease.revision,
    }, now);
    expect(heldLease.status).toBe("expired");
    expect(heldLease.holdSince).toBe(now);
    const heldState = await state();
    expect((await heldState.json()).tenants.find((row: { id: string }) => row.id === school).status).toBe("held");

    expect((await action({ op: "resume", school })).status).toBe(200);
    const resumed = await withRegistry(({ reg }) => reg.internal("refresh", { school, server, credential }));
    const resumedLease = verifyLease(resumed.envelope, publicKey, {
      id: school, server, floor: heldLease.revision,
    }, now);
    expect(resumedLease.status).toBe("active");
    expect(resumedLease.holdFrom).toBe(now);

    expect((await action({ op: "revoke", school })).status).toBe(200);
    const revoked = await withRegistry(({ reg }) => reg.internal("refresh", { school, server, credential }));
    expect(verifyLease(revoked.envelope, publicKey, {
      id: school, server, floor: resumedLease.revision,
    }, now).status).toBe("revoked");
    const revokedState = await state();
    expect((await revokedState.json()).tenants.find((row: { id: string }) => row.id === school).status).toBe("revoked");
  });
});
