import { cookies } from "next/headers";

export type PlatformRole = "student" | "teacher" | "editor" | "admin";

const ROLE_COOKIE = "edumax_role";

export async function getPlatformRole(): Promise<PlatformRole> {
  const cookieStore = await cookies();
  const value = cookieStore.get(ROLE_COOKIE)?.value;
  if (value === "teacher" || value === "editor" || value === "admin") return value;
  return "student";
}

export function hasTutorAccess(role: PlatformRole): role is "teacher" | "editor" | "admin" {
  return role === "teacher" || role === "editor" || role === "admin";
}

export function hasEditorialAccess(role: PlatformRole): role is "editor" | "admin" {
  return role === "editor" || role === "admin";
}

export const platformRoleCookieName = ROLE_COOKIE;
