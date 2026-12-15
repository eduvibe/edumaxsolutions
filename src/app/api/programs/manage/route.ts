import { NextResponse } from "next/server";
import { requireProgramAdmin } from "@/app/api/programs/_lib/auth";
import { getProgramsServerClient } from "@/lib/programs/supabaseServer";
import { getProgramsDatabaseConfig, getProgramsSecretKey } from "@/lib/programs/config";

export async function GET(request: Request) {
  if (!getProgramsDatabaseConfig().configured || !getProgramsSecretKey()) {
    return NextResponse.json({ error: "Event Programs Supabase variables are not configured." }, { status: 503 });
  }
  const auth = await requireProgramAdmin(request);
  if ("error" in auth) return auth.error;
  const { data, error } = await getProgramsServerClient().from("event_programs")
    .select("slug,title,event_date,venue,description,agenda,published,updated_at")
    .order("updated_at", { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: "Could not load programs." }, { status: 500 });
  return NextResponse.json({ programs: data });
}
