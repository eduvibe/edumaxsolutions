import { ContentContributionForm } from "@/components/platform/ContentContributionForm";
import { getPlatformPublicEnv, getPlatformServerEnv } from "@/lib/platform/env";

export const metadata = { title: "Contribute learning content" };

export default function ContributePage() {
  const publicEnv = getPlatformPublicEnv();
  const serverEnv = getPlatformServerEnv();
  const available = publicEnv.platformMode === "supabase" && publicEnv.supabaseConfigured && Boolean(serverEnv.supabase.serviceRoleKey);
  return (
    <div className="bg-[#f9f3ee] dark:bg-[#0b0f14]">
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-10">
        <header className="space-y-3">
          <div className="text-sm font-semibold text-black/60 dark:text-white/60">For Nigerian teachers</div>
          <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white">Contribute lesson content</h1>
          <p className="text-sm leading-6 text-black/70 dark:text-white/70">Share your subject knowledge with EduMax. Our team reviews submissions and, if selected, rewrites and formats them into the published resource pack. Submitting content does not publish it or create an account.</p>
          <p className="rounded-xl border border-black/10 bg-white/70 p-4 text-sm leading-6 text-black/70 dark:border-white/10 dark:bg-white/5 dark:text-white/70">Text only: do not upload files, paste code, or include pupil names or personal information. Source references are stored as plain text and are not opened automatically.</p>
        </header>
        <ContentContributionForm available={available} />
      </div>
    </div>
  );
}
