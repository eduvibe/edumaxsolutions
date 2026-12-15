import { NextResponse } from "next/server";
import { getProgramsServerClient } from "@/lib/programs/supabaseServer";

export async function requireProgramAdmin(request: Request) {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) return { error: NextResponse.json({ error: "Sign-in required" }, { status: 401 }) };

  const supabase = getProgramsServerClient();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return { error: NextResponse.json({ error: "Invalid session" }, { status: 401 }) };
  const { data: roleRow } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id).maybeSingle();
  if (roleRow?.role !== "admin") return { error: NextResponse.json({ error: "Event Programs admin access required" }, { status: 403 }) };

  const metadata = data.user.app_metadata as Record<string, unknown> | undefined;
  if (metadata?.force_password_change === true) {
    return { error: NextResponse.json({ error: "Change your temporary password before using the event dashboard.", passwordChangeRequired: true }, { status: 428 }) };
  }
  return { supabase, user: data.user };
}
