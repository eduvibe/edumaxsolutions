import { listTemplates } from "@/lib/platform/store";
import { NextResponse } from "next/server";

export async function GET() {
  const templates = await listTemplates();
  return NextResponse.json({ templates }, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" } });
}
