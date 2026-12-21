import { Button } from "@/components/ui/button";
import { searchLearn, searchLearnNotes } from "@/lib/platform/learnCatalog";
import Image from "next/image";
import Link from "next/link";

export const metadata = { title: "Resources" };

export default async function LearnPage({ searchParams }: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 80);
  if (q) {
    const [results, notes] = await Promise.all([searchLearn(q), searchLearnNotes(q)]);
    const groups: { title: string; items: { key: string; label: string; href: string; detail?: string | null }[] }[] = [
      { title: "Subjects", items: results.subjects.map((s) => ({ key: s.id, label: s.name, href: `/learn/subjects/${s.slug}` })) },
      { title: "Topics", items: results.topics.map((t) => ({ key: t.id, label: t.name, detail: t.yearGroup, href: `/learn/topics/${t.slug}` })) },
      { title: "Subtopics", items: results.subtopics.map((l) => ({ key: `${l.topic.id}-${l.number}`, label: l.title,
        detail: [l.topic.name, l.topic.yearGroup].filter(Boolean).join(" · "), href: `/learn/topics/${l.topic.slug}/lessons/${l.number}` })) },
      { title: "Notes", items: notes.map((n) => ({ key: n.id, label: n.title, href: `/learn/notes/${n.id}` })) },
    ];
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-3xl font-extrabold">Search results</h1>
        <form action="/learn" className="mt-5 flex max-w-xl gap-2">
          <input name="q" defaultValue={q} maxLength={80} aria-label="Search Learn"
            className="min-w-0 flex-1 rounded-lg border border-black/20 bg-white px-4 py-2 text-black dark:border-white/20 dark:bg-[#161616] dark:text-white" />
          <Button type="submit">Search</Button>
          <Button asChild variant="outline"><Link href="/learn">Clear</Link></Button>
        </form>
        <p className="mt-3 text-sm text-black/65 dark:text-white/65">Results for <strong>{q}</strong></p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {groups.map((group) => (
            <section key={group.title}>
              <h2 className="text-xl font-bold">{group.title}</h2>
              <div className="mt-3 divide-y divide-black/10 rounded-xl border border-black/10 dark:divide-white/10 dark:border-white/10">
                {group.items.length ? group.items.map((item) => (
                  <Link key={item.key} prefetch={false} href={item.href} className="block p-4 hover:bg-black/5 dark:hover:bg-white/10">
                    <span className="font-semibold">{item.label}</span>
                    {item.detail && <span className="mt-1 block text-sm text-black/60 dark:text-white/60">{item.detail}</span>}
                  </Link>
                )) : <p className="p-4 text-sm text-black/60 dark:text-white/60">No matches found.</p>}
              </div>
            </section>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section className="bg-[#f9f3ee] dark:bg-[#1b2a22]">
      <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div className="space-y-6">
            <div className="text-sm font-semibold">EduMax Learn</div>
            <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white md:text-5xl">
              Find learning resources for Nigerian schools
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-black/70 dark:text-white/70">
              Browse by school level, subject and class to find topics and subtopics for learning and teaching.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild><Link prefetch={false} href="/learn/subjects">Browse subjects</Link></Button>
              <Button asChild variant="outline"><Link href="/learn/templates">Explore templates</Link></Button>
              <Button asChild variant="outline"><Link href="/learn/contribute">Contribute content</Link></Button>
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              {([["primary", "Primary 1–6"], ["jss", "JSS 1–3"], ["sss", "SSS 1–3"]] as const).map(([section, label]) => (
                <Link key={section} prefetch={false} href={`/learn/subjects?section=${section}`}
                  className="rounded-md bg-white/70 px-3 py-1 hover:underline dark:bg-white/10">{label}</Link>
              ))}
            </div>
          </div>
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-black/15 bg-neutral-200 dark:border-white/15">
            <Image src="/media/bravo-students.jpg" alt="Students learning together in a computer classroom"
              fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" priority unoptimized />
          </div>
        </div>
        <p className="mt-10 rounded-xl border border-black/10 bg-white/60 p-5 text-sm text-black/70 dark:border-white/10 dark:bg-white/5 dark:text-white/70">
          EduMax is building a focused resource collection for Nigerian learners and teachers.
        </p>
      </div>
    </section>
  );
}
