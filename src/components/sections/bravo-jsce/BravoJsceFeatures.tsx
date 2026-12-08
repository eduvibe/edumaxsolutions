import Link from "next/link";

const capabilities = [
  {
    number: "01",
    title: "Mock exams in real CBT format",
    body: "Full timed papers with countdown, question palette, flag-for-review, and auto-submit. Junior students practise with the same interface they will face on exam day.",
  },
  {
    number: "02",
    title: "Subject-by-subject drills",
    body: "Focus on a single subject or mix them. Each drill session targets the JSCE syllabus, so practice time is never wasted on out-of-scope content.",
  },
  {
    number: "03",
    title: "Past questions bank",
    body: "JSCE past questions organised by subject and year. Students can filter to a single year or work through the full bank at their own pace.",
  },
  {
    number: "04",
    title: "Instant scores and explanations",
    body: "Every wrong answer shows the correct option and the reasoning behind it. Students understand, not just memorise.",
  },
  {
    number: "05",
    title: "Automatic wrong-answer notebook",
    body: "Every incorrectly answered question is saved silently. Students revisit a focused revision list without having to write anything down.",
  },
  {
    number: "06",
    title: "One activation. Zero ongoing internet.",
    body: "Install once, activate, and the app is theirs. All exams, scores, and notebooks stay on the device — no data, no Wi-Fi, no subscription required after activation.",
  },
];

export function BravoJsceFeatures() {
  return (
    <section id="features" className="py-20 md:py-28 bg-background">
      <div className="container mx-auto px-4 md:px-6">

        <div className="max-w-xl mb-16">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground mb-4">
            What it does
          </p>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground leading-tight">
            Focused preparation<br />for the junior certificate.
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-x-16 gap-y-0">
          {capabilities.map((item, i) => (
            <div
              key={item.number}
              className="group flex gap-6 py-8 border-t border-border/60 animate-in fade-in slide-in-from-bottom-6 duration-500 ease-out"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <span className="text-[2.5rem] font-extrabold text-foreground/10 leading-none tabular-nums select-none shrink-0 mt-0.5 group-hover:text-foreground/20 transition-colors duration-300">
                {item.number}
              </span>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-foreground leading-snug">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.body}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Comparison callout */}
        <aside className="mt-14 max-w-2xl rounded-2xl border border-border bg-muted/40 p-8">
          <h3 className="text-base font-bold text-foreground mb-2">How it compares to Bravo UTME/SSCE</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Bravo JSCE is purpose-built for JSS students targeting the Junior School Certificate
            Examination. If your students are preparing for JAMB UTME or WAEC SSCE, see{" "}
            <Link href="/bravo" className="underline underline-offset-2 text-foreground hover:opacity-70 transition-opacity">
              Bravo CBT for UTME/SSCE
            </Link>
            {" "}— it covers over 56,000 verified past questions across both exams.
          </p>
        </aside>
      </div>
    </section>
  );
}
