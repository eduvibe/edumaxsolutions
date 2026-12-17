"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

const Dashboard = dynamic(
  () =>
    import("../../../services/bravo-central/dashboard/web/registry-app.jsx").then((module) =>
      module.Dashboard as ComponentType<{ basePath?: string }>,
    ),
  {
    ssr: false,
    loading: () => (
      <main className="min-h-screen bg-[#f7f8fa] p-8 text-center text-slate-700">
        Opening Bravo Central…
      </main>
    ),
  },
);

export function VendorDashboard({ basePath }: { basePath: string }) {
  return <Dashboard basePath={basePath} />;
}
