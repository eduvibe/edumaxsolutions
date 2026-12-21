import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export type PlatformRole = "student" | "teacher" | "editor" | "admin";

const ROLE_COOKIE = "edumax_role";
const TUTOR_ROLES = new Set<PlatformRole>(["teacher", "editor", "admin"]);
const EDITORIAL_ROLES = new Set<PlatformRole>(["editor", "admin"]);

function sessionSecret(): string | null {
  return process.env.PLATFORM_SESSION_SECRET || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || null;
}

export function createPlatformRoleCookieValue(role: PlatformRole, expiresAt = Math.floor(Date.now() / 1000) + 60 * 60): string | null {
  const secret = sessionSecret();
  if (!secret || !Number.isSafeInteger(expiresAt)) return null;
  const payload = `${role}.${expiresAt}`;
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyPlatformRoleCookieValue(value: string | undefined): PlatformRole | null {
  if (!value) return null;
  const [role, expiryRaw, signature, extra] = value.split(".");
  const expiresAt = Number(expiryRaw);
  if (extra || !["student", "teacher", "editor", "admin"].includes(role) || !signature || !Number.isSafeInteger(expiresAt)) return null;
  if (expiresAt <= Math.floor(Date.now() / 1000)) return null;
  const expected = createPlatformRoleCookieValue(role as PlatformRole, expiresAt);
  if (!expected) return null;
  const expectedSignature = expected.slice(expected.lastIndexOf(".") + 1);
  const supplied = Buffer.from(signature);
  const expectedBytes = Buffer.from(expectedSignature);
  if (supplied.length !== expectedBytes.length || !timingSafeEqual(supplied, expectedBytes)) return null;
  return role as PlatformRole;
}

export async function getPlatformRole(): Promise<PlatformRole> {
  const cookieStore = await cookies();
  return verifyPlatformRoleCookieValue(cookieStore.get(ROLE_COOKIE)?.value) ?? "student";
}

export function getPlatformRoleFromRequest(request: Request): PlatformRole {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const raw = cookieHeader.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${ROLE_COOKIE}=`));
  return verifyPlatformRoleCookieValue(raw ? decodeURIComponent(raw.slice(ROLE_COOKIE.length + 1)) : undefined) ?? "student";
}

export function hasTutorAccess(role: PlatformRole): role is "teacher" | "editor" | "admin" {
  return TUTOR_ROLES.has(role);
}

export function hasEditorialAccess(role: PlatformRole): role is "editor" | "admin" {
  return EDITORIAL_ROLES.has(role);
}

export const platformRoleCookieName = ROLE_COOKIE;
