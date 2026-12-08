import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Phone } from "lucide-react";
import { RequestDemoModal } from "@/components/RequestDemoModal";

const highlights = [
  "Offline CBT server — no internet required on exam day",
  "Any browser on any device — no student installs",
  "Simultaneous sittings across the whole lab",
  "Instant, tamper-proof results and exportable reports",
];

export function BravoCentralCta() {
  return (
    <section className="py-20 md:py-28 bg-foreground">
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid md:grid-cols-2 gap-16 items-center">

          {/* Left */}
          <div className="space-y-7 animate-in fade-in slide-in-from-left-12 duration-700 ease-out">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-background/50 mb-4">
                Bravo Central
              </p>
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-background leading-[1.15]">
                Bring computer-based<br />
                exams to your school<br />
                today.
              </h2>
            </div>

            <p className="text-base text-background/60 max-w-sm leading-relaxed">
              Contact us for a demo, a hardware recommendation, or a quote for your lab size.
              Setup is straightforward and we support you through go-live.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <RequestDemoModal>
                <Button
                  size="lg"
                  className="bg-background text-foreground hover:bg-background/90 font-semibold transition-all duration-200 hover:scale-[1.02]"
                >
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

          {/* Right — features summary */}
          <div className="space-y-0 animate-in fade-in slide-in-from-right-12 duration-700 ease-out delay-150">
            {highlights.map((item, i) => (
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
