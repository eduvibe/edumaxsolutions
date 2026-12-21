import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { LearnSubjectIcon } from "@/components/platform/LearnSubjectIcon";
import { sectionNames, type LearnSection } from "@/lib/platform/learnCatalog";
import type { Subject } from "@/lib/platform/types";

type Card = Subject & { topics: number; subtopics: number };
const sections: LearnSection[] = ["primary", "jss", "sss"];

export function SubjectBrowser({ section, subjects, page, totalPages, total }: {
  section: LearnSection; subjects: Card[]; page: number; totalPages: number; total: number;
}) {
  const pageHref = (n: number) => `/learn/subjects?section=${section}&page=${n}`;
  return (
    <div className="bg-[#f9f3ee] dark:bg-[#111827]">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <nav aria-label="School level" className="rounded-2xl border border-black/10 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5">
          <div className="mb-3 text-xs font-bold uppercase tracking-wider text-black/60 dark:text-white/60">School level</div>
          <div className="grid grid-cols-3 gap-2">
            {sections.map((s) => (
              <Link key={s} prefetch={false} href={`/learn/subjects?section=${s}`}
                aria-current={section === s ? "page" : undefined}
                className={`flex min-h-11 items-center justify-center rounded-lg px-2 text-center text-sm font-semibold ${section === s
                  ? "bg-black text-white dark:bg-white dark:text-black"
                  : "bg-black/5 hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15"}`}>
                {sectionNames[s]}
              </Link>
            ))}
          </div>
        </nav>
        <div className="mt-8">
          <h1 className="text-4xl font-extrabold tracking-tight">{sectionNames[section]} subjects</h1>
          <p className="mt-2 text-sm text-black/65 dark:text-white/65">
            Choose a subject to browse its topics by class. {total} subjects available.
          </p>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {subjects.map((s) => (
            <Link key={s.id} prefetch={false} href={`/learn/subjects/${s.slug}?section=${section}`}
              className="rounded-xl border border-black/15 bg-white/35 p-5 transition-colors hover:bg-white/70 dark:border-white/15 dark:bg-white/5 dark:hover:bg-white/10">
              <LearnSubjectIcon slug={s.slug} className="h-9 w-9" />
              <h2 className="mt-4 text-lg font-bold">{s.name}</h2>
              <p className="mt-4 text-sm text-black/65 dark:text-white/65">{s.topics} topics · {s.subtopics} subtopics</p>
            </Link>
          ))}
        </div>
        {subjects.length === 0 && <p className="mt-6">No subjects are available for this level yet.</p>}
        {totalPages > 1 && (
          <nav aria-label="Subject pages" className="mt-8 flex items-center justify-between gap-3 text-sm font-semibold">
            {page > 1 ? <Link prefetch={false} href={pageHref(page - 1)} className="inline-flex items-center gap-1"><ChevronLeft className="h-4 w-4" /> Previous</Link> : <span />}
            <span>Page {page} of {totalPages}</span>
            {page < totalPages ? <Link prefetch={false} href={pageHref(page + 1)} className="inline-flex items-center gap-1">Next <ChevronRight className="h-4 w-4" /></Link> : <span />}
          </nav>
        )}
      </div>
    </div>
  );
}
