import { getPlatformRole, hasTutorAccess } from "@/lib/platform/session";
import { ArrowUpRight, BookOpen, FileText, Lightbulb, Notebook, Presentation, Upload } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Teacher Resources",
};

const resources = [
  {
    href: "/learn/subjects?section=primary",
    icon: BookOpen,
    title: "Browse lesson resources",
    description: "Explore subjects, lesson notes, topics and classroom-ready learning content.",
  },
  {
    href: "/learn/templates",
    icon: Presentation,
    title: "Editable slides and templates",
    description: "Find editable slide decks, worksheets and other materials for your classes.",
  },
  {
    href: "/learn/teacher/topic-notes",
    icon: Notebook,
    title: "Suggest a note update",
    description: "Optional: suggest improvements to lesson notes for editorial review.",
  },
  {
    href: "/learn/teacher/create-question",
    icon: Lightbulb,
    title: "Optional: suggest practice questions",
    description: "Share questions and learning activities linked to curriculum topics for review."
  },
  {
    href: "/learn/teacher/upload-template?type=slides",
    icon: Upload,
    title: "Optional: share a teaching resource",
    description: "Submit slides, worksheets and other editable classroom materials for review."
  },
  {
    href: "/learn/contribute",
    icon: FileText,
    title: "Optional: send a contribution",
    description: "Share a lesson idea or resource with EduMax for review."
  },
];

export default async function TeacherResourcesPage() {
  if (!hasTutorAccess(await getPlatformRole())) redirect("/learn/teacher/login");

  return (
    <div className="min-h-[60vh] bg-[#f9f3ee] dark:bg-[#0b0f14]">
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 md:py-14">
        <header className="max-w-3xl space-y-3">
          <p className="text-sm font-semibold text-black/55 dark:text-white/55">For teachers</p>
          <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white md:text-5xl">Teacher resources</h1>
          <p className="text-base leading-7 text-black/70 dark:text-white/70">
            Access lesson plans, editable classroom materials, worksheets and quizzes. Sharing or contributing content is entirely optional.
          </p>
        </header>

        <section aria-label="Teacher resources and contribution tools" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resources.map(({ href, icon: Icon, title, description }) => (
            <Link
              key={href}
              href={href}
              className="group flex min-h-48 flex-col rounded-2xl border border-black/10 bg-white/70 p-5 transition-colors hover:border-black/20 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:hover:border-white/20 dark:hover:bg-white/10"
              prefetch={false}
            >
              <span className="mb-5 flex h-10 w-10 items-center justify-center rounded-xl bg-black/5 text-black dark:bg-white/10 dark:text-white">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="flex items-center gap-2 text-base font-bold text-black dark:text-white">
                {title}
                <ArrowUpRight className="h-4 w-4 opacity-50 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
              </h2>
              <p className="mt-2 text-sm leading-6 text-black/70 dark:text-white/70">{description}</p>
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
