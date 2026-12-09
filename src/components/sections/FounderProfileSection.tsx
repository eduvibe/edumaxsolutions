"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

function useInView() {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setInView(true); obs.disconnect(); } },
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return { ref, inView };
}

export function FounderProfileSection() {
  const { ref, inView } = useInView();

  return (
    <section id="founder" className="py-20 md:py-28 bg-background overflow-hidden" ref={ref}>
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid md:grid-cols-[200px_1fr] lg:grid-cols-[240px_1fr] gap-10 md:gap-16 items-start max-w-3xl">

          {/* Headshot */}
          <div
            className={cn(
              "transition-all duration-700 ease-out",
              inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
            )}
          >
            <div className="relative w-full aspect-square rounded-2xl overflow-hidden border border-border shadow-md">
              <Image
                src="/media/ceoedumax.png"
                alt="Okolo Uchenna Maxwell"
                fill
                sizes="(max-width: 768px) 50vw, 240px"
                className="object-cover object-top"
              />
            </div>
          </div>

          {/* Copy */}
          <div className="space-y-6">

            {/* Name + role — slides in from right */}
            <div
              className={cn(
                "transition-all duration-700 ease-out delay-150",
                inView ? "opacity-100 translate-x-0" : "opacity-0 translate-x-8"
              )}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground mb-3">
                Founder
              </p>
              <h3 className="text-2xl md:text-3xl font-bold text-foreground leading-tight">
                Okolo Uchenna Maxwell
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                CEO, EduMax Solutions
              </p>
            </div>

            {/* First line — fades in */}
            <div
              className={cn(
                "transition-all duration-700 ease-out delay-300",
                inView ? "opacity-100 translate-x-0" : "opacity-0 translate-x-8"
              )}
            >
              <p className="text-base text-foreground/80 leading-relaxed">
                Uchenna spent six years teaching and running school operations in Nigeria before he started EduMax. He saw teachers buried in paperwork while students prepared for exams on printed past question papers from five years ago. Neither problem had a good software solution at a price Nigerian schools could pay.
              </p>
            </div>

            {/* Second line — fades in later */}
            <div
              className={cn(
                "transition-all duration-700 ease-out delay-[450ms]",
                inView ? "opacity-100 translate-x-0" : "opacity-0 translate-x-8"
              )}
            >
              <p className="text-base text-foreground/80 leading-relaxed">
                That is what EduMax builds — exam practice students can run offline on any device, school portals that actually fit how Nigerian schools work, and a CBT server a school can set up in an afternoon. No subscription, no extra hardware, no complexity.
              </p>
            </div>

            {/* Animated line */}
            <div
              className={cn(
                "h-px bg-foreground/15 origin-left transition-all duration-1000 ease-out delay-[600ms]",
                inView ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
              )}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
