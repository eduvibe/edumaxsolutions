import { NextResponse } from "next/server";
import { getBravoDb } from "@/lib/bravo/db";
import { requireBravoStaff } from "@/lib/bravo/staff";
import { makeRegistryAssertion, registryOperator, registryWorkspace, withRegistry } from "@/lib/bravo/registry-runtime";
import { fetchLatestBravoRelease, githubReleaseConfig } from "@/lib/bravo/github-release";
import { readBoundedJsonObject } from "@/app/api/_lib/boundedRequestBody";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SEND = {
  "Cache-Control": "no-store, max-age=0",
  "Content-Type": "application/json; charset=utf-8",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
} as const;

const FAILED_LIMIT = 10;
const SIGNED_LIMIT = 120;
const WINDOW_MS = 60_000;
type Window = { count: number; resetAt: number };
const failedWindows = new Map<string, Window>();
const signedWindows = new Map<string, Window>();

type Context = { params: Promise<{ operation: string }> };
const validPaths = (pathname: string, operation: string) =>
  pathname === `/bravo-central/api/${operation}` || pathname === `/api/bravo/registry/${operation}`;

type RateResult = { allowed: true } | { allowed: false; retryAfter: number };
function spend(buckets: Map<string, Window>, key: string, limit: number): RateResult {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    if (!bucket && buckets.size >= 4096) {
      const first = buckets.keys().next().value;
      if (first !== undefined) buckets.delete(first);
    }
    bucket = { count: 0, resetAt: now + WINDOW_MS };
    buckets.set(key, bucket);
  }
  if (bucket.count >= limit) return { allowed: false, retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  bucket.count += 1;
  return { allowed: true };
}

function exhausted(buckets: Map<string, Window>, key: string, limit: number): RateResult {
  const bucket = buckets.get(key);
  const now = Date.now();
  return bucket && bucket.resetAt > now && bucket.count >= limit
    ? { allowed: false, retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) }
    : { allowed: true };
}

