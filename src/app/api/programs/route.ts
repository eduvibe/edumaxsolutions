import { NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { getPlatformPublicEnv, getPlatformServerEnv } from "@/lib/platform/env";
import { getSupabaseServerClient } from "@/lib/platform/supabase";
import { requireProgramAdmin } from "@/app/api/programs/_lib/auth";

const agendaItem = z.object({ time: z.string().max(80), title: z.string().min(1).max(180), detail: z.string().max(500) });
const programSchema = z.object({
  title: z.string().trim().min(1).max(180), event_date: z.string().max(120), venue: z.string().max(240),
  description: z.string().max(2000), agenda: z.array(agendaItem).max(100), published: z.boolean(),
  slug: z.string().regex(/^[a-z0-9-]{12,80}$/).optional(),
});

function isConfigured() {
  const publicEnv = getPlatformPublicEnv();
  return publicEnv.platformMode === "supabase" && publicEnv.supabaseConfigured && Boolean(getPlatformServerEnv().supabase.serviceRoleKey);
}
function setupError() {
  return NextResponse.json({ error: "Programs require Supabase mode, the programs SQL migration, and a service role key." }, { status: 503 });
}

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("slug") ?? "";
  if (!/^[a-z0-9-]{12,80}$/.test(slug)) return NextResponse.json({ error: "Program not found" }, { status: 404 });
  if (!(isConfigured())) return setupError();
  try {
    const { data, error } = await getSupabaseServerClient().from("event_programs")
      .select("title,event_date,venue,description,agenda").eq("slug", slug).eq("published", true).maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Program not found" }, { status: 404 });
    return NextResponse.json(data, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch { return setupError(); }
}

export async function POST(request: Request) {
  if (!(isConfigured())) return setupError();
  const auth = await requireProgramAdmin(request);
  if ("error" in auth) return auth.error;
  const parsed = programSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid program details", details: parsed.error.flatten() }, { status: 400 });
  try {
    const db = getSupabaseServerClient();
    const slug = randomBytes(18).toString("hex");
    const { data, error } = await db.from("event_programs").insert({ ...parsed.data, slug }).select("slug").single();
    if (error) throw error;
    return NextResponse.json({ slug: data.slug }, { status: 201 });
  } catch { return setupError(); }
}

export async function PATCH(request: Request) {
  if (!(isConfigured())) return setupError();
  const auth = await requireProgramAdmin(request);
  if ("error" in auth) return auth.error;
  const parsed = programSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !parsed.data.slug) return NextResponse.json({ error: "Invalid program details" }, { status: 400 });
  const { slug, ...update } = parsed.data;
  try {
    const { data, error } = await getSupabaseServerClient().from("event_programs").update({ ...update, updated_at: new Date().toISOString() }).eq("slug", slug).select("slug").maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Program not found" }, { status: 404 });
    return NextResponse.json({ slug });
  } catch { return setupError(); }
}

export async function DELETE(request: Request) {
  if (!(isConfigured())) return setupError();
  const auth = await requireProgramAdmin(request);
  if ("error" in auth) return auth.error;
  const slug = new URL(request.url).searchParams.get("slug") ?? "";
  if (!/^[a-z0-9-]{12,80}$/.test(slug)) return NextResponse.json({ error: "Invalid program" }, { status: 400 });
  try {
    const { error } = await getSupabaseServerClient().from("event_programs").delete().eq("slug", slug);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch { return setupError(); }
}
