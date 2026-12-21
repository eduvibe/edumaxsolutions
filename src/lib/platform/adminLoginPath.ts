export const LEARN_ADMIN_LOGIN_PAGE_PATH = "/learn/teacher/admin/login";

export function getLearnAdminLoginPath(env?: Record<string, string | undefined>): string | null {
  // Keep the production environment access static so Next.js can inline it into Edge middleware.
  const raw = (env ? env.LEARN_ADMIN_LOGIN_PATH : process.env.LEARN_ADMIN_LOGIN_PATH)?.trim();
  if (!raw || raw.startsWith("//") || /[?#\\\s]/.test(raw)) return null;

  const segments = raw.split("/").filter(Boolean);
  if (segments.length === 0 || segments.some((segment) => segment === "." || segment === "..")) return null;
  const path = `/${segments.join("/")}`;
  const reservedPrefixes = ["/learn/teacher/admin", "/learn/teacher/login", "/learn/teacher/resources", "/learn/teacher/dashboard"];
  if (path !== LEARN_ADMIN_LOGIN_PAGE_PATH && reservedPrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) return null;
  return path;
}

export function getLearnAdminLoginDiagnosticPath(): string {
  return `${LEARN_ADMIN_LOGIN_PAGE_PATH}?configuration=missing`;
}

export function getLearnAdminLoginRedirectPath(): string {
  return getLearnAdminLoginPath() ?? getLearnAdminLoginDiagnosticPath();
}

export function isLearnAdminLoginRoute(requestedPath: string, loginPath = getLearnAdminLoginPath()): boolean {
  return Boolean(loginPath) && requestedPath.replace(/\/+$/, "") === loginPath;
}

export function getLearnAdminLoginRewritePath(requestedPath: string, loginPath = getLearnAdminLoginPath()): string | null {
  if (!loginPath || !isLearnAdminLoginRoute(requestedPath, loginPath) || loginPath === LEARN_ADMIN_LOGIN_PAGE_PATH) return null;
  return LEARN_ADMIN_LOGIN_PAGE_PATH;
}
