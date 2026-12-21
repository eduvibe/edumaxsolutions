import Link from "next/link";

export function LearnLegalPage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return <article className="mx-auto max-w-3xl space-y-7 px-4 py-12">
    <header className="space-y-3">
      <Link href="/learn" className="text-sm font-semibold underline">EduMax Learn</Link>
      <h1 className="text-4xl font-extrabold tracking-tight">{title}</h1>
      <p className="leading-relaxed text-black/70 dark:text-white/70">{intro}</p>
    </header>
    <div className="space-y-6 leading-relaxed [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_a]:underline">{children}</div>
    <nav aria-label="Learn legal pages" className="flex flex-wrap gap-4 border-t border-black/10 pt-5 text-sm font-semibold dark:border-white/10">
      <Link href="/learn/terms">Terms and conditions</Link>
      <Link href="/learn/cookies">Cookie policy</Link>
      <Link href="/learn/privacy">Privacy notice</Link>
    </nav>
  </article>;
}
