import { TutorLoginContent } from "@/components/platform/TutorLoginContent";
import { getLearnAdminLoginPath } from "@/lib/platform/adminLoginPath";
import { notFound } from "next/navigation";

export const metadata = {
  title: "EduMax Learn staff access",
};

type PageProps = {
  params: Promise<{ requestedPath: string[] }>;
};

export default async function AdminLoginPathPage({ params }: PageProps) {
  const { requestedPath } = await params;
  const path = `/learn/admin/${requestedPath.join("/")}`;
  const configuredPath = getLearnAdminLoginPath();

  // With no valid setting, explain the configuration problem at the likely admin
  // URL namespace instead of silently selecting a login URL or returning a 404.
  if (!configuredPath) return <TutorLoginContent staffOnly />;
  if (path === configuredPath) return <TutorLoginContent staffOnly />;
  notFound();
}
