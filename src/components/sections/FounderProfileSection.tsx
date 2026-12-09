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
        if (e.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return { ref, inView };
}

export function FounderProfileSection() {
  const { ref, inView } = useInView();

  return (
    <section
      id="founder"
      className="relative overflow-hidden bg-background"
      ref={ref}
    >
      <div className="grid md:grid-cols-[1fr_1.4fr] min-h-[520px] md:min-h-[600px]">

        {/* Left dark panel */}
        <div
          className={cn(
            "hidden md:block bg-foreground transition-all duration-1000 ease-out",
            inView ? "opacity-100" : "opacity-0"
          )}
        />

        {/* Photo — bleeds across both columns */}
        <div className="relative md:absolute md:left-0 md:top-0 md:bottom-0 md:w-[52%] overflow-hidden">
          <div
            className={cn(
              "relative w-full h-72 md:h-full transition-all duration-1000 ease-out",
              inView ? "opacity-100 scale-100" : "opacity-0 scale-105"
            )}
          >
            <Image
              src="/media/ceoedumax.png"
              alt="Okolo Uchenna Maxwell"
              fill
              sizes="(max-width: 768px) 100vw, 52vw"
              className="object-cover object-top"
              priority
            />
          </div>
        </div>

        {/* Right content */}
        <div className="relative flex flex-col justify-center px-6 py-14 md:pl-16 md:pr-12 md:py-20 bg-background">

          {/* Giant name — overlaps photo on desktop */}
          <div
            className={cn(
              "md:absolute md:left-[30%] md:top-1/2 md:-translate-y-1/2 md:w-[90%] z-10 mb-6 md:mb-0",
              "transition-all duration-700 ease-out",
              inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
            )}
            style={{ transitionDelay: inView ? "200ms" : "0ms" }}
          >
            <h2
              className="font-black uppercase leading-none tracking-tight text-foreground"
              style={{ fontSize: "clamp(3rem, 8vw, 7rem)" }}
            >
              OKOLO
            </h2>
            <h2
              className="font-black uppercase leading-none tracking-tight text-foreground"
              style={{ fontSize: "clamp(3rem, 8vw, 7rem)" }}
            >
              UCHENNA
            </h2>
          </div>

          {/* Bio block — bottom right, small text like reference */}
          <div
            className={cn(
              "md:mt-auto md:self-end md:max-w-[220px] space-y-4",
              "transition-all duration-700 ease-out",
              inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
            )}
            style={{ transitionDelay: inView ? "450ms" : "0ms" }}
          >
            <p className="text-xs text-foreground leading-relaxed">
              <span className="font-bold">Uchenna is the founder and CEO of EduMax Solutions.</span>{" "}
              He spent six years teaching and managing school operations in Nigeria. He watched teachers spend more time on paperwork than on students, and he watched students prepare for JAMB with printed past questions from years back. No software existed at a price Nigerian schools could pay.
            </p>
            <p className="text-xs text-foreground/60 leading-relaxed">
              He built EduMax to fix that. Offline exam practice on any device. A school portal that fits how Nigerian schools actually run. A CBT server a school can set up in one afternoon.
            </p>

            {/* Animated underline */}
            <div
              className={cn(
                "h-px bg-foreground/20 origin-left transition-all duration-1000 ease-out",
                inView ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
              )}
              style={{ transitionDelay: inView ? "700ms" : "0ms" }}
            />

            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Founder and CEO, EduMax Solutions
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
