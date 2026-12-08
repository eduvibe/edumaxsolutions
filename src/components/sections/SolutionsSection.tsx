import { Button } from "@/components/ui/button";
import { ArrowRight, Monitor, GraduationCap, BookOpen, Server } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const solutions = [
  {
    tag: "School Management",
    title: "Prime School Portal",
    description:
      "Academic administration, communication, and parent access in one online system. Manage students, deliver results, track fees, and connect families — from one dashboard.",
    image: "/media/Primeportal dashboard.png",
    imageAlt: "Prime School Portal admin dashboard",
    dataAiHint: "school admin portal",
    link: "/solutions/prime-portal",
    icon: <Monitor className="h-5 w-5" />,
    highlights: ["Results & report cards", "Fee tracking & Paystack payments", "Parent portal & messaging", "Multi-branch support"],
  },
  {
    tag: "JAMB & WAEC Prep",
    title: "Bravo CBT — UTME / SSCE",
    description:
      "A fully offline exam trainer for Nigerian SS students. 56,000+ verified JAMB and WAEC past questions, timed mock exams in real CBT format, instant scoring, and a wrong-answer notebook.",
    image: "/media/bravo-exam.png",
    imageAlt: "Bravo CBT UTME practice dashboard",
    dataAiHint: "CBT exam software",
    link: "/bravo",
    icon: <GraduationCap className="h-5 w-5" />,
    highlights: ["56,000+ JAMB & WAEC past questions", "Timed mocks — real CBT format", "Instant scores & explanations", "100% offline after activation"],
  },
  {
    tag: "Junior Classes",
    title: "Bravo JSCE",
    description:
      "Focused CBT preparation for JSS students targeting the Junior School Certificate Examination. Timed mocks, subject drills, past questions, and instant scoring — no internet required.",
    image: "/media/bravo-dashboard.png",
    imageAlt: "Bravo JSCE exam practice",
    dataAiHint: "junior school exam practice",
    link: "/solutions/bravo-jsce",
    icon: <BookOpen className="h-5 w-5" />,
    highlights: ["JSCE / BECE past questions", "Timed mock exams", "Wrong-answer revision list", "100% offline after activation"],
  },
  {
    tag: "School Exam Hall",
    title: "Bravo Central",
    description:
      "An offline CBT server for school internal examinations. Runs on your school network — no internet needed to deliver exams to every student in the lab simultaneously.",
    image: "/media/bravo central.png",
    imageAlt: "Bravo Central offline CBT server interface",
    dataAiHint: "school exam server",
    link: "/solutions/bravo-central",
    icon: <Server className="h-5 w-5" />,
    highlights: ["No internet on exam day", "No install on student devices", "Simultaneous sittings", "Instant tamper-proof results"],
  },
];

export function SolutionsSection() {
  return (
    <section id="solutions" className="py-16 md:py-24 bg-background">
      <div className="container mx-auto px-4 md:px-6">

        {/* Header */}
        <div className="text-center mb-14 animate-in fade-in slide-in-from-top-8 duration-700 ease-out">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
            Our Core Solutions
          </h2>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
            Tailored software for primary and secondary schools in Nigeria.
          </p>
        </div>

        {/* Solution cards — alternating layout */}
        <div className="space-y-6">
          {solutions.map((solution, index) => (
            <div
              key={solution.title}
              className="group grid md:grid-cols-2 gap-0 rounded-2xl border border-border overflow-hidden shadow-sm hover:shadow-lg transition-shadow duration-300 animate-in fade-in slide-in-from-bottom-8 duration-700 ease-out"
              style={{ animationDelay: `${index * 120}ms` }}
            >
              {/* Image — alternates left/right */}
              <div className={`relative overflow-hidden bg-muted min-h-[260px] md:min-h-[320px] ${index % 2 === 1 ? "md:order-last" : ""}`}>
                <Image
                  src={solution.image}
                  alt={solution.imageAlt}
                  fill
                  className="object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                  data-ai-hint={solution.dataAiHint}
                />
                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-foreground/30 to-transparent" />
              </div>

              {/* Content */}
              <div className="flex flex-col justify-center p-8 md:p-10 bg-card">
                {/* Tag + icon */}
                <div className="flex items-center gap-2 mb-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-muted-foreground border border-border rounded-full px-3 py-1">
                    {solution.icon}
                    {solution.tag}
                  </span>
                </div>

                <h3 className="text-2xl font-extrabold text-foreground mb-3 leading-tight">
                  {solution.title}
                </h3>

                <p className="text-sm text-muted-foreground leading-relaxed mb-6">
                  {solution.description}
                </p>

                {/* Highlights */}
                <ul className="space-y-2 mb-8">
                  {solution.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2.5 text-sm text-foreground/75">
                      <span className="h-1.5 w-1.5 rounded-full bg-foreground/40 shrink-0" />
                      {h}
                    </li>
                  ))}
                </ul>

                <div>
                  <Button
                    asChild
                    className="bg-foreground hover:bg-foreground/85 text-background font-semibold group/btn transition-all duration-200"
                  >
                    <Link href={solution.link}>
                      Learn More
                      <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-1" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
