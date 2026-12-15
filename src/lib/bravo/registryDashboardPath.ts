// Bravo Central's operator dashboard entry point is independent of BRAVO_CONSOLE_PATH.
// The default is a distinct Vercel route; this path is not an authentication control.
const DEFAULT_REGISTRY_DASHBOARD_PATH = "/bravo-central/dashboard";

export function getRegistryDashboardPath(env: Record<string, string | undefined> = process.env): string {
  const raw = env.BRAVO_REGISTRY_DASHBOARD_PATH?.trim();
  const path = raw && raw.startsWith("/") ? raw : DEFAULT_REGISTRY_DASHBOARD_PATH;
  return path.replace(/\/+$/, "") || DEFAULT_REGISTRY_DASHBOARD_PATH;
}

export function isRegistryDashboardRoute(requestedPath: string, dashboardPath = getRegistryDashboardPath()): boolean {
  return requestedPath === dashboardPath || requestedPath.startsWith(`${dashboardPath}/`);
}
