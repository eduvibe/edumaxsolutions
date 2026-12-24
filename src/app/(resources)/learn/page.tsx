import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  searchCurriculumTopics,
  listRecentNotes,
  listCurriculumSubjects,
  getCurriculumTopicCountBySubjectSlug,
} from "@/lib/platform/store";
import { ArrowRight, BookOpen, GraduationCap, School } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export const metadata = {
  title: "Learn",
};

type PageProps = {
  searchParams?: Promise<{ q?: string }>;
};

export default async function LearnPage({ searchParams }: PageProps) {
  const sp = searchParams ? await searchParams : undefined;
  const q = sp?.q?.trim() ?? "";

  if (!q) {
    const levels = [
      { title: "Primary", range: "Primary 1–6", href: "/learn/subjects?section=primary", icon: BookOpen, tint: "bg-[#f7e9f3]", detail: "Explore primary subjects and the topics pupils are learning." },
      { title: "Junior secondary", range: "JSS 1–3", href: "/learn/subjects?section=jss", icon: School, tint: "bg-[#e8f4e8]", detail: "Browse junior secondary schemes by class and term." },
      { title: "Senior secondary", range: "SSS 1–3", href: "/learn/subjects?section=sss", icon: GraduationCap, tint: "bg-[#e8edff]", detail: "Find senior secondary subjects, units and lesson outlines." },
    ];

    return (
      <div className="bg-[#f8f7fb] dark:bg-[#0b0f14]">
        <section className="bg-[#e9efff] dark:bg-[#151e32]">
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1fr_0.92fr] lg:gap-14 lg:py-16">
            <div className="max-w-2xl">
              <p className="inline-flex rounded-full bg-white/80 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-indigo-900 dark:bg-white/10 dark:text-indigo-200">EduMax learning</p>
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-950 dark:text-white sm:text-5xl lg:text-6xl">Explore learning, one topic at a time.</h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-700 dark:text-slate-300">Choose a school level, find a subject, then move from its topics into the lesson resources available for each one.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button asChild className="h-11 rounded-md bg-[#202124] px-5 text-white hover:bg-black dark:bg-white dark:text-black dark:hover:bg-white/90"><Link href="/learn/subjects?section=primary" prefetch={false}>Browse subjects<ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
                <Button asChild variant="outline" className="h-11 rounded-md border-black/25 bg-white/70 px-5 dark:border-white/25 dark:bg-white/5"><Link href="/learn/teacher/login" prefetch={false}>Teacher resources</Link></Button>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[560px]">
              <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-indigo-100 bg-[#f3f2ff] shadow-sm dark:border-white/10 dark:bg-white/5">
                <Image src="/media/learn-classroom-hero.png" alt="A teacher and pupils exploring a lesson together" fill priority sizes="(max-width: 1024px) 90vw, 540px" className="object-cover" />
              </div>
              <div className="absolute -bottom-4 left-4 rounded-xl border border-black/10 bg-white px-4 py-3 shadow-lg dark:border-white/10 dark:bg-[#111827]">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Learning path</div>
                <div className="mt-1 text-sm font-bold">Subject <span className="px-1 text-indigo-500">→</span> Topic <span className="px-1 text-indigo-500">→</span> Lesson</div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16" aria-labelledby="school-level-heading">
          <div className="max-w-2xl">
            <p className="text-sm font-bold text-indigo-700 dark:text-indigo-300">Start exploring</p>
            <h2 id="school-level-heading" className="mt-2 text-3xl font-extrabold tracking-tight">Choose your school level</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">Start with a level. You can narrow subjects by class and term on the next page.</p>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {levels.map(({ title, range, href, icon: Icon, tint, detail }) => (
              <Link key={href} href={href} className="group rounded-2xl border border-black/10 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-white/10 dark:bg-white/5 dark:hover:border-indigo-300/50" prefetch={false}>
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${tint} text-slate-900 dark:bg-white/10 dark:text-white`}><Icon className="h-6 w-6" aria-hidden="true" /></div>
                <div className="mt-5 flex items-start justify-between gap-3">
                  <div><h3 className="text-lg font-bold">{title}</h3><p className="mt-1 text-sm font-semibold text-indigo-700 dark:text-indigo-300">{range}</p></div>
                  <ArrowRight className="mt-1 h-5 w-5 shrink-0 text-slate-500 transition group-hover:translate-x-1 group-hover:text-indigo-700 dark:text-slate-400 dark:group-hover:text-indigo-300" aria-hidden="true" />
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{detail}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="border-y border-black/5 bg-white py-9 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:px-6 md:flex-row md:items-center md:justify-between">
            <div><h2 className="font-bold">For teachers</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Open the resource workspace to prepare and contribute teaching materials.</p></div>
            <Button asChild variant="outline" className="w-fit rounded-md border-black/20 dark:border-white/20"><Link href="/learn/teacher/login" prefetch={false}>Open teacher resources<ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
          </div>
        </section>
      </div>
    );
  }

  const qLower = q.toLowerCase();
  const subjects = await listCurriculumSubjects();
  const topicCountEntries = await Promise.all(subjects.map(async (subject) => [subject.slug, await getCurriculumTopicCountBySubjectSlug(subject.slug)]));
  const topicCounts = Object.fromEntries(topicCountEntries);
  const matchingSubjects = subjects.filter((s) => s.name.toLowerCase().includes(qLower) || s.slug.toLowerCase().includes(qLower));
  const matchingTopics = await searchCurriculumTopics(q);
  const recent = await listRecentNotes(50);
  const matchingNotes = recent.filter((n) => n.title.toLowerCase().includes(qLower) || n.content.toLowerCase().includes(qLower));

  return (
    <div className="space-y-12">
      {q ? (
        <section className="space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold tracking-tight">Search results</h2>
            <p className="text-sm text-black/70 dark:text-white/70">
              Results for <span className="font-semibold">{q}</span>
            </p>
          </div>

          <div className="space-y-8">
            <div className="space-y-3">
              <div className="flex items-end justify-between">
                <div className="text-sm font-semibold">Subjects</div>
                <div className="text-xs text-black/60 dark:text-white/60">{matchingSubjects.length}</div>
              </div>
              {matchingSubjects.length === 0 ? (
                <div className="rounded-2xl border border-black/10 bg-transparent p-6 text-sm text-black/70 dark:border-white/10 dark:text-white/70">
                  No subjects found.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {matchingSubjects.map((s) => (
                    <Link
                      key={s.id}
                      href={`/learn/subjects/${s.slug}`}
                      prefetch={false}
                      className="rounded-2xl border border-foreground/20 bg-transparent px-4 py-3 transition-colors hover:bg-foreground/5 hover:border-foreground/35 dark:border-foreground/20 dark:hover:bg-foreground/10 dark:hover:border-foreground/35"
                    >
                      <div className="text-sm font-semibold tracking-tight">{s.name}</div>
                      <div className="text-xs text-black/60 dark:text-white/60">{topicCounts[s.slug] ?? 0} topics</div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              <div className="space-y-3">
                <div className="flex items-end justify-between">
                  <div className="text-sm font-semibold">Topics</div>
                  <div className="text-xs text-black/60 dark:text-white/60">{matchingTopics.length}</div>
                </div>
                <div className="rounded-2xl border border-black/10 bg-transparent dark:border-white/10">
                  <Table className="bg-transparent">
                    <TableHeader className="[&_tr]:border-black/10 dark:[&_tr]:border-white/10">
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Topic</TableHead>
                        <TableHead className="text-right">Open</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="[&_tr]:border-black/10 dark:[&_tr]:border-white/10">
                      {matchingTopics.length === 0 ? (
                        <TableRow className="hover:bg-transparent">
                          <TableCell colSpan={2} className="text-sm text-black/70 dark:text-white/70">
                            No topics found.
                          </TableCell>
                        </TableRow>
                      ) : (
                        matchingTopics.slice(0, 10).map((t) => (
                          <TableRow key={t.id} className="hover:bg-black/5 dark:hover:bg-white/5">
                            <TableCell className="font-medium">{t.name}</TableCell>
                            <TableCell className="text-right">
                              <Button asChild size="sm" variant="ghost" className="rounded-full">
                                <Link href={`/learn/topics/${t.slug}`} prefetch={false}>View</Link>
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-end justify-between">
                  <div className="text-sm font-semibold">Notes</div>
                  <div className="text-xs text-black/60 dark:text-white/60">{matchingNotes.length}</div>
                </div>
                <div className="rounded-2xl border border-black/10 bg-transparent dark:border-white/10">
                  <Table className="bg-transparent">
                    <TableHeader className="[&_tr]:border-black/10 dark:[&_tr]:border-white/10">
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Title</TableHead>
                        <TableHead className="text-right">Open</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="[&_tr]:border-black/10 dark:[&_tr]:border-white/10">
                      {matchingNotes.length === 0 ? (
                        <TableRow className="hover:bg-transparent">
                          <TableCell colSpan={2} className="text-sm text-black/70 dark:text-white/70">
                            No notes found.
                          </TableCell>
                        </TableRow>
                      ) : (
                        matchingNotes.slice(0, 10).map((n) => (
                          <TableRow key={n.id} className="hover:bg-black/5 dark:hover:bg-white/5">
                            <TableCell className="font-medium">{n.title}</TableCell>
                            <TableCell className="text-right">
                              <Button asChild size="sm" variant="ghost" className="rounded-full">
                                <Link href={`/learn/notes/${n.id}`} prefetch={false}>Read</Link>
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
