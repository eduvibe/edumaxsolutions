const DEFAULT_LEARN_ADMIN_LOGIN_PATH = "/learn/admin/login";

export function getLearnAdminLoginPath(env: Record<string, string | undefined> = process.env): string {
  const raw = env.LEARN_ADMIN_LOGIN_PATH?.trim();
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || /[?#\\\s]/.test(raw)) {
    return DEFAULT_LEARN_ADMIN_LOGIN_PATH;
  }

  const segments = raw.split("/").filter(Boolean);
  if (segments.length === 0 || segments.some((segment) => segment === "." || segment === "..")) {
    return DEFAULT_LEARN_ADMIN_LOGIN_PATH;
  }
  return `/${segments.join("/")}`;
}

export function isLearnAdminLoginRoute(requestedPath: string, loginPath = getLearnAdminLoginPath()): boolean {
  return requestedPath.replace(/\/+$/, "") === loginPath;
}
