import { NextResponse } from "next/server";
import { requireProgramAdmin } from "@/app/api/programs/_lib/auth";
import { getSupabaseServerClient } from "@/lib/platform/supabase";
import { getPlatformPublicEnv, getPlatformServerEnv } from "@/lib/platform/env";

export async function GET(request: Request) {
  const env = getPlatformPublicEnv();
  if (env.platformMode !== "supabase" || !env.supabaseConfigured || !getPlatformServerEnv().supabase.serviceRoleKey) {
    return NextResponse.json({ error: "Programs require Supabase and a server-only service role key." }, { status: 503 });
  }
  const auth = await requireProgramAdmin(request);
  if ("error" in auth) return auth.error;
  const { data, error } = await getSupabaseServerClient().from("event_programs")
    .select("slug,title,event_date,venue,description,agenda,published,updated_at")
    .order("updated_at", { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: "Could not load programs." }, { status: 500 });
  return NextResponse.json({ programs: data });
}
