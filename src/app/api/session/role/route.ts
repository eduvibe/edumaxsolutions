import { createPlatformRoleCookieValue, platformRoleCookieName, type PlatformRole } from "@/lib/platform/session";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin, requireEditorial, requireTutor } from "@/app/api/_lib/supabaseAuth";
import { readBoundedJsonObject } from "@/app/api/_lib/boundedRequestBody";

const roleSchema = z.object({
  role: z.enum(["student", "teacher", "editor", "admin"]),
});

export async function POST(req: Request) {
  const boundedBody = await readBoundedJsonObject(req, 4096);
  if (!boundedBody.ok) return NextResponse.json({ error: "Invalid request body" }, { status: boundedBody.reason === "too_large" ? 413 : 400 });
  const parsed = roleSchema.safeParse(boundedBody.value);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  const role: PlatformRole = parsed.data.role;
  if (role === "teacher") {
    const auth = await requireTutor(req);
    if ("error" in auth) return auth.error;
  } else if (role === "editor") {
    const auth = await requireEditorial(req);
    if ("error" in auth) return auth.error;
  } else if (role === "admin") {
    const auth = await requireAdmin(req);
    if ("error" in auth) return auth.error;
  }
  const cookieValue = createPlatformRoleCookieValue(role);
  if (!cookieValue) return NextResponse.json({ error: "Platform session signing is not configured" }, { status: 503 });
  const res = NextResponse.json({ ok: true, role });
  res.cookies.set(platformRoleCookieName, cookieValue, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60,
  });
  return res;
}
