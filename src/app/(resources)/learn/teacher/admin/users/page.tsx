import { getLearnAdminLoginRedirectPath } from "@/lib/platform/adminLoginPath";
import { getPlatformRole } from "@/lib/platform/session";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AdminUsersClient } from "@/components/platform/AdminUsersClient";

export const metadata = {
  title: "Users",
};

export default async function AdminUsersPage() {
  if ((await getPlatformRole()) !== "admin") {
    redirect(getLearnAdminLoginRedirectPath());
  }

  return (
    <div className="bg-[#f3edf6] dark:bg-[#0b0f14]">
      <div className="mx-auto max-w-6xl px-4 py-10 space-y-6">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-black/80 dark:text-white/80">
            <Link href="/learn/teacher/admin" className="hover:underline underline-offset-4" prefetch={false}>
              Editorial dashboard
            </Link>
            <span className="text-black/40 dark:text-white/40">•</span>
            <span>Users</span>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white">Users</h1>
          <p className="max-w-2xl text-sm text-black/70 dark:text-white/70">
            View registered users and manage roles and access. Admin access required.
          </p>
        </header>

        <AdminUsersClient />
      </div>
    </div>
  );
}

