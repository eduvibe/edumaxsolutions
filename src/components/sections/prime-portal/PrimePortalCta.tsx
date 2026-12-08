import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CalendarDays, Phone } from "lucide-react";
import { RequestDemoModal } from "@/components/RequestDemoModal";

const readyItems = [
  "Dedicated school workspace, configured to your structure",
  "Role-based access for admins, teachers, parents and students",
  "Results, report cards, timetables and fee tracking",
  "One campus or multiple branches — your call",
];

export function PrimePortalCta() {
  return (
    <section className="py-20 md:py-28 bg-foreground">
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid md:grid-cols-2 gap-16 items-center">

          {/* Left — headline and CTAs */}
          <div className="space-y-7 animate-in fade-in slide-in-from-left-12 duration-700 ease-out">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-background/50 mb-4">
                Get started
              </p>
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-background leading-[1.15]">
                Let&apos;s get your school<br />
                on Prime Portal.
              </h2>
            </div>

            <p className="text-base text-background/60 max-w-sm leading-relaxed">
              Request a demo and we&apos;ll walk you through the platform, answer your questions, and
              give you a quote based on your student count.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <RequestDemoModal>
                <Button
                  size="lg"
                  className="bg-background text-foreground hover:bg-background/90 font-semibold transition-all duration-200 hover:scale-[1.02]"
                >
                  <CalendarDays className="h-4 w-4 mr-2" />
                  Request a Demo
                </Button>
              </RequestDemoModal>

              <Button
                size="lg"
                asChild
                className="bg-transparent border border-background/20 text-background font-medium hover:bg-background/5"
              >
                <Link href="/contact">
                  <Phone className="h-4 w-4 mr-2" />
                  Contact Us
                </Link>
              </Button>
            </div>

            <p className="text-sm text-background/40">
              +234 805 940 3939 &nbsp;·&nbsp; +234 806 781 9642
            </p>
          </div>

          {/* Right — ready list */}
          <div className="space-y-0 animate-in fade-in slide-in-from-right-12 duration-700 ease-out delay-150">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-background/40 mb-4">
              What you get
            </p>
            {readyItems.map((item, i) => (
              <div
                key={item}
                className="flex items-start gap-4 py-5 border-t border-background/12 first:border-t-0"
              >
                <span className="text-xs font-bold tabular-nums text-background/25 mt-0.5 w-5 shrink-0">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="text-sm font-medium text-background/75 leading-snug">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
