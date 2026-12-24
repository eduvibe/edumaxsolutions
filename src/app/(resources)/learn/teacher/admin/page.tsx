import { getLearnAdminLoginRedirectPath } from "@/lib/platform/adminLoginPath";
import { getPlatformRole, hasEditorialAccess } from "@/lib/platform/session";
import { BookOpen, ClipboardCheck, Settings2, Users, UsersRound } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata = {
  title: "EduMax Editorial Dashboard",
};

const workspaces = [
  {
    href: "/learn/teacher/admin/content-submissions",
    icon: ClipboardCheck,
    title: "Review contributions",
    description: "Review teacher submissions and community suggestions before they are prepared for publication.",
    group: "Editorial work",
    label: "Editorial review",
  },
  {
    href: "/learn/teacher/admin/curriculum",
    icon: BookOpen,
    title: "Prepare learning materials",
    description: "Maintain subjects, topics, lessons and the curriculum structure behind EduMax Learn.",
    group: "Editorial work",
    label: "Curriculum & resources",
  },
  {
    href: "/learn/teacher/admin/invites",
    icon: UsersRound,
    title: "Manage teacher access",
    description: "Create and manage invitations for educators contributing to the learning library.",
    group: "Administrator operations",
    label: "Teacher access",
  },
  {
    href: "/learn/teacher/admin/users",
    icon: Users,
    title: "Manage users and roles",
    description: "Manage user access and platform roles. Administrative actions remain role-protected.",
    group: "Administrator operations",
    label: "Platform operations",
  },
];

export default async function AdminPage() {
  const role = await getPlatformRole();
  if (!hasEditorialAccess(role)) {
    redirect(getLearnAdminLoginRedirectPath());
  }
  const visibleGroups = role === "admin" ? ["Editorial work", "Administrator operations"] as const : ["Editorial work"] as const;

  return (
    <div className="min-h-[60vh] bg-[#f3edf6] dark:bg-[#0b0f14]">
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 md:py-14">
        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-black/65 dark:text-white/65">
            <Link href="/learn" className="hover:underline underline-offset-4" prefetch={false}>EduMax Learn</Link>
            <span aria-hidden="true">/</span>
            <span className="text-black dark:text-white">Editorial dashboard</span>
          </div>
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/60 px-3 py-1 text-xs font-semibold text-black/70 dark:border-white/10 dark:bg-white/5 dark:text-white/70">
              <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
              EduMax editorial workspace
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white md:text-5xl">Editorial dashboard</h1>
            <p className="max-w-2xl text-base leading-7 text-black/70 dark:text-white/70">
              Review contributions, prepare learning materials and manage the operations behind the EduMax Learn library. Teachers use their own learning and contribution experience; this workspace is for EduMax editorial work.
            </p>
          </div>
        </header>

        <section aria-label="Editorial and administrator workspaces" className="space-y-10">
          {visibleGroups.map((group) => (
            <div key={group} className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-xl font-bold tracking-tight text-black dark:text-white">{group}</h2>
                <p className="text-sm text-black/65 dark:text-white/65">
                  {group === "Editorial work"
                    ? "EduMax editors review contributions, prepare learning materials and publish reviewed resources."
                    : "EduMax administrators manage teacher access, user roles and the operations of the platform."}
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {workspaces.filter((workspace) => workspace.group === group).map(({ href, icon: Icon, title, description, label }) => (
                  <Link
                    key={href}
                    href={href}
                    className="group rounded-2xl border border-black/10 bg-white/60 p-6 transition-colors hover:border-black/20 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:hover:border-white/20 dark:hover:bg-white/10"
                    prefetch={false}
                  >
                    <div className="flex items-start gap-4">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-black/5 text-black dark:bg-white/10 dark:text-white">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 space-y-2">
                        <div className="text-xs font-semibold uppercase tracking-wide text-black/50 dark:text-white/50">{label}</div>
                        <h3 className="text-lg font-bold tracking-tight text-black dark:text-white group-hover:underline group-hover:underline-offset-4">{title}</h3>
                        <p className="text-sm leading-6 text-black/70 dark:text-white/70">{description}</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </section>

        <p className="flex items-start gap-3 rounded-xl border border-black/10 bg-white/40 p-4 text-sm leading-6 text-black/65 dark:border-white/10 dark:bg-white/5 dark:text-white/65">
          <Settings2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Teacher access stays in the Learn experience. Editorial and administrator actions require the appropriate EduMax account role.
        </p>
      </div>
    </div>
  );
}
