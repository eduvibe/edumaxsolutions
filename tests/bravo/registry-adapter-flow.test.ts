import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createHmac, createPublicKey } from "node:crypto";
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
import { GET as licenseGET, POST as licensePOST } from "@/app/license/[operation]/route";
import { POST as publicKeyPOST } from "@/app/license/public-key/route";
import { POST as renewalPaystackPOST } from "@/app/payments/paystack/route";
import { POST as sharedPaystackPOST } from "@/app/api/webhooks/paystack/route";
import { GET as centralGET } from "@/app/bravo-central/api/[operation]/route";
import { withRegistry, registrySigningPair } from "@/lib/bravo/registry-runtime";
import { PRODUCT } from "../../services/bravo-central/licensing/shared/product.mjs";
import { createStaff } from "@/lib/bravo/staff";
import { verifyLease } from "../../services/bravo-central/licensing/src/core.mjs";

const envNames = [
  "BRAVO_TURSO_URL",
  "BRAVO_TURSO_TOKEN",
  "BRAVO_OPERATOR_SECRET",
  "BRAVO_REGISTRY_SIGNING_KEY",
  "BRAVO_PAYSTACK_SECRET",
  "BRAVO_BILLING_ENV",
  "BRAVO_BILLING_TERMLY_KOBO",
  "BRAVO_RELEASE_OPERATORS",
  "VERCEL_ENV",
] as const;
const savedEnv = new Map<string, string | undefined>();
let staffDb: Awaited<ReturnType<typeof createTestDb>>;
let staffToken = "";
let unprivilegedToken = "";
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
  process.env.BRAVO_PAYSTACK_SECRET = "sk_test_testsecretforregistryrenewal";
  process.env.BRAVO_BILLING_ENV = "test";
  process.env.BRAVO_BILLING_TERMLY_KOBO = "2500000";
  process.env.VERCEL_ENV = "preview";
  delete process.env.BRAVO_REGISTRY_SIGNING_KEY;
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
  const unprivileged = await createStaff(
    staffDb,
    { name: "Unprivileged Staff", permissions: ["reports_review"] },
    "2026-11-02T00:00:00.000Z",
  );
  unprivilegedToken = unprivileged.token;
  publicKey = createPublicKey(registrySigningPair().publicPem);
  // Initialize the test billing realm before any test schools are added to the shared fixture DB.
  await withRegistry(({ reg }) => reg.list("billing-realm-test", "test"));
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
  it("matches the documented licensing and webhook refusal probes locally", async () => {
    const bodyRequest = (url: string, body: string, headers: Record<string, string> = {}) => new Request(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body,
    });
    const enrol = (req: Request) => licensePOST(req, { params: Promise.resolve({ operation: "enrol" }) });

    const publicKeyMethod = await publicKeyPOST();
    expect(publicKeyMethod.status).toBe(404);
    expect(await publicKeyMethod.json()).toEqual({ error: "Not a licensing operation." });

    const unknownSchool = await enrol(bodyRequest("https://www.edumaxsolutions.com.ng/license/enrol", "{}"));
    expect(unknownSchool.status).toBe(404);
    expect(await unknownSchool.json()).toEqual({ error: "Unknown school registration." });

    const browserOrigin = await enrol(bodyRequest("https://www.edumaxsolutions.com.ng/license/enrol", "{}", { origin: "https://www.edumaxsolutions.com.ng" }));
    expect(browserOrigin.status).toBe(404);
    expect(await browserOrigin.json()).toEqual({ error: "Not a licensing operation." });

    const badSignature = await renewalPaystackPOST(bodyRequest("https://www.edumaxsolutions.com.ng/payments/paystack", "{}"));
    expect(badSignature.status).toBe(403);
    expect(await badSignature.json()).toEqual({ received: false });

    const plainText = await licensePOST(new Request("https://www.edumaxsolutions.com.ng/license/enrol", {
      method: "POST", headers: { "content-type": "text/plain" }, body: "{}",
    }), { params: Promise.resolve({ operation: "enrol" }) });
    expect(plainText.status).toBe(415);
    expect(await plainText.json()).toEqual({ error: "Expected a JSON action." });

    const oversized = await licensePOST(bodyRequest(
      "https://www.edumaxsolutions.com.ng/license/claim",
      JSON.stringify({ name: "x".repeat(5_000) }),
    ), { params: Promise.resolve({ operation: "claim" }) });
    expect(oversized.status).toBe(413);
    expect(await oversized.json()).toEqual({ error: "Document exceeds the size limit." });

    const releaseKeyDenied = await licensePOST(bodyRequest("https://www.edumaxsolutions.com.ng/license/release-key", "{}"), {
      params: Promise.resolve({ operation: "release-key" }),
    });
    expect(releaseKeyDenied.status).toBe(403);
    expect(await releaseKeyDenied.json()).toEqual({ error: "Registration not recognized." });

    const getEnrol = await licenseGET();
    expect(getEnrol.status).toBe(404);
    expect(await getEnrol.json()).toEqual({ error: "Not a licensing operation." });
    const getReleaseKey = await licenseGET();
    expect(getReleaseKey.status).toBe(404);
    expect(await getReleaseKey.json()).toEqual({ error: "Not a licensing operation." });
    const getState = await centralGET(new Request("https://www.edumaxsolutions.com.ng/bravo-central/api/state"), {
      params: Promise.resolve({ operation: "state" }),
    });
    expect(getState.status).toBe(405);
    expect(await getState.json()).toEqual({ error: "Use POST for registry operations." });
  });

  it("exposes aggregate bootstrap counts only to authorized staff", async () => {
    const setup = await action({
      op: "register",
      product: "SCH-ABC12345",
      name: "Bootstrap Count School",
      plan: "termly",
      start: Math.floor(Date.now() / 1000),
    });
    expect(setup.status, await setup.clone().text()).toBe(200);

    const bootstrap = (token?: string) => centralGET(new Request("https://edumax.example/bravo-central/api/app", {
      headers: token ? { authorization: `Bearer ${token}` } : {},
    }), { params: Promise.resolve({ operation: "app" }) });

    const anonymous = await bootstrap();
    expect(anonymous.status).toBe(200);
    expect(await anonymous.json()).toMatchObject({ registered: null, visibleToYou: null });

    const authorized = await bootstrap(staffToken);
    expect(authorized.status).toBe(200);
    expect(authorized.headers.get("cache-control")).toContain("no-store");
    expect(authorized.headers.get("x-robots-tag")).toBe("noindex, nofollow, noarchive");
    expect(authorized.headers.get("x-content-type-options")).toBe("nosniff");
    expect(authorized.headers.get("content-security-policy")).toContain("default-src 'self'");
    expect(await authorized.json()).toMatchObject({ registered: 1, visibleToYou: 1 });

    const invalid = await bootstrap("invalid-token");
    expect(invalid.status).toBe(200);
    expect(await invalid.json()).toMatchObject({ registered: null, visibleToYou: null });

    const unprivileged = await bootstrap(unprivilegedToken);
    expect(unprivileged.status).toBe(200);
    expect(await unprivileged.json()).toMatchObject({ registered: null, visibleToYou: null });
  });

  it("releases the same sealed renewal key across fresh request directories until expiry or redemption", async () => {
    const school = "SCH-RELEASEFLOW1";
    const server = "DEVSRV-RELEASE-FLOW";
    const credential = "release-flow-registration-credential-0123456789";
    const now = Math.floor(Date.now() / 1000);
    const issuedResponse = await action({
      op: "register",
      product: school,
      name: "Release Key Integration School",
      plan: "termly",
      start: now - 110 * 86400,
    });
    expect(issuedResponse.status, await issuedResponse.clone().text()).toBe(200);
    const issued = await issuedResponse.json();
    await withRegistry(({ reg }) => reg.internal("enrol", { school, server, credential, key: issued.key }));

    const requested = await licensePOST(new Request("https://www.edumaxsolutions.com.ng/license/renewal-request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ school, server, credential, plan: "yearly", previous: null }),
    }), { params: Promise.resolve({ operation: "renewal-request" }) });
    expect(requested.status, await requested.clone().text()).toBe(200);
    const renewal = (await requested.json()).envelope;
    expect(renewal).toBeTruthy();
    const renewalId = await withRegistry(({ reg }) => reg.everyTenant().find((record: { id: string; renewal?: { id?: string } }) => record.id === school)?.renewal?.id);
    expect(renewalId).toMatch(/^REN-/);
    const issuedKeyResponse = await action({ op: "issueRenewal", school, request: renewalId });
    expect(issuedKeyResponse.status, await issuedKeyResponse.clone().text()).toBe(200);
    const issuedKey = (await issuedKeyResponse.json()).key;
    expect(issuedKey).toMatch(/^BRAVO-R-/);

    const makeReleaseRequest = (body: unknown) => licensePOST(new Request("https://www.edumaxsolutions.com.ng/license/release-key", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }), { params: Promise.resolve({ operation: "release-key" }) });
    const missing = await makeReleaseRequest({});
    expect(missing.status).toBe(403);
    expect(await missing.json()).toEqual({ error: "Registration not recognized." });
    const get = await licenseGET();
    expect(get.status).toBe(404);
    expect(await get.json()).toEqual({ error: "Not a licensing operation." });
    const wrongCredential = await makeReleaseRequest({ school, server, credential: "wrong-registration-credential" });
    expect(wrongCredential.status).toBe(403);
    expect(await wrongCredential.json()).toEqual({ error: "Registration not recognized." });

    const readable = await makeReleaseRequest({ school, server, credential });
    expect(readable.status, await readable.clone().text()).toBe(200);
    const recovered = await readable.json();
    expect(recovered).toMatchObject({ key: issuedKey, plan: "yearly", request: renewalId });
    expect(recovered.redeemBy).toBeGreaterThan(now);

    // Each route call creates a fresh os.tmpdir()/bravo-central-registry-* directory and
    // reconstructs the registry. This models a cold invocation: the sealed DB record must
    // remain decryptable from the stable signing-key-derived outbox key, without local files.
    const afterFreshRegistry = await makeReleaseRequest({ school, server, credential });
    expect(afterFreshRegistry.status, await afterFreshRegistry.clone().text()).toBe(200);
    expect(await afterFreshRegistry.json()).toEqual(recovered);

    const consumed = await licensePOST(new Request("https://www.edumaxsolutions.com.ng/license/activate-renewal", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ school, server, credential, key: issuedKey }),
    }), { params: Promise.resolve({ operation: "activate-renewal" }) });
    expect(consumed.status, await consumed.clone().text()).toBe(200);
    const afterRedeem = await makeReleaseRequest({ school, server, credential });
    expect(afterRedeem.status).toBe(200);
    expect(await afterRedeem.json()).toBeNull();
  });

  it("routes an installed server's renewal through Paystack and commits its grant to the registry", async () => {
    const secret = process.env.BRAVO_PAYSTACK_SECRET!;
    const transactions = new Map<string, Record<string, unknown>>();
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/transaction/initialize")) {
        const request = JSON.parse(String(init?.body)) as Record<string, unknown>;
        transactions.set(String(request.reference), request);
        return new Response(JSON.stringify({
          status: true,
          data: { reference: request.reference, authorization_url: `https://checkout.paystack.com/${request.reference}` },
        }), { status: 200, headers: { "content-type": "application/json" } });
      }
      const reference = decodeURIComponent(url.split("/transaction/verify/")[1] || "");
      const request = transactions.get(reference);
      if (!request) return new Response(JSON.stringify({ status: false }), { status: 404 });
      return new Response(JSON.stringify({
        status: true,
        data: {
          status: "success",
          reference,
          currency: request.currency,
          amount: request.amount,
          domain: "test",
          id: 932144,
          metadata: request.metadata,
        },
      }), { status: 200, headers: { "content-type": "application/json" } });
    }));

    const school = "SCH-VERCELBILL01";
    const server = "DEVSRV-VERCEL-BILLING";
    const credential = "vercel-billing-registration-credential-012345";
    const postLicense = (operation: string, body: unknown) => licensePOST(
      new Request(`https://www.edumaxsolutions.com.ng/license/${operation}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
      { params: Promise.resolve({ operation }) },
    );

    try {
      const browserAttempt = await licensePOST(new Request("https://www.edumaxsolutions.com.ng/license/claim", {
        method: "POST",
        headers: { "content-type": "application/json", origin: "https://attacker.example" },
        body: JSON.stringify({ product: school, server, credential, name: "Spoofed" }),
      }), { params: Promise.resolve({ operation: "claim" }) });
      expect(browserAttempt.status).toBe(404);
      const unknownOperation = await licensePOST(new Request("https://www.edumaxsolutions.com.ng/license/operator-action", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      }), { params: Promise.resolve({ operation: "operator-action" }) });
      expect(unknownOperation.status).toBe(404);

      const claimed = await postLicense("claim", {
        product: school, server, credential, name: "Vercel Billing Test School", plan: "termly",
      });
      expect(claimed.status, await claimed.clone().text()).toBe(200);
      const claimedBody = await claimed.json();
      const initialLease = verifyLease(claimedBody.envelope, publicKey, { id: school, server, floor: 0 });

      const checkout = await postLicense("billing-start", {
        product: PRODUCT,
        school,
        server,
        credential,
        method: "online",
        plan: "termly",
        contact: "bursar@example.test",
        channel: "email",
        amount: 2_500_000,
        currency: "NGN",
        previous: null,
      });
      expect(checkout.status, await checkout.clone().text()).toBe(200);
      const checkoutBody = await checkout.json();
      expect(checkoutBody.checkout).toMatch(/^https:\/\/checkout\.paystack\.com\//);
      const reference = checkoutBody.order as string;

      const raw = JSON.stringify({ event: "charge.success", data: { reference } });
      const invalidWebhook = await sharedPaystackPOST(new Request("https://www.edumaxsolutions.com.ng/api/webhooks/paystack", {
        method: "POST",
        headers: { "x-paystack-signature": "0".repeat(128) },
        body: raw,
      }));
      expect(invalidWebhook.status).toBe(403);
      const signature = createHmac("sha512", secret).update(raw).digest("hex");
      const webhook = await sharedPaystackPOST(new Request("https://www.edumaxsolutions.com.ng/api/webhooks/paystack", {
        method: "POST",
        headers: { "content-type": "application/json", "x-paystack-signature": signature },
        body: raw,
      }));
      expect(webhook.status, await webhook.clone().text()).toBe(200);
      expect(await webhook.json()).toEqual({ received: true });

      // The school can also confirm the result through its licensing API; the response is a
      // signed lease carrying the paid grant, after the Vercel route has durably committed it.
      const checked = await postLicense("billing-check", {
        product: PRODUCT,
        school,
        server,
        credential,
        method: "online",
        plan: "termly",
        contact: "bursar@example.test",
        channel: "email",
        amount: 2_500_000,
        currency: "NGN",
        previous: null,
        request: reference,
      });
      expect(checked.status, await checked.clone().text()).toBe(200);
      const leaseResult = await checked.json();
      const lease = verifyLease(leaseResult.envelope, publicKey, { id: school, server, floor: 0 });
      expect(lease.renewal.status).toBe("Activated");
      expect(lease.renewal.paidThrough).toBeGreaterThan(initialLease.paid);
      vi.unstubAllGlobals();
    } catch (error) {
      vi.unstubAllGlobals();
      throw error;
    }
  });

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
