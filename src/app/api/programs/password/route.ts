import { NextResponse } from "next/server";
import { z } from "zod";
import { getProgramsPublicConfig, getProgramsSecretKey } from "@/lib/programs/config";
import { getProgramsServerClient } from "@/lib/programs/supabaseServer";

const schema = z.object({ password: z.string().min(12).max(128) });
export async function POST(request: Request) {
  const env = getProgramsPublicConfig();
  if (!env.configured || !getProgramsSecretKey()) return NextResponse.json({ error: "Event Programs Supabase setup is not complete." }, { status: 503 });
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return NextResponse.json({ error: "Sign-in required" }, { status: 401 });
  const supabase = getProgramsServerClient();
  const { data, error: authError } = await supabase.auth.getUser(token);
  if (authError || !data.user) return NextResponse.json({ error: "Invalid session" }, { status: 401 });
  const { data: roleRow } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id).maybeSingle();
  if (roleRow?.role !== "admin") return NextResponse.json({ error: "Event Programs admin access required" }, { status: 403 });
  const metadata = data.user.app_metadata as Record<string, unknown> | undefined;
  if (metadata?.force_password_change !== true) return NextResponse.json({ error: "No temporary password change is required." }, { status: 409 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose a password with at least 12 characters." }, { status: 400 });
  const { error } = await supabase.auth.admin.updateUserById(data.user.id, {
    password: parsed.data.password,
    app_metadata: { ...metadata, force_password_change: false },
  });
  if (error) return NextResponse.json({ error: "Could not update password. Please try again." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
