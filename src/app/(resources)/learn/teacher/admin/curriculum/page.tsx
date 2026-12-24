import { getLearnAdminLoginRedirectPath } from "@/lib/platform/adminLoginPath";
import { getPlatformRole, hasEditorialAccess } from "@/lib/platform/session";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AdminCurriculumClient } from "@/components/platform/AdminCurriculumClient";

export const metadata = {
  title: "Curriculum",
};

export default async function AdminCurriculumPage() {
  if (!hasEditorialAccess(await getPlatformRole())) {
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
            <span>Curriculum</span>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white">Curriculum</h1>
          <p className="max-w-2xl text-sm text-black/70 dark:text-white/70">
            Manage curriculum subjects, class-specific topics, and outlined subtopics or lessons. Imported catalogue entries retain their NERDC theme, learning outcome, source, and revision.
          </p>
        </header>

        <AdminCurriculumClient />
      </div>
    </div>
  );
}

