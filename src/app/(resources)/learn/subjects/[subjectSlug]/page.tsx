import Link from "next/link";
import { ArrowRight, ChevronLeft } from "lucide-react";
import { CreateTopicDialog } from "@/components/platform/CreateTopicDialog";
import { LearnSubjectIcon } from "@/components/platform/LearnSubjectIcon";
import { getPlatformRole } from "@/lib/platform/session";
import { isLearnSection, learnSubject, learnSubjectTopics, sectionNames, type LearnTopic } from "@/lib/platform/learnCatalog";
import { notFound, redirect } from "next/navigation";

type Props = {
  params: Promise<{ subjectSlug: string }>;
  searchParams: Promise<{ section?: string }>;
};

export async function generateMetadata({ params }: Pick<Props, "params">) {
  const { subjectSlug } = await params;
  const subject = await learnSubject(subjectSlug);
  return { title: subject ? `${subject.name} Lesson Topics and Notes | EduMax Learn` : "Subjects | EduMax Learn",
    description: subject ? `Browse Nigerian school ${subject.name} topics by class, with available lesson notes, objectives and online practice.` : undefined };
}

function classOrder(label: string) {
  const match = /^(Primary|JSS|SSS|Year)\s+(\d+)$/i.exec(label);
  if (!match) return 1000;
  const bases: Record<string, number> = { primary: 0, jss: 10, sss: 20, year: 30 };
  const base = bases[match[1].toLowerCase()] ?? 100;
  return base + Number(match[2]);
}

export default async function SubjectPage({ params, searchParams }: Props) {
  const [{ subjectSlug }, query] = await Promise.all([params, searchParams]);
  const section = isLearnSection(query.section) ? query.section : undefined;
  const subject = await learnSubject(subjectSlug);
  if (!subject) notFound();
  if (subject.slug !== subjectSlug) redirect(`/learn/subjects/${subject.slug}${section ? `?section=${section}` : ""}`);
  const [topics, role] = await Promise.all([learnSubjectTopics(subject.slug, section), getPlatformRole()]);
  const groups = new Map<string, LearnTopic[]>();
  for (const topic of topics) {
    const label = topic.yearGroup || "Other topics";
    groups.set(label, [...(groups.get(label) ?? []), topic]);
  }
  const classes = [...groups.entries()].sort(([a], [b]) => classOrder(a) - classOrder(b) || a.localeCompare(b));

  return (
    <div className="bg-[#e7eefc] dark:bg-[#0b0f14]">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <Link prefetch={false} href={`/learn/subjects${section ? `?section=${section}` : ""}`}
          className="inline-flex items-center gap-1 text-sm font-semibold hover:underline">
          <ChevronLeft className="h-4 w-4" /> Change subject
        </Link>
        <div className="mt-7 flex items-center gap-4">
          <div className="rounded-2xl bg-[#b7c6ff] p-4 text-black">
            <LearnSubjectIcon slug={subject.slug} className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">{subject.name}</h1>
            {section && <p className="mt-1 text-sm text-black/65 dark:text-white/65">{sectionNames[section]}</p>}
          </div>
        </div>
        {classes.length > 0 && (
          <nav aria-label="Jump to class" className="mt-7 flex flex-wrap gap-2">
            {classes.map(([label], i) => <a key={label} href={`#class-${i}`}
              className="rounded-full border border-black/15 bg-white/50 px-4 py-2 text-sm font-semibold hover:bg-white dark:border-white/15 dark:bg-white/10">
              {label}
            </a>)}
          </nav>
        )}
        {classes.map(([label, items], i) => (
          <section key={label} id={`class-${i}`} className="mt-9 scroll-mt-24">
            <div className="flex items-baseline gap-3">
              <h2 className="text-2xl font-bold">{label}</h2>
              <span className="text-sm text-black/65 dark:text-white/65">{items.length} topics</span>
            </div>
            <div className="mt-3 divide-y divide-black/10 overflow-hidden rounded-xl border border-black/10 bg-white/40 dark:divide-white/10 dark:border-white/10 dark:bg-white/5">
              {items.sort((a, b) => a.name.localeCompare(b.name)).map((topic) => (
                <Link key={topic.id} prefetch={false} href={`/learn/topics/${topic.slug}`}
                  className="flex items-center gap-3 px-4 py-4 hover:bg-white/60 dark:hover:bg-white/10">
                  <span className="min-w-0 flex-1 font-semibold">{topic.name}</span>
                  <span className="shrink-0 text-xs text-black/65 dark:text-white/65">{topic.subtopics} subtopics</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>
              ))}
            </div>
          </section>
        ))}
        {classes.length === 0 && <p className="mt-8">Topics for this subject are being prepared.</p>}
        {role === "teacher" && (
          <aside className="mt-8 rounded-xl border border-black/10 p-4 dark:border-white/10">
            <h2 className="mb-3 font-semibold">Teacher tools</h2>
            <CreateTopicDialog subjectSlug={subject.slug} defaultSchoolSection={section ?? "jss"} />
            <div className="mt-3 flex flex-wrap gap-3 text-sm font-semibold">
              {[
                ["Upload slides", "/learn/teacher/upload-template?type=slides"],
                ["Upload worksheet", "/learn/teacher/upload-template?type=worksheet"],
                ["Create quiz", `/learn/teacher/create-question?subjectSlug=${encodeURIComponent(subject.slug)}`],
                ["Create essay", `/learn/teacher/create-essay?subjectSlug=${encodeURIComponent(subject.slug)}`],
                ["Create note", `/learn/teacher/notes/create?subjectSlug=${encodeURIComponent(subject.slug)}`],
              ].map(([label, href]) => <Link key={href} href={href} className="underline underline-offset-4">{label}</Link>)}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
