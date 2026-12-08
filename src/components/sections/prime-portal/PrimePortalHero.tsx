import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CalendarDays } from "lucide-react";
import { FloatingDecor } from "@/components/FloatingDecor";
import { ParallaxWrapper } from "@/components/ParallaxWrapper";
import { RequestDemoModal } from "@/components/RequestDemoModal";

export function PrimePortalHero() {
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
              Prime School Portal &mdash; by EduMax Solutions
            </p>

            <h1 className="text-4xl md:text-5xl lg:text-[3.2rem] font-extrabold tracking-tight text-foreground leading-[1.1]">
              One school.<br />
              One system.<br />
              Total clarity.
            </h1>

            <p className="text-base md:text-[1.05rem] text-muted-foreground leading-relaxed max-w-[460px]">
              Prime School Portal brings academic administration, communication, and parent access
              together in one online system. Manage students, deliver results, connect families,
              and track fees — from one dashboard.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center md:justify-start pt-1">
              <RequestDemoModal>
                <Button
                  size="lg"
                  className="bg-foreground hover:bg-foreground/85 text-background font-semibold transition-all duration-200 hover:scale-[1.02]"
                >
                  <CalendarDays className="h-4 w-4 mr-2" />
                  Request a Demo
                </Button>
              </RequestDemoModal>

              <Button
                size="lg"
                asChild
                variant="outline"
                className="border-foreground/20 text-foreground font-medium hover:bg-foreground/5"
              >
                <Link href="#features">
                  See Features
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Link>
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              Supports one campus or multiple branches.{" "}
              <Link href="/contact" className="underline underline-offset-2 hover:opacity-70 transition-opacity">
                Contact us to get started &rarr;
              </Link>
            </p>
          </ParallaxWrapper>

          {/* Right — portal screenshot */}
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
                <span className="ml-3 text-xs text-muted-foreground">Prime School Portal &middot; Admin Dashboard</span>
              </div>
              <Image
                src="/media/Primeportal dashboard.png"
                alt="Prime School Portal — Admin Dashboard"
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
