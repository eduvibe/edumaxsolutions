import { NextResponse } from "next/server";
import { registrySigningPair } from "@/lib/bravo/registry-runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

export async function GET() {
  try {
    const publicPem = registrySigningPair().publicPem;
    return new NextResponse(publicPem, {
      status: 200,
      headers: { ...headers, "Content-Type": "application/x-pem-file; charset=utf-8" },
    });
  } catch {
    return NextResponse.json({ error: "License service unavailable." }, { status: 503, headers });
  }
}

export async function HEAD() {
  const response = await GET();
  return new NextResponse(null, { status: response.status, headers: response.headers });
}

export async function POST() {
  return NextResponse.json({ error: "Not a licensing operation." }, { status: 404, headers });
}
