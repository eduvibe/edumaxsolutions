import type { SchemeClassLevel, SchemeTerm } from "@/lib/platform/types";
import { digitalTechnologiesJSS1Term1 } from "@/lib/platform/digital-technologies-jss1-term1";
import { digitalTechnologiesJSS23Term1 } from "@/lib/platform/digital-technologies-jss23-term1";
import { digitalTechnologiesSSTerm1 } from "@/lib/platform/digital-technologies-ss-term1";
import { ArrowRight, BookOpen, CheckCircle2 } from "lucide-react";
import Link from "next/link";

type ClassChoice = SchemeClassLevel | "all";
type Section = "jss" | "sss";
const classesBySection: Record<Section, Array<{ value: SchemeClassLevel; label: string }>> = {
  jss: [
    { value: "JSS1", label: "JSS 1" },
    { value: "JSS2", label: "JSS 2" },
    { value: "JSS3", label: "JSS 3" },
  ],
  sss: [
    { value: "SS1", label: "SSS 1" },
    { value: "SS2", label: "SSS 2" },
    { value: "SS3", label: "SSS 3" },
  ],
};
const allLessons = [...digitalTechnologiesJSS1Term1, ...digitalTechnologiesJSS23Term1, ...digitalTechnologiesSSTerm1];

export function DigitalTechnologiesTermBrowser({
  classChoice,
  term,
  section,
}: {
  classChoice: ClassChoice;
  term: SchemeTerm;
  section: Section;
}) {
  const classes = classesBySection[section];
  const selectedClasses = classChoice === "all" ? classes.map((item) => item.value) : [classChoice];
  const lessons = allLessons.filter((item) => selectedClasses.includes(item.classLevel));
  const firstTermSelected = term === "First Term";
  const visibleLessons = firstTermSelected ? lessons : [];
  const sectionName = section === "jss" ? "junior secondary" : "senior secondary";

  return (
    <main className="min-h-[65vh] bg-[#e7eefc] dark:bg-[#0b0f14]">
      <div className="mx-auto max-w-5xl space-y-7 px-4 py-8 sm:px-6 sm:py-10">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <Link href="/learn" prefetch={false} className="hover:underline">Learn</Link><span aria-hidden="true">›</span>
          <Link href={`/learn/subjects?section=${section}`} prefetch={false} className="hover:underline">{section === "jss" ? "Junior" : "Senior"} secondary subjects</Link><span aria-hidden="true">›</span>
          <span aria-current="page" className="font-semibold text-slate-950 dark:text-white">Digital Technologies</span>
        </nav>

        <header className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-sm font-bold text-indigo-800 dark:text-indigo-200">Nigerian {sectionName} · First term</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white sm:text-4xl">Digital Technologies</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">An EduMax-authored lesson batch aligned to the supplied Nigerian scheme sequence. Choose a class, then open a lesson to explore its objectives, explanation and quizzes.</p>
          </div>
          <span className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 shadow-sm dark:bg-white/10 dark:text-slate-200">{visibleLessons.length} lessons</span>
        </header>

        <div className="flex flex-wrap gap-2" aria-label="Choose class">
          {classes.map((item) => (
            <Link key={item.value} href={`/learn/subjects/digital-technologies?section=${section}&class=${item.value}&term=${encodeURIComponent(term)}`} prefetch={false} aria-current={classChoice === item.value ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-semibold transition ${classChoice === item.value ? "border-indigo-900 bg-indigo-900 text-white" : "border-black/10 bg-white text-slate-700 hover:border-indigo-300 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"}`}>
              {item.label}
            </Link>
          ))}
          <Link href={`/learn/subjects/digital-technologies?section=${section}&class=all&term=${encodeURIComponent(term)}`} prefetch={false} aria-current={classChoice === "all" ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-semibold transition ${classChoice === "all" ? "border-indigo-900 bg-indigo-900 text-white" : "border-black/10 bg-white text-slate-700 hover:border-indigo-300 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"}`}>
            All classes
          </Link>
        </div>

        {!firstTermSelected ? (
          <div role="status" className="rounded-xl border border-amber-400/40 bg-amber-50 p-5 text-sm leading-6 text-amber-950 dark:bg-amber-950/25 dark:text-amber-100">
            The locally authored lesson batch currently covers First Term. Choose First Term to view these lessons; other terms remain in the live scheme when Supabase is connected.
          </div>
        ) : null}

        {firstTermSelected && visibleLessons.length > 0 ? (
          <div className="space-y-6">
            {selectedClasses.map((level) => {
              const levelLessons = visibleLessons.filter((item) => item.classLevel === level);
              if (!levelLessons.length) return null;
              const classLabel = classes.find((item) => item.value === level)?.label ?? level;
              return (
                <section key={level} aria-label={`${classLabel} Digital Technologies lessons`} className="space-y-3">
                  {selectedClasses.length > 1 ? <h2 className="text-lg font-bold text-slate-950 dark:text-white">{classLabel}</h2> : null}
                  <ol className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm dark:border-white/10 dark:bg-white/5">
                    {levelLessons.map((item) => (
                      <li key={`${item.classLevel}-${item.week}`} className="border-b border-black/10 last:border-0 dark:border-white/10">
                        <Link href={`/learn/scheme/digital-technologies-${item.classLevel}-week-${item.week}`} prefetch={false} className="group flex min-h-[72px] items-center gap-4 px-4 py-4 transition-colors hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-700 dark:hover:bg-white/[0.06]">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e7eefc] text-sm font-extrabold text-slate-900 dark:bg-white/10 dark:text-white"><BookOpen className="h-4 w-4" /></span>
                          <span className="min-w-0 flex-1"><span className="block font-bold text-slate-950 dark:text-white">{item.title}</span><span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">Week {item.week} · {item.exitQuiz.length} exit-check questions · Video link pending review</span></span>
                          <CheckCircle2 className="hidden h-4 w-4 shrink-0 text-emerald-700 sm:block" aria-label="Lesson content ready" />
                          <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ol>
                </section>
              );
            })}
          </div>
        ) : firstTermSelected ? (
          <div role="status" className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600 dark:border-white/20 dark:bg-white/5 dark:text-slate-300">No authored lessons are available for this class yet.</div>
        ) : null}

        <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">This offline preview uses the authored EduMax batch. Video links remain unpublished until reviewed. Live scheme records continue to come from the curriculum database when connected.</p>
      </div>
    </main>
  );
}
