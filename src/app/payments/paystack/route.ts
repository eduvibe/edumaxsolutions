import { NextResponse } from "next/server";
import { handleRegistryPaystackWebhook, readBoundedRawBody } from "@/lib/bravo/registry-paystack-webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
};

export async function POST(req: Request) {
  if (req.headers.has("origin") || req.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return NextResponse.json({ received: false }, { status: 400, headers });
  }
  const body = await readBoundedRawBody(req, 128 * 1024);
  if (!body.ok) {
    return NextResponse.json({ received: false }, { status: body.reason === "too_large" ? 413 : 400, headers });
  }
  const result = await handleRegistryPaystackWebhook(body.raw, req.headers.get("x-paystack-signature"));
  return NextResponse.json(result.body, { status: result.status, headers });
}
