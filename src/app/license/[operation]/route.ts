import { NextResponse } from "next/server";
import { readBoundedText } from "@/app/api/_lib/boundedRequestBody";
import { withRegistry } from "@/lib/bravo/registry-runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const operations = new Set([
  "claim",
  "enrol",
  "refresh",
  "renewal-request",
  "activate-renewal",
  "adopt",
  "billing-start",
  "billing-check",
  "billing-resume",
  "release-key",
]);
const headers = {
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};
const failures = new Map<string, { count: number; expires: number }>();
const RATE_LIMIT = "Too many invalid license requests. Try again later.";

function peerKey(req: Request) {
  // Vercel supplies x-real-ip at its edge; fall back to the first forwarded address for local adapters.
  return req.headers.get("x-real-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "";
}

function recordFailure(peer: string, now: number) {
  if (!peer) return false;
  const previous = failures.get(peer);
  if (previous?.expires && previous.expires > now) previous.count += 1;
  else {
    if (!previous && failures.size >= 4096) failures.delete(failures.keys().next().value!);
    failures.set(peer, { count: 1, expires: now + 60_000 });
  }
  return (failures.get(peer)?.count || 0) >= 20;
}

function failure(error: unknown) {
  const status = Number((error as { status?: number } | null)?.status);
  const known = [400, 403, 404, 409, 413, 415, 429, 503].includes(status);
  return NextResponse.json(
    { error: known && error instanceof Error ? error.message : "License service unavailable." },
    { status: known ? status : 503, headers },
  );
}

type Context = { params: Promise<{ operation: string }> };

/** The licensing surface is POST-only; keep the response explicit and contract-stable. */
export async function GET() {
  return NextResponse.json({ error: "Not a licensing operation." }, { status: 404, headers });
}

/** School-server API. Public by design, but every operation is validated by the licensing core. */
export async function POST(req: Request, context: Context) {
  try {
    const { operation } = await context.params;
    const url = new URL(req.url);
    if (!operations.has(operation) || url.pathname !== `/license/${operation}` || url.search) {
      return NextResponse.json({ error: "Not a licensing operation." }, { status: 404, headers });
    }
    if (req.headers.has("origin")) {
      return NextResponse.json({ error: "Not a licensing operation." }, { status: 404, headers });
    }
    if (req.headers.get("content-type")?.split(";")[0] !== "application/json") {
      return NextResponse.json({ error: "Expected a JSON action." }, { status: 415, headers });
    }
    const body = await readBoundedText(req, 4096);
    if (!body.ok) {
      return NextResponse.json(
        { error: body.reason === "too_large" ? "Document exceeds the size limit." : "Invalid JSON action." },
        { status: body.reason === "too_large" ? 413 : 400, headers },
      );
    }
    let value: unknown;
    try {
      value = JSON.parse(body.text);
    } catch {
      return NextResponse.json({ error: "Invalid JSON action." }, { status: 400, headers });
    }
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return NextResponse.json({ error: "Invalid action." }, { status: 400, headers });
    }

    const peer = peerKey(req);
    const result = await withRegistry(async ({ reg }) => {
      let response: unknown;
      try {
        response = await reg.internal(operation, value as Record<string, unknown>);
      } catch (error) {
        if (Number((error as { status?: number } | null)?.status) === 403 && recordFailure(peer, Date.now())) {
          throw Object.assign(Error(RATE_LIMIT), { status: 429 });
        }
        throw error;
      }
      await reg.settled();
      if (!reg.health().ok) throw Object.assign(Error("License service unavailable."), { status: 503 });
      return response;
    });
    return NextResponse.json(result, { headers });
  } catch (error) {
    return failure(error);
  }
}
