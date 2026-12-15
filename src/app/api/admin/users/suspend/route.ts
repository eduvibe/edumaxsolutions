import { publicServiceError } from "@/app/api/_lib/publicError";
import { NextResponse } from "next/server";
import { readBoundedJsonObject } from "@/app/api/_lib/boundedRequestBody";
import { z } from "zod";
import { getPlatformPublicEnv, getPlatformServerEnv } from "@/lib/platform/env";
import { getSupabaseServerClient } from "@/lib/platform/supabase";
import { requireAdmin } from "@/app/api/_lib/supabaseAuth";

const schema = z.object({
  userId: z.string().min(10),
  suspended: z.boolean(),
});

export async function POST(req: Request) {
  const env = getPlatformPublicEnv();
  if (!(env.platformMode === "supabase" && env.supabaseConfigured)) {
    return NextResponse.json({ error: "Not supported in demo mode" }, { status: 501 });
  }

  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  const srvEnv = getPlatformServerEnv();
  if (!srvEnv.supabase.serviceRoleKey) {
    return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY is required for user management" }, { status: 501 });
  }

  const boundedBody = await readBoundedJsonObject(req, 16 * 1024);
  if (!boundedBody.ok) return NextResponse.json({ error: "Invalid request body" }, { status: boundedBody.reason === "too_large" ? 413 : 400 });
  const body = boundedBody.value;
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request", details: parsed.error.flatten() }, { status: 400 });
  }

  const userId = parsed.data.userId.trim();
  const srv = getSupabaseServerClient();

  const update = parsed.data.suspended
    ? ({ ban_duration: "876000h" } as unknown)
    : ({ ban_duration: "none" } as unknown);

  const { error } = await srv.auth.admin.updateUserById(userId, update as never);
  if (error) return NextResponse.json({ error: publicServiceError(error, "admin.users.suspend") }, { status: 400 });
  return NextResponse.json({ ok: true }, { status: 200 });
}

