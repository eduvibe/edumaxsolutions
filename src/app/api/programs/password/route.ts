import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/app/api/_lib/supabaseAuth";
import { getSupabaseServerClient } from "@/lib/platform/supabase";
import { getPlatformPublicEnv, getPlatformServerEnv } from "@/lib/platform/env";

const schema = z.object({ password: z.string().min(12).max(128) });
export async function POST(request: Request) {
  const env = getPlatformPublicEnv();
  if (env.platformMode !== "supabase" || !env.supabaseConfigured || !getPlatformServerEnv().supabase.serviceRoleKey) {
    return NextResponse.json({ error: "Supabase admin setup is not complete." }, { status: 503 });
  }
  const auth = await requireAdmin(request);
  if ("error" in auth) return auth.error;
  const metadata = auth.user.app_metadata as Record<string, unknown> | undefined;
  if (metadata?.force_password_change !== true) {
    return NextResponse.json({ error: "No temporary password change is required." }, { status: 409 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose a password with at least 12 characters." }, { status: 400 });
  const { error } = await getSupabaseServerClient().auth.admin.updateUserById(auth.user.id, {
    password: parsed.data.password,
    app_metadata: { ...metadata, force_password_change: false },
  });
  if (error) return NextResponse.json({ error: "Could not update password. Please try again." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
