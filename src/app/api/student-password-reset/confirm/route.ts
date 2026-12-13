import { publicServiceError } from "@/app/api/_lib/publicError";
import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { getPlatformPublicEnv } from "@/lib/platform/env";
import { getSupabaseServerClient } from "@/lib/platform/supabase";
import { checkRateLimit, getClientIp } from "@/app/api/_lib/rateLimit";
import { readBoundedJsonObject } from "@/app/api/_lib/boundedRequestBody";

const schema = z.object({
  token: z.string().min(10).max(256),
  newPassword: z.string().min(8).max(128),
});

function isStrongPassword(pw: string) {
  if (pw.length < 8) return false;
  if (!/[A-Za-z]/.test(pw)) return false;
  if (!/[0-9]/.test(pw)) return false;
  return true;
}

export async function POST(req: Request) {
  const env = getPlatformPublicEnv();
  if (!(env.platformMode === "supabase" && env.supabaseConfigured)) {
    return NextResponse.json({ error: "Not supported" }, { status: 501 });
  }

  const boundedBody = await readBoundedJsonObject(req, 16 * 1024);
  if (!boundedBody.ok) {
    return NextResponse.json({ error: "Invalid request body" }, { status: boundedBody.reason === "too_large" ? 413 : 400 });
  }
  const parsed = schema.safeParse(boundedBody.value);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  if (!isStrongPassword(parsed.data.newPassword)) {
    return NextResponse.json({ error: "Password must be at least 8 characters and include letters and numbers" }, { status: 400 });
  }

  const tokenHash = crypto.createHash("sha256").update(parsed.data.token).digest("hex");
  const ip = getClientIp(req);
  const ipLimit = checkRateLimit(`password-reset:confirm:ip:${ip}`, 30, 60 * 60 * 1000);
  if (!ipLimit.ok) {
    return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  }

  const srv = getSupabaseServerClient();
  // Atomically claim the unexpired, unused reset token before changing credentials.
  // Concurrent submissions can therefore succeed at most once.
  const now = new Date();
  const { data: row, error } = await srv
    .from("student_password_resets")
    .update({ used_at: now.toISOString() })
    .eq("token_hash", tokenHash)
    .is("used_at", null)
    .gt("expires_at", now.toISOString())
    .select("id,user_id")
    .maybeSingle();
  if (error || !row) return NextResponse.json({ error: "Invalid or expired token" }, { status: 400 });

  const admin = srv.auth.admin;
  const upd = await admin.updateUserById(row.user_id, { password: parsed.data.newPassword });
  if (upd.error) return NextResponse.json({ error: publicServiceError(upd.error, "student-password-reset.confirm") }, { status: 400 });

  return NextResponse.json({ ok: true }, { status: 200 });
}

