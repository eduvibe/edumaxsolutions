import { NextResponse } from "next/server";
import { getPlatformPublicEnv } from "@/lib/platform/env";
import { getSchemeWeekDetailsById } from "@/lib/platform/store";
import { publicServiceError } from "@/app/api/_lib/publicError";

export async function GET(_request: Request, context: { params: Promise<{ weekId: string }> }) {
  const env = getPlatformPublicEnv();
  if (!(env.platformMode === "supabase" && env.supabaseConfigured)) {
    return NextResponse.json({ week: null }, { status: 200 });
  }

  const { weekId } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(weekId)) return NextResponse.json({ error: "Invalid topic id" }, { status: 400 });
  try {
    const week = await getSchemeWeekDetailsById(weekId);
    if (!week) return NextResponse.json({ error: "Topic not found" }, { status: 404 });
    return NextResponse.json({ week }, {
      status: 200,
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch (error) {
    return NextResponse.json({ error: publicServiceError(error, "curriculum.scheme-weeks.[weekId]") }, { status: 400 });
  }
}
