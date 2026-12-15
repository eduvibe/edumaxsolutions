import { publicServiceError } from "@/app/api/_lib/publicError";
import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/platform/supabase";
import { requireUser } from "@/app/api/_lib/supabaseAuth";
import { getPlatformPublicEnv } from "@/lib/platform/env";
import { z } from "zod";
import { timingSafeEqual } from "node:crypto";
import { checkRateLimit, getClientIp } from "@/app/api/_lib/rateLimit";
import { readBoundedJsonObject } from "@/app/api/_lib/boundedRequestBody";

const schema = z.object({ code: z.string().min(1).max(256) });

export async function POST(req: Request) {
  const env = getPlatformPublicEnv();
  if (!(env.platformMode === "supabase" && env.supabaseConfigured)) {
    return NextResponse.json({ error: "Not supported in demo mode" }, { status: 501 });
  }

  const auth = await requireUser(req);
  if ("error" in auth) return auth.error;
  const { user } = auth;
  const ipLimit = checkRateLimit(`teacher-register:ip:${getClientIp(req)}`, 10, 60 * 60 * 1000);
  const userLimit = checkRateLimit(`teacher-register:user:${user.id}`, 5, 60 * 60 * 1000);
  if (!ipLimit.ok || !userLimit.ok) {
    return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  }

  const inviteCode = process.env.TEACHER_INVITE_CODE?.trim();
  if (!inviteCode) {
    return NextResponse.json({ error: "Teacher registration is disabled" }, { status: 501 });
  }

  const boundedBody = await readBoundedJsonObject(req, 16 * 1024);
  if (!boundedBody.ok) return NextResponse.json({ error: "Invalid request body" }, { status: boundedBody.reason === "too_large" ? 413 : 400 });
  const parsed = schema.safeParse(boundedBody.value);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const provided = Buffer.from(parsed.data.code.trim(), "utf8");
  const expected = Buffer.from(inviteCode, "utf8");
  const comparable = Buffer.alloc(expected.length);
  provided.copy(comparable, 0, 0, expected.length);
  const codeMatches = timingSafeEqual(comparable, expected) && provided.length === expected.length;
  if (!codeMatches) {
    return NextResponse.json({ error: "Invalid invite code" }, { status: 403 });
  }

  // Service role client to bypass RLS for role assignment
  const srv = getSupabaseServerClient();
  const { error } = await srv.from("user_roles").upsert({ user_id: user.id, role: "teacher" }, { onConflict: "user_id" });
  if (error) return NextResponse.json({ error: publicServiceError(error, "session.register-teacher") }, { status: 400 });
  return NextResponse.json({ ok: true }, { status: 200 });
}

