import { ArrowRight, Monitor, GraduationCap, BookOpen, Server } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const solutions = [
  {
    tag: "School Management",
    title: "Prime School Portal",
    description:
      "Academic administration, results, fees, and parent communication in one online system. Supports one campus or multiple branches.",
    image: "/media/Primeportal dashboard.png",
    imageAlt: "Prime School Portal admin dashboard",
    link: "/solutions/prime-portal",
    icon: <Monitor className="h-4 w-4" />,
  },
  {
    tag: "JAMB & WAEC Prep",
    title: "Bravo CBT — UTME / SSCE",
    description:
      "56,000+ verified JAMB and WAEC past questions. Timed mock exams in real CBT format, instant scoring, and a wrong-answer notebook — 100% offline.",
    image: "/media/bravo-exam.png",
    imageAlt: "Bravo CBT UTME practice dashboard",
    link: "/bravo",
    icon: <GraduationCap className="h-4 w-4" />,
  },
  {
    tag: "Junior Classes",
    title: "Bravo JSCE",
    description:
      "Focused CBT preparation for JSS students targeting the Junior School Certificate Examination. Timed mocks, subject drills, instant scores — no internet required.",
    image: "/media/bravo-dashboard.png",
    imageAlt: "Bravo JSCE exam practice",
    link: "/solutions/bravo-jsce",
    icon: <BookOpen className="h-4 w-4" />,
  },
  {
    tag: "School Exam Hall",
    title: "Bravo Central",
    description:
      "An offline CBT server for school internal exams. Runs on your school network — no internet needed, no install on student devices.",
    image: "/media/bravo central.png",
    imageAlt: "Bravo Central offline CBT server",
    link: "/solutions/bravo-central",
    icon: <Server className="h-4 w-4" />,
  },
];

export function SolutionsSection() {
  return (
    <section id="solutions" className="py-16 md:py-24 bg-background">
      <div className="container mx-auto px-4 md:px-6">

        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
            Deployed Solutions
          </h2>
          <p className="mt-3 text-base text-muted-foreground max-w-xl mx-auto">
            Tailored software for primary and secondary schools in Nigeria.
          </p>
        </div>

        {/* 2×2 card grid */}
        <div className="grid sm:grid-cols-2 gap-6">
          {solutions.map((solution, index) => (
            <Link
              key={solution.title}
              href={solution.link}
              className="group flex flex-col rounded-2xl border border-border bg-card overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {/* Screenshot — fixed aspect ratio, contained */}
              <div className="relative w-full overflow-hidden bg-muted" style={{ aspectRatio: "16/9" }}>
                <Image
                  src={solution.image}
                  alt={solution.imageAlt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 600px"
                  className="object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                />
                {/* Subtle bottom fade so content reads cleanly */}
                <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-card to-transparent" />
              </div>

              {/* Text content */}
              <div className="flex flex-col flex-1 p-5">
                {/* Tag */}
                <span className="inline-flex items-center gap-1.5 self-start text-xs font-semibold uppercase tracking-widest text-muted-foreground border border-border rounded-full px-2.5 py-0.5 mb-3">
                  {solution.icon}
                  {solution.tag}
                </span>

                <h3 className="text-lg font-extrabold text-foreground mb-2 leading-snug">
                  {solution.title}
                </h3>

                <p className="text-sm text-muted-foreground leading-relaxed flex-1">
                  {solution.description}
                </p>

                <span className="inline-flex items-center gap-1 mt-4 text-sm font-semibold text-foreground group-hover:gap-2 transition-all duration-200">
                  Learn More <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
