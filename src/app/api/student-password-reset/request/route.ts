import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { sendEmail } from "@/lib/mail";
import { getPlatformPublicEnv } from "@/lib/platform/env";
import { getSupabaseServerClient } from "@/lib/platform/supabase";
import { canonicalUrl } from "@/lib/site";
import { checkRateLimit, getClientIp } from "@/app/api/_lib/rateLimit";
import { readBoundedJsonObject } from "@/app/api/_lib/boundedRequestBody";

const schema = z.object({
  email: z.string().trim().email().max(254),
});

export async function POST(req: Request) {
  const env = getPlatformPublicEnv();
  if (!(env.platformMode === "supabase" && env.supabaseConfigured)) {
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  const boundedBody = await readBoundedJsonObject(req, 16 * 1024);
  if (!boundedBody.ok) return NextResponse.json({ ok: true }, { status: 200 });
  const parsed = schema.safeParse(boundedBody.value);
  if (!parsed.success) return NextResponse.json({ ok: true }, { status: 200 });

  const recoveryEmail = parsed.data.email.trim().toLowerCase();
  if (!recoveryEmail) return NextResponse.json({ ok: true }, { status: 200 });

  // Keep the response indistinguishable for valid and unknown accounts. These
  // process-local limits are defense in depth; production also needs provider-level limits.
  const ip = getClientIp(req);
  const ipLimit = checkRateLimit(`password-reset:request:ip:${ip}`, 20, 60 * 60 * 1000);
  const emailHash = crypto.createHash("sha256").update(recoveryEmail).digest("hex");
  const emailLimit = checkRateLimit(`password-reset:request:email:${emailHash}`, 3, 60 * 60 * 1000);
  if (!ipLimit.ok || !emailLimit.ok) {
    return NextResponse.json(
      { ok: true },
      { status: 200, headers: { "Retry-After": String(Math.max(1, Math.ceil(((ipLimit.ok ? emailLimit.resetAt : ipLimit.resetAt) - Date.now()) / 1000))) } }
    );
  }

  const srv = getSupabaseServerClient();
  const { data: identity } = await srv
    .from("student_identities")
    .select("user_id,recovery_email")
    .eq("recovery_email", recoveryEmail)
    .maybeSingle();

  const userId = (identity as { user_id?: string } | null)?.user_id ?? null;
  if (!userId) return NextResponse.json({ ok: true }, { status: 200 });

  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 1000 * 60 * 30).toISOString();

  await srv.from("student_password_resets").insert({ user_id: userId, token_hash: tokenHash, expires_at: expiresAt });

  // Never build recovery links from Host / X-Forwarded-Host supplied by the caller.
  const resetUrl = canonicalUrl(`/learn/account/reset?token=${encodeURIComponent(token)}`);

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto;">
      <h2 style="color:#111;">Reset your EduMax password</h2>
      <p>Click the button below to set a new password. This link expires in 30 minutes.</p>
      <p style="margin: 24px 0;">
        <a href="${resetUrl}" style="display:inline-block;padding:12px 16px;background:#111;color:#fff;text-decoration:none;border-radius:10px;">Reset password</a>
      </p>
      <p style="color:#555;font-size:12px;">If you did not request this, you can ignore this email.</p>
    </div>
  `;

  await sendEmail(recoveryEmail, "Reset your EduMax password", html);

  return NextResponse.json({ ok: true }, { status: 200 });
}
