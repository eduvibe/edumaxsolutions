// Keep the Edumax Bravo staff console and the Bravo Central licensing dashboard on
// independent entry paths. Both authenticate staff, but they are different products.
import { notFound } from "next/navigation";
import { BravoConsoleClient } from "@/components/bravo/BravoConsoleClient";
import { VendorDashboard } from "@/components/bravo-central/VendorDashboard";
import { getConsolePath } from "@/lib/bravo/consolePath";
import { getRegistryDashboardPath } from "@/lib/bravo/registryDashboardPath";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  const requested = "/" + (slug ?? []).join("/");
  return {
    title: requested === getRegistryDashboardPath() || requested.startsWith(getRegistryDashboardPath() + "/")
      ? "Bravo Central Registry"
      : "Learning Centre",
    robots: { index: false, follow: false, noarchive: true },
  };
}

export default async function StaffEntryPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  const requested = "/" + (slug ?? []).join("/");
  const registryPath = getRegistryDashboardPath();
  if (requested === registryPath || requested.startsWith(registryPath + "/")) {
    return <VendorDashboard basePath={registryPath} />;
  }
  if (requested === getConsolePath()) return <BravoConsoleClient />;
  notFound();
}
