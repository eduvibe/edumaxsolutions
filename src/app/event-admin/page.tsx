import type { Metadata } from "next";
import { ProgramAdminPortal } from "@/components/platform/ProgramAdminPortal";

export const metadata: Metadata = {
  title: "Event Program Dashboard | EduMax",
  robots: { index: false, follow: false },
};

export default function EventAdminPage() {
  return <ProgramAdminPortal/>;
}