function peerKey(req: Request) {
  return req.headers.get("x-real-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

function json(body: unknown, status = 200, extraHeaders: Record<string, string> = {}) {
  return NextResponse.json(body, { status, headers: { ...SEND, ...extraHeaders } });
}

function errorResponse(error: unknown) {
  const status = Number((error as { status?: number } | null)?.status);
  const valid = [400, 403, 404, 409, 413, 415, 429, 503].includes(status);
  return json(
    { error: valid && error instanceof Error ? error.message : "The registry could not answer. Nothing was changed; retry." },
    valid ? status : 503,
  );
}

function withRetry(retryAfter: number) {
  return { "Retry-After": String(retryAfter) };
}

/** Public liveness bootstrap; disclose aggregate counts only for an authenticated staff session. */
export async function GET(req: Request, context: Context) {
  const { operation } = await context.params;
  if (operation === "state" || operation === "action") return json({ error: "Use POST for registry operations." }, 405);
  if (operation !== "app" || !validPaths(new URL(req.url).pathname, operation)) {
    return json({ error: "Unknown registry action." }, 404);
  }
  const bootstrap = {
    role: "vendor",
    hostedIssuer: true,
    build: {
      version: process.env.BRAVO_BUILD_VERSION || "0.22.1-transfer",
      ...(process.env.BRAVO_BUILD_COMMIT || process.env.VERCEL_GIT_COMMIT_SHA
        ? { commit: (process.env.BRAVO_BUILD_COMMIT || process.env.VERCEL_GIT_COMMIT_SHA || "").slice(0, 7) }
        : {}),
      features: { "per-school-price": true, "record-delete": true },
    },
    store: "libsql",
    registered: null as number | null,
    visibleToYou: null as number | null,
    now: Math.floor(Date.now() / 1000),
    githubReleaseSync: githubReleaseConfig().enabled,
  };
  // The dashboard calls this before login, so anonymous liveness remains useful and leaks no
  // registry totals. After login its session bearer is sent from sessionStorage; validate it at
  // the trusted edge and disclose aggregate counts only (never school records) to that staffer.
  if (!req.headers.has("authorization")) return json(bootstrap);
  const auth = await requireBravoStaff(req, getBravoDb(), "registry_manage");
  if ("error" in auth) return json(bootstrap);

  try {
    const assertion = makeRegistryAssertion(auth.ctx.staffId);
    const operator = registryOperator(assertion);
    const workspace = registryWorkspace("hosted-staff-registry");
    const counts = await withRegistry(async ({ reg }) => {
      reg.mergeWorkspace(workspace);
      const visibleToYou = reg.list(workspace, operator).length;
      // Count internally without returning the tenant records; match the hosted registry's
      // aggregate meaning even if an operator has a narrower visibility scope.
      const registered = reg.everyTenant().length;
      await reg.settled();
      if (!reg.health().ok) throw Object.assign(Error("Registry persistence unavailable."), { status: 503 });
      return { registered, visibleToYou };
    });
    return json({ ...bootstrap, ...counts });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function HEAD(req: Request, context: Context) {
  const response = await GET(req, context);
  return new NextResponse(null, { status: response.status, headers: response.headers });
}

async function unsupportedMethod(req: Request, context: Context) {
  const { operation } = await context.params;
  if (operation === "state" || operation === "action") return json({ error: "Use POST for registry operations." }, 405);
  if (operation === "app") return json({ error: "Use GET for registry status." }, 405);
  return json({ error: "Unknown registry action." }, 404);
}

export const PUT = unsupportedMethod;
export const PATCH = unsupportedMethod;
export const DELETE = unsupportedMethod;
export const OPTIONS = unsupportedMethod;

export async function POST(req: Request, context: Context) {
  try {
    const { operation } = await context.params;
    if ((operation !== "state" && operation !== "action") || !validPaths(new URL(req.url).pathname, operation)) {
      return json({ error: "Unknown registry action." }, 404);
    }
    const peer = peerKey(req);
    const failedBudget = exhausted(failedWindows, peer, FAILED_LIMIT);
    if (!failedBudget.allowed) return json({ error: `Too many requests. Try again in ${failedBudget.retryAfter} seconds.` }, 429, withRetry(failedBudget.retryAfter));

    const auth = await requireBravoStaff(req, getBravoDb(), "registry_manage");
    if ("error" in auth) {
      auth.error.headers.set("Cache-Control", SEND["Cache-Control"]);
      auth.error.headers.set("X-Content-Type-Options", SEND["X-Content-Type-Options"]);
      auth.error.headers.set("X-Robots-Tag", SEND["X-Robots-Tag"]);
      auth.error.headers.set("Referrer-Policy", SEND["Referrer-Policy"]);
      auth.error.headers.set("Content-Security-Policy", SEND["Content-Security-Policy"]);
      const status = auth.error.status;
      if (status === 401 || status === 403) {
        const retry = spend(failedWindows, peer, FAILED_LIMIT);
        if (!retry.allowed) return json({ error: `Too many requests. Try again in ${retry.retryAfter} seconds.` }, 429, withRetry(retry.retryAfter));
      }
      return auth.error;
    }

    // The stable subject is taken exclusively from the authenticated staff record. Browser
    // X-Bravo-Operator, X-Registry-Operator, and workspace values are never read or forwarded.
    const assertion = makeRegistryAssertion(auth.ctx.staffId);
    const operator = registryOperator(assertion);
    const signed = spend(signedWindows, operator, SIGNED_LIMIT);
    if (!signed.allowed) return json({ error: `Too many requests. Try again in ${signed.retryAfter} seconds.` }, 429, withRetry(signed.retryAfter));

    if (req.headers.get("content-type")?.split(";")[0] !== "application/json") {
      return json({ error: "Expected a JSON action." }, 415);
    }
    const parsed = await readBoundedJsonObject(req, 180_000);
    if (!parsed.ok) {
      return json(
        { error: parsed.reason === "too_large" ? "Document exceeds the size limit." : "Invalid JSON action." },
        parsed.reason === "too_large" ? 413 : 400,
      );
    }
    const body = parsed.value;

    // Staff accounts share the single hosted registry workspace. Workspace selection is
    // server-controlled (never taken from browser headers); the signed operator remains the
    // per-request audit actor.
    const workspace = registryWorkspace("hosted-staff-registry");
    const syncGithub = operation === "action" && body.op === "syncGithubRelease";
    let actionBody = body;
    if (syncGithub) {
      const allowed = String(process.env.BRAVO_RELEASE_OPERATORS || "")
        .split(/[\s,]+/)
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean);
      if (!allowed.includes(operator.toLowerCase())) {
        return json({ skipped: true, reason: "release_operator_not_allowlisted" });
      }
      actionBody = { op: "publishRelease", ...(await fetchLatestBravoRelease()) };
    }

    const result = await withRegistry(async ({ reg }) => {
      // The hosted registry is one business workspace. Consolidate earlier operator-scoped
      // records without changing keys, terms, ownership, or school-local state.
      reg.mergeWorkspace(workspace);
      if (operation === "state") {
        const tenants = reg.list(workspace, operator);
        await reg.settled(); // list may apply scheduled state transitions and write.
        if (!reg.health().ok) throw Object.assign(Error("The registry could not save that. Nothing was changed; retry."), { status: 503 });
        return { tenants, now: Math.floor(Date.now() / 1000), registered: reg.everyTenant().length };
      }
      const answer = reg.action(workspace, actionBody, operator);
      if (["confirmTransfer", "issueRenewal", "rotateRenewal"].includes(String(actionBody.op))) {
        await reg.billing.drain();
      }
      await reg.settled();
      if (!reg.health().ok) throw Object.assign(Error("The registry could not save that. Nothing was changed; retry."), { status: 503 });
      return answer;
    });

    return json(
      syncGithub && result && typeof result === "object"
        ? { ...result, source: "github", unchanged: Boolean((result as { unchanged?: unknown }).unchanged) }
        : result,
    );
  } catch (error) {
    return errorResponse(error);
  }
}
