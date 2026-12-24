import { getLearnAdminLoginRedirectPath } from "@/lib/platform/adminLoginPath";
import { ContentSubmissionReview } from "@/components/platform/ContentSubmissionReview";
import { getPlatformRole, hasEditorialAccess } from "@/lib/platform/session";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata = { title: "Content submissions" };

export default async function ContentSubmissionsPage() {
  if (!hasEditorialAccess(await getPlatformRole())) redirect(getLearnAdminLoginRedirectPath());
  return (
    <div className="bg-[#f3edf6] dark:bg-[#0b0f14]">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10">
        <nav aria-label="Breadcrumb" className="text-sm font-semibold text-black/70 dark:text-white/70">
          <Link href="/learn/teacher/admin" className="hover:underline" prefetch={false}>Editorial dashboard</Link><span className="px-2">/</span><span>Content submissions</span>
        </nav>
        <header className="space-y-2">
          <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white">Content submissions</h1>
          <p className="max-w-3xl text-sm leading-6 text-black/70 dark:text-white/70">Private review queue. Submitted text is not published automatically; approved ideas still need EduMax editing and formatting.</p>
        </header>
        <ContentSubmissionReview />
      </div>
    </div>
  );
}
