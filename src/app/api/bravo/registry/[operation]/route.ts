import { NextResponse } from "next/server";
import { getBravoDb } from "@/lib/bravo/db";
import { requireBravoStaff } from "@/lib/bravo/staff";
import { makeRegistryAssertion, registryOperator, registryWorkspace, withRegistry } from "@/lib/bravo/registry-runtime";
import { fetchLatestBravoRelease, githubReleaseConfig } from "@/lib/bravo/github-release";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store, max-age=0", "X-Content-Type-Options": "nosniff" };

async function readLimitedObject(req: Request, limit: number): Promise<Record<string, unknown> | null> {
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") return null;
  const reader = req.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) {
        await reader.cancel();
        throw new Error("body_too_large");
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : null;
  } catch (error) {
    if (error instanceof Error && error.message === "body_too_large") throw error;
    return null;
  } finally {
    reader.releaseLock();
  }
}

type Context = { params: Promise<{ operation: string }> };

function errorResponse(error: unknown) {
  const status = Number((error as { status?: number } | null)?.status);
  const knownStatus = Number.isInteger(status) && [400, 403, 409, 413, 415, 503].includes(status);
  const safeStatus = knownStatus ? status : 503;
  const message = knownStatus && error instanceof Error
    ? error.message
    : "The registry could not answer. Retry shortly.";
  return NextResponse.json({ error: message }, { status: safeStatus, headers: noStore });
}

export async function GET(_req: Request, context: Context) {
  const { operation } = await context.params;
  if (operation !== "app") return NextResponse.json({ error: "Not found." }, { status: 404, headers: noStore });
  return NextResponse.json({
    role: "vendor",
    hostedIssuer: true,
    store: "libsql",
    githubReleaseSync: githubReleaseConfig().enabled,
  }, { headers: noStore });
}

export async function POST(req: Request, context: Context) {
  try {
    const { operation } = await context.params;
    if (operation !== "state" && operation !== "action") {
      return NextResponse.json({ error: "Not found." }, { status: 404, headers: noStore });
    }
    const auth = await requireBravoStaff(req, getBravoDb(), "registry_manage");
    if ("error" in auth) {
      auth.error.headers.set("Cache-Control", "no-store, max-age=0");
      auth.error.headers.set("X-Content-Type-Options", "nosniff");
      return auth.error;
    }

    const length = Number(req.headers.get("content-length") || 0);
    if (length > 180_000) return NextResponse.json({ error: "Request is too large." }, { status: 413, headers: noStore });
    let body: Record<string, unknown> | null;
    try {
      body = await readLimitedObject(req, 180_000);
    } catch {
      return NextResponse.json({ error: "Request is too large." }, { status: 413, headers: noStore });
    }
    if (!body) return NextResponse.json({ error: "Send a JSON object." }, { status: 400, headers: noStore });

    // Reuse the operator-assertion contract used by the hosted registry API: the subject comes
    // only from the authenticated staff context, never from browser-provided identity fields.
    const assertion = makeRegistryAssertion(auth.ctx.staffId);
    const operator = registryOperator(assertion);
    // All individually authenticated registry_manage staff share one hosted registry
    // workspace. Keep operator identity per request for audit attribution; do not create
    // a separate school directory for each staff token.
    const workspace = registryWorkspace("hosted-staff-registry");
    const syncGithub = operation === "action" && body.op === "syncGithubRelease";
    let actionBody = body;
    if (syncGithub) {
      const allowed = String(process.env.BRAVO_RELEASE_OPERATORS || "")
        .split(/[\s,]+/)
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean);
      if (!allowed.includes(operator.toLowerCase())) {
        return NextResponse.json({ skipped: true, reason: "release_operator_not_allowlisted" }, { headers: noStore });
      }
      actionBody = { op: "publishRelease", ...(await fetchLatestBravoRelease()) };
    }
    const result = await withRegistry(async ({ reg }) => {
      reg.mergeWorkspace(workspace);
      if (operation === "state") {
        const tenants = reg.list(workspace, operator);
        await reg.settled(); // list() applies scheduled updates and may write.
        if (!reg.health().ok) throw Object.assign(Error("The registry could not save that. Nothing was changed; retry."), { status: 503 });
        return { tenants, now: Math.floor(Date.now() / 1000) };
      }
      const value = reg.action(workspace, actionBody, operator);
      await reg.settled();
      if (!reg.health().ok) throw Object.assign(Error("The registry could not save that. Nothing was changed; retry."), { status: 503 });
      return value;
    });
    return NextResponse.json(
      syncGithub && result && typeof result === "object"
        ? { ...result, source: "github", unchanged: Boolean((result as { unchanged?: unknown }).unchanged) }
        : result,
      { headers: noStore },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
