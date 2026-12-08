import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Wifi, WifiOff } from "lucide-react";
import { FloatingDecor } from "@/components/FloatingDecor";
import { ParallaxWrapper } from "@/components/ParallaxWrapper";
import { RequestDemoModal } from "@/components/RequestDemoModal";

const stats = [
  { label: "Internet required", value: "None", icon: <WifiOff className="h-4 w-4" /> },
  { label: "Runs on", value: "School network" },
  { label: "Deployment", value: "One server" },
];

export function BravoCentralHero() {
  return (
    <section className="relative pt-20 md:pt-32 pb-16 md:pb-24 overflow-hidden bg-background">
      <ParallaxWrapper
        offset={100}
        className="absolute inset-0 overflow-hidden pointer-events-none z-0"
      >
        <FloatingDecor />
        <div aria-hidden="true" className="absolute inset-0 grid grid-cols-2 -space-x-52 opacity-[0.07]">
          <div className="blur-[120px] h-64 bg-foreground/30" />
          <div className="blur-[120px] h-40 bg-foreground/15" />
        </div>
      </ParallaxWrapper>

      <div className="container mx-auto px-4 md:px-6 relative z-10">
        <div className="grid md:grid-cols-2 gap-14 items-center">

          {/* Left — copy */}
          <ParallaxWrapper
            offset={-30}
            className="space-y-7 text-center md:text-left animate-in fade-in slide-in-from-bottom-10 duration-1000 ease-out"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
              Bravo Central &mdash; by EduMax Solutions
            </p>

            <h1 className="text-4xl md:text-5xl lg:text-[3.2rem] font-extrabold tracking-tight text-foreground leading-[1.1]">
              Your school exam<br />
              hall, digitised.<br />
              No internet needed.
            </h1>

            <p className="text-base md:text-[1.05rem] text-muted-foreground leading-relaxed max-w-[460px]">
              Bravo Central is an offline CBT server that runs on your school&apos;s local network.
              Set up one server and every student in the lab connects through their browser — no
              installation on student devices, no internet connection, no data costs.
            </p>

            {/* Stats row */}
            <div className="flex gap-8 justify-center md:justify-start pt-1">
              {stats.map((s) => (
                <div key={s.label} className="text-center md:text-left">
                  <p className="text-lg font-extrabold text-foreground flex items-center gap-1 justify-center md:justify-start">
                    {s.icon}{s.value}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center md:justify-start pt-1">
              <RequestDemoModal>
                <Button
                  size="lg"
                  className="bg-foreground hover:bg-foreground/85 text-background font-semibold transition-all duration-200 hover:scale-[1.02]"
                >
                  Request a Demo
                </Button>
              </RequestDemoModal>

              <Button
                size="lg"
                asChild
                variant="outline"
                className="border-foreground/20 text-foreground font-medium hover:bg-foreground/5"
              >
                <Link href="#how-it-works">
                  How it works
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Link>
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              Also need student self-study practice?{" "}
              <Link href="/bravo" className="underline underline-offset-2 hover:opacity-70 transition-opacity">
                See Bravo CBT for UTME/SSCE &rarr;
              </Link>
            </p>
          </ParallaxWrapper>

          {/* Right — screenshot */}
          <ParallaxWrapper
            offset={-60}
            className="relative group animate-in fade-in zoom-in-95 duration-1000 ease-out delay-300"
          >
            <div className="absolute -inset-px bg-gradient-to-br from-foreground/20 to-transparent rounded-2xl blur-sm opacity-40 group-hover:opacity-60 transition duration-700 animate-tilt" />
            <div className="relative rounded-2xl overflow-hidden border border-border shadow-2xl bg-card">
              <div className="flex items-center gap-1.5 px-4 py-3 border-b border-border bg-muted/50">
                <span className="h-3 w-3 rounded-full bg-foreground/20" />
                <span className="h-3 w-3 rounded-full bg-foreground/12" />
                <span className="h-3 w-3 rounded-full bg-foreground/8" />
                <span className="ml-3 text-xs text-muted-foreground">Bravo Central &middot; School CBT Server</span>
              </div>
              <Image
                src="/media/bravo central.png"
                alt="Bravo Central — Offline CBT server for school internal exams"
                width={640}
                height={440}
                className="w-full h-auto"
                priority
              />
            </div>
          </ParallaxWrapper>
        </div>
      </div>
    </section>
  );
}
