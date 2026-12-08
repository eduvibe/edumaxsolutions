const capabilities = [
  {
    number: "01",
    title: "Fully offline — no internet on exam day",
    body: "The server and all exam content live on the local network. A bad ISP day, power fluctuation on the router, or zero data credit cannot stop your exams.",
  },
  {
    number: "02",
    title: "No installation on student devices",
    body: "Students open a browser and navigate to the server address. That's it. Works on any device — Windows, Android tablet, or Chromebook.",
  },
  {
    number: "03",
    title: "Admin exam builder",
    body: "Create question papers by subject, set duration, shuffle options, and restrict the access window. Questions can be typed in or imported in bulk.",
  },
  {
    number: "04",
    title: "Simultaneous sittings across the lab",
    body: "Every student in the room starts and submits their own paper at the same time. The server handles all concurrent sessions without slowing down.",
  },
  {
    number: "05",
    title: "Instant, tamper-proof results",
    body: "Results are recorded server-side the moment a student submits. No manual marking, no paper scripts to lose, no disputes about scores.",
  },
  {
    number: "06",
    title: "Exportable reports",
    body: "Download per-student scores, class averages, and subject breakdowns in a format you can share with teachers or upload to your school portal.",
  },
  {
    number: "07",
    title: "Works alongside Bravo CBT",
    body: "Bravo Central handles internal school exams. Bravo CBT (UTME/SSCE) handles individual student self-study at home. Both run on the same offline-first principle.",
  },
  {
    number: "08",
    title: "Single school setup, easy to manage",
    body: "One admin account, one server, one place to manage every exam the school runs. No complex multi-tenant configuration required.",
  },
];

export function BravoCentralFeatures() {
  return (
    <section id="features" className="py-20 md:py-28 bg-background">
      <div className="container mx-auto px-4 md:px-6">

        <div className="max-w-xl mb-16">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground mb-4">
            What it does
          </p>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground leading-tight">
            A proper exam hall.<br />Inside your school.
          </h2>
        </div>

        <div className="grid md:grid-cols-2 gap-x-16 gap-y-0">
          {capabilities.map((item, i) => (
            <div
              key={item.number}
              className="group flex gap-6 py-8 border-t border-border/60 animate-in fade-in slide-in-from-bottom-6 duration-500 ease-out"
              style={{ animationDelay: `${i * 70}ms` }}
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
      </div>
    </section>
  );
}
