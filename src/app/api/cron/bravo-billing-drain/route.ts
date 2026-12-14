import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { withRegistry } from "@/lib/bravo/registry-runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
};

function isAuthorized(req: Request) {
  const secret = process.env.CRON_SECRET || "";
  const authorization = req.headers.get("authorization") || "";
  const supplied = authorization.match(/^Bearer\s+(.+)$/i)?.[1]?.trim() || "";
  if (secret.length < 32 || !supplied) return false;
  const a = Buffer.from(supplied, "utf8");
  const b = Buffer.from(secret, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403, headers });
  }
  try {
    await withRegistry(async ({ reg }) => {
      await reg.billing.drain();
      await reg.settled();
      if (!reg.health().ok) throw Object.assign(Error("Registry persistence unavailable."), { status: 503 });
    });
    return NextResponse.json({ drained: true }, { headers });
  } catch {
    return NextResponse.json({ error: "Billing delivery could not complete." }, { status: 503, headers });
  }
}

export async function POST(req: Request) {
  return GET(req);
}
