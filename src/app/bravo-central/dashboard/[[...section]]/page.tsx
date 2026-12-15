import { notFound } from "next/navigation";
import { VendorDashboard } from "@/components/bravo-central/VendorDashboard";
import { getRegistryDashboardPath } from "@/lib/bravo/registryDashboardPath";

const DEFAULT_DASHBOARD_PATH = "/bravo-central/dashboard";

export const dynamic = "force-dynamic";

/**
 * Give Bravo Central an explicit Next.js route instead of relying only on the root catch-all.
 * This keeps it registered alongside independent routes such as /event-admin and /programs/*.
 */
export default function BravoCentralDashboardPage() {
  const dashboardPath = getRegistryDashboardPath();
  if (dashboardPath !== DEFAULT_DASHBOARD_PATH) notFound();

  return <VendorDashboard basePath={DEFAULT_DASHBOARD_PATH} />;
}
