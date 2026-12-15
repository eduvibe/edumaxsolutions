import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/api/_lib/supabaseAuth";

export async function requireProgramAdmin(request: Request) {
  const auth = await requireAdmin(request);
  if ("error" in auth) return auth;
  const metadata = auth.user.app_metadata as Record<string, unknown> | undefined;
  if (metadata?.force_password_change === true) {
    return { error: NextResponse.json({ error: "Change your temporary password before using the event dashboard.", passwordChangeRequired: true }, { status: 428 }) };
  }
  return auth;
}
