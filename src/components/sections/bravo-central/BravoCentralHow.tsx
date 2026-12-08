import { Server, Wifi, Monitor, FileText } from "lucide-react";

const steps = [
  {
    icon: <Server className="h-6 w-6" />,
    step: "01",
    title: "Install the server on one machine",
    body: "Bravo Central runs on a single Windows PC or laptop in your computer lab. No special hardware required — your existing server or any capable desktop works.",
  },
  {
    icon: <Wifi className="h-6 w-6" />,
    step: "02",
    title: "Connect student devices to the school network",
    body: "Students join through any browser on the same local Wi-Fi or wired network. No software installation needed on student devices.",
  },
  {
    icon: <Monitor className="h-6 w-6" />,
    step: "03",
    title: "Set up and launch the exam",
    body: "The admin creates the exam — subject, questions, duration, and access window. Students log in and begin simultaneously.",
  },
  {
    icon: <FileText className="h-6 w-6" />,
    step: "04",
    title: "Collect results instantly",
    body: "Scores are recorded on the server the moment each student submits. The admin exports results and reports without waiting for manual marking.",
  },
];

export function BravoCentralHow() {
  return (
    <section id="how-it-works" className="py-20 md:py-28 bg-muted/30">
      <div className="container mx-auto px-4 md:px-6">

        <div className="max-w-xl mb-14">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground mb-4">
            How it works
          </p>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground leading-tight">
            One server. Every student.<br />Zero internet.
          </h2>
          <p className="mt-4 text-base text-muted-foreground leading-relaxed">
            The entire system runs inside your school network. No data leaves the building.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {steps.map((s, i) => (
            <div
              key={s.step}
              className="flex gap-5 p-6 rounded-2xl border border-border bg-card animate-in fade-in slide-in-from-bottom-6 duration-500 ease-out"
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <div className="shrink-0">
                <div className="w-11 h-11 rounded-xl bg-foreground text-background flex items-center justify-center">
                  {s.icon}
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-muted-foreground mb-1">Step {s.step}</p>
                <h3 className="text-base font-bold text-foreground mb-2">{s.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{s.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
