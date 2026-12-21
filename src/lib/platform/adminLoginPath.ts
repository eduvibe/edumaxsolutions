const DEFAULT_LEARN_ADMIN_LOGIN_PATH = "/learn/admin/login";
export const LEARN_ADMIN_LOGIN_PAGE_PATH = "/learn/teacher/admin/login";

export function getLearnAdminLoginPath(env: Record<string, string | undefined> = process.env): string {
  const raw = env.LEARN_ADMIN_LOGIN_PATH?.trim();
  if (!raw || raw.startsWith("//") || /[?#\\\s]/.test(raw)) return DEFAULT_LEARN_ADMIN_LOGIN_PATH;

  const segments = raw.split("/").filter(Boolean);
  if (segments.length === 0 || segments.some((segment) => segment === "." || segment === "..")) {
    return DEFAULT_LEARN_ADMIN_LOGIN_PATH;
  }
  const path = `/${segments.join("/")}`;
  // Keep the sign-in URL distinct from the dashboard and tutor entry points.
  const reservedPrefixes = ["/learn/teacher/admin", "/learn/teacher/login", "/learn/teacher/resources", "/learn/teacher/dashboard"];
  if (path !== LEARN_ADMIN_LOGIN_PAGE_PATH && reservedPrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
    return DEFAULT_LEARN_ADMIN_LOGIN_PATH;
  }
  return path;
}

export function isLearnAdminLoginRoute(requestedPath: string, loginPath = getLearnAdminLoginPath()): boolean {
  return requestedPath.replace(/\/+$/, "") === loginPath;
}

export function getLearnAdminLoginRewritePath(requestedPath: string, loginPath = getLearnAdminLoginPath()): string | null {
  if (!isLearnAdminLoginRoute(requestedPath, loginPath) || loginPath === LEARN_ADMIN_LOGIN_PAGE_PATH) return null;
  return LEARN_ADMIN_LOGIN_PAGE_PATH;
}
