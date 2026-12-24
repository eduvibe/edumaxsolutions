import { Button } from "@/components/ui/button";
import { getPlatformRole, hasTutorAccess } from "@/lib/platform/session";
import { getSchemeWeekDetailsById } from "@/lib/platform/store";
import { canonicalSchemeSubjectSlug, displaySchemeSubjectName } from "@/lib/platform/scheme-subjects";
import { ArrowLeft, Download, FileQuestion, FileText } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

function sourceDetails(details: Record<string, unknown>) {
  const hidden = new Set(["page", "week", "topic", "topics", "theme / topic", "thème / unité", "content", "content_items", "cells"]);
  return Object.entries(details)
    .filter(([key, value]) => !hidden.has(key.toLowerCase()) && value !== null && value !== undefined && value !== "")
    .map(([key, value]) => ({
      label: key.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()),
      value: Array.isArray(value) ? value.map(String).join(" · ") : typeof value === "string" ? value : JSON.stringify(value),
    }));
}

type PageProps = { params: Promise<{ weekId: string }> };

export default async function SchemeTopicPage({ params }: PageProps) {
  const { weekId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(weekId)) notFound();
  const [week, role] = await Promise.all([getSchemeWeekDetailsById(weekId), getPlatformRole()]);
  if (!week) notFound();

  const teacher = hasTutorAccess(role);
  const subjectSlug = canonicalSchemeSubjectSlug(week.subjectSlug);
  const subjectName = displaySchemeSubjectName(week.subjectSlug, week.subjectName);
  const backHref = `/learn/subjects/${encodeURIComponent(subjectSlug)}?section=${week.schoolSection}&class=${week.classLevel}&term=${encodeURIComponent(week.term)}`;
  const extras = teacher ? sourceDetails(week.details) : [];

  return (
    <main className="min-h-[70vh] bg-[#e7eefc] dark:bg-[#0b0f14]">
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-10">
        <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-semibold text-black/70 hover:underline dark:text-white/70">
          <ArrowLeft className="h-4 w-4" /> Back to {subjectName} scheme
        </Link>

        <header className="space-y-3">
          <p className="text-sm font-semibold text-black/60 dark:text-white/60">{week.classLevel} · {week.term} · Week {week.weekNumber ?? week.sequenceNumber}</p>
          <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white md:text-5xl">{week.topic.trim() || `Week ${week.sequenceNumber}`}</h1>
          <p className="text-sm text-black/65 dark:text-white/65">{subjectName} · Nigerian Scheme of Work</p>
        </header>

        <section className="rounded-2xl border border-black/10 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5 sm:p-8" aria-labelledby="topic-content-title">
          <h2 id="topic-content-title" className="text-xl font-bold text-black dark:text-white">Topic content</h2>
          {week.subtopics.length ? (
            <ol className="mt-5 list-decimal space-y-3 pl-6 text-base leading-7 text-black/80 dark:text-white/80">
              {week.subtopics.map((subtopic, index) => <li key={`${week.id}-${index}`}>{subtopic}</li>)}
            </ol>
          ) : week.content.trim() ? (
            <p className="mt-5 whitespace-pre-line text-base leading-7 text-black/80 dark:text-white/80">{week.content}</p>
          ) : (
            <p className="mt-4 text-sm text-black/60 dark:text-white/60">No detailed breakdown was included for this entry in the imported scheme.</p>
          )}
          <p className="mt-6 border-t border-black/10 pt-4 text-xs leading-5 text-black/50 dark:border-white/10 dark:text-white/50">
            This is the imported curriculum outline. A separate lesson note or quiz is shown only when one has been authored and published for this topic.
            {week.sourcePage ? ` Source document page ${week.sourcePage}.` : ""}
          </p>
        </section>

        {teacher ? (
          <section className="space-y-4 rounded-2xl border border-black/10 bg-white/55 p-6 dark:border-white/10 dark:bg-white/5" aria-labelledby="teacher-options-title">
            <div>
              <h2 id="teacher-options-title" className="text-xl font-bold text-black dark:text-white">Teacher options</h2>
              <p className="mt-1 text-sm text-black/60 dark:text-white/60">Create teaching materials for this unit, or download the imported scheme breakdown.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="secondary"><Link href={`/api/curriculum/scheme-weeks/${encodeURIComponent(week.id)}/download`}><Download className="mr-2 h-4 w-4" />Download scheme outline (.zip)</Link></Button>
              <Button asChild variant="secondary"><Link href={`/learn/teacher/notes/create?subjectSlug=${encodeURIComponent(subjectSlug)}`}><FileText className="mr-2 h-4 w-4" />Create note</Link></Button>
              <Button asChild variant="secondary"><Link href={`/learn/teacher/create-question?subjectSlug=${encodeURIComponent(subjectSlug)}`}><FileQuestion className="mr-2 h-4 w-4" />Create quiz</Link></Button>
            </div>
            {extras.length ? (
              <details className="border-t border-black/10 pt-4 dark:border-white/10">
                <summary className="cursor-pointer text-sm font-semibold text-black/70 underline underline-offset-4 dark:text-white/70">Imported source fields</summary>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                  {extras.map(({ label, value }) => <div key={label}><dt className="text-xs font-bold uppercase tracking-wide text-black/50 dark:text-white/50">{label}</dt><dd className="mt-1 whitespace-pre-line text-sm leading-6 text-black/75 dark:text-white/75">{value}</dd></div>)}
                </dl>
              </details>
            ) : null}
          </section>
        ) : null}
      </div>
    </main>
  );
}
