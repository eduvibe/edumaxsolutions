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
      ([e]) => {
        if (e.isIntersecting) { setInView(true); obs.disconnect(); }
      },
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return { ref, inView };
}

export function FounderProfileSection() {
  const { ref, inView } = useInView();

  return (
    <section id="founder" className="relative py-16 md:py-24 overflow-hidden" ref={ref}>

      {/* Dark background strip — left ~40%, full height */}
      <div
        className={cn(
          "absolute top-0 left-0 bottom-0 w-[38%] bg-foreground hidden md:block transition-opacity duration-700",
          inView ? "opacity-100" : "opacity-0"
        )}
      />

      <div className="container mx-auto px-4 md:px-6 relative">

        {/* White card — sits over the dark strip, offset left */}
        <div
          className={cn(
            "relative bg-background shadow-2xl rounded-sm overflow-hidden transition-all duration-700 ease-out",
            inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
          )}
          style={{ transitionDelay: "100ms" }}
        >
          <div className="grid md:grid-cols-[380px_1fr] min-h-[480px]">

            {/* Photo column — tall, left */}
            <div
              className={cn(
                "relative h-72 md:h-auto overflow-hidden transition-all duration-1000 ease-out",
                inView ? "opacity-100 scale-100" : "opacity-0 scale-[1.04]"
              )}
              style={{ transitionDelay: "250ms" }}
            >
              <Image
                src="/media/ceoedumax.png"
                alt="Okolo Uchenna Maxwell"
                fill
                sizes="(max-width: 768px) 100vw, 380px"
                className="object-cover object-top"
                priority
              />
            </div>

            {/* Right column — name large at top, bio small at bottom */}
            <div className="flex flex-col justify-between p-8 md:p-12">

              {/* Giant name — top of right column */}
              <div
                className={cn(
                  "transition-all duration-700 ease-out",
                  inView ? "opacity-100 translate-x-0" : "opacity-0 translate-x-8"
                )}
                style={{ transitionDelay: "350ms" }}
              >
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground mb-6">
                  Founder
                </p>
                <h2
                  className="font-black uppercase leading-[0.9] tracking-tight text-foreground"
                  style={{ fontSize: "clamp(2.8rem, 6vw, 5.5rem)" }}
                >
                  OKOLO
                  <br />
                  UCHENNA
                </h2>
              </div>

              {/* Bio — bottom of right column */}
              <div
                className={cn(
                  "mt-8 md:mt-0 transition-all duration-700 ease-out",
                  inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
                )}
                style={{ transitionDelay: "520ms" }}
              >
                <p className="text-sm text-foreground leading-relaxed max-w-xs">
                  <span className="font-bold">Uchenna is the founder and CEO of EduMax Solutions.</span>{" "}
                  He spent six years teaching and running school operations in Nigeria. He watched teachers spend more time on paperwork than on students, and he watched students sit JAMB using printed past questions from years back. No software existed at a price Nigerian schools could pay.
                </p>
                <p className="text-sm text-foreground/55 leading-relaxed max-w-xs mt-3">
                  He built EduMax to change that. Offline exam practice on any device. A school portal that fits how Nigerian schools actually work. A CBT server any school can set up in one afternoon.
                </p>

                {/* Animated rule */}
                <div
                  className={cn(
                    "h-px bg-foreground/15 mt-6 origin-left transition-all duration-1000 ease-out",
                    inView ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
                  )}
                  style={{ transitionDelay: "750ms" }}
                />

                <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground mt-3">
                  Founder and CEO, EduMax Solutions
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
