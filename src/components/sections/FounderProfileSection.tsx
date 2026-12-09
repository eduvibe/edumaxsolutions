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
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setInView(true); return; }
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); obs.disconnect(); } }, { threshold: 0.15 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return { ref, inView };
}

export function FounderProfileSection() {
  const { ref, inView } = useInView();

  return (
    <section id="founder" className="py-16 md:py-20 bg-muted/30" ref={ref}>
      <div className="container mx-auto px-4 md:px-6">

        {/* Compact horizontal card */}
        <div className={cn(
          "flex flex-col sm:flex-row items-center sm:items-start gap-8 max-w-2xl mx-auto",
          "transition-all duration-700 ease-out",
          inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
        )}>

          {/* Headshot — circular, fixed size */}
          <div className={cn(
            "shrink-0 transition-all duration-700 ease-out delay-100",
            inView ? "opacity-100 scale-100" : "opacity-0 scale-90"
          )}>
            <div className="relative w-24 h-24 rounded-full overflow-hidden border-4 border-background shadow-lg ring-2 ring-border">
              <Image
                src="/media/ceoedumax.png"
                alt="Okolo Uchenna Maxwell"
                fill
                sizes="96px"
                className="object-cover object-top"
              />
            </div>
          </div>

          {/* Text */}
          <div className={cn(
            "text-center sm:text-left transition-all duration-700 ease-out delay-200",
            inView ? "opacity-100 translate-x-0" : "opacity-0 translate-x-6"
          )}>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">
              About the founder
            </p>
            <h3 className="text-xl font-extrabold text-foreground leading-tight">
              Okolo Uchenna Maxwell
            </h3>
            <p className="text-sm text-muted-foreground mt-0.5 mb-4">
              Founder &amp; CEO, EduMax Solutions &mdash; 6+ years in education
            </p>
            <p className="text-sm text-foreground/70 leading-relaxed max-w-md">
              A teacher and school administrator who built EduMax to solve the real problems he faced in Nigerian schools — bringing affordable, practical technology to students and educators.
            </p>

            {/* Animated underline */}
            <div className={cn(
              "h-px mt-5 bg-gradient-to-r from-foreground/25 to-transparent transition-[width,opacity] duration-1000 ease-out delay-500",
              inView ? "w-full opacity-100" : "w-0 opacity-0"
            )} />
          </div>
        </div>
      </div>
    </section>
  );
}
