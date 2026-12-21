import { TutorAuthForm } from "@/components/platform/TutorAuthForm";
import { getPlatformPublicEnv } from "@/lib/platform/env";
import { getLearnAdminLoginPath } from "@/lib/platform/adminLoginPath";
import Link from "next/link";

export function TutorLoginContent({ staffOnly = false }: { staffOnly?: boolean }) {
  const env = getPlatformPublicEnv();
  const adminLoginPath = getLearnAdminLoginPath();

  return (
    <div className="min-h-[calc(100vh-64px)] bg-[#f6f2ed] px-4 py-12 dark:bg-[#0b0f14] md:py-16">
      <section className="mx-auto w-full max-w-md rounded-2xl border border-black/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5 md:p-8">
        <Link href="/learn" className="text-sm font-semibold text-black/60 hover:text-black hover:underline dark:text-white/60 dark:hover:text-white">
          ← EduMax Learn
        </Link>
        <header className="mt-7 space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-black/50 dark:text-white/50">
            {staffOnly ? "EduMax staff access" : "Teacher access"}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-black dark:text-white">
            {staffOnly ? "Sign in" : "Teacher sign in"}
          </h1>
          <p className="text-sm leading-6 text-black/65 dark:text-white/65">
            {staffOnly
              ? "Use your assigned editor or administrator account."
              : "Sign in to access lesson plans, editable teaching resources and quizzes."}
          </p>
        </header>

        {staffOnly && !adminLoginPath ? (
          <p role="alert" className="mt-5 rounded-lg border border-red-500/30 bg-red-50 p-3 text-sm leading-6 text-red-900 dark:bg-red-950/30 dark:text-red-200">
            Staff sign-in URL is not configured. Set a valid LEARN_ADMIN_LOGIN_PATH in the deployment environment; no public staff login URL has been selected.
          </p>
        ) : null}

        <div className="mt-7">
          {(!staffOnly || adminLoginPath) ? <TutorAuthForm staffOnly={staffOnly} /> : null}
          {!env.supabaseConfigured && (!staffOnly || adminLoginPath) ? (
            <p className="mt-4 rounded-lg border border-amber-500/30 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              Sign-in is temporarily unavailable because authentication is not configured.
            </p>
          ) : null}
        </div>

        {!staffOnly ? (
          <p className="mt-6 border-t border-black/10 pt-5 text-sm text-black/65 dark:border-white/10 dark:text-white/65">
            Need a teacher account? <Link href="/learn/teacher/apply" className="font-semibold underline underline-offset-4">Apply here</Link>.
          </p>
        ) : null}
      </section>
    </div>
  );
}
