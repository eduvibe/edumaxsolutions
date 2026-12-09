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
    <section id="founder" className="relative overflow-hidden py-12 md:py-20" ref={ref}>

      {/* Dark strip — left third, behind the card */}
      <div
        className={cn(
          "absolute inset-y-0 left-0 w-[36%] bg-foreground hidden md:block",
          "transition-opacity duration-700",
          inView ? "opacity-100" : "opacity-0"
        )}
      />

      <div className="container mx-auto px-4 md:px-6 relative z-10">
        {/*
          Card: fixed height 520px desktop.
          Photo takes left 42% of card width, constrained to card height.
          Name + bio take right 58%.
        */}
        <div
          className={cn(
            "relative bg-white shadow-2xl transition-all duration-700 ease-out",
            "h-auto md:h-[520px]",
            inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-12"
          )}
          style={{ transitionDelay: "80ms" }}
        >
          {/* ── Photo — absolute, left 42%, full card height ── */}
          <div
            className={cn(
              "relative md:absolute md:inset-y-0 md:left-0 md:w-[42%]",
              "h-72 md:h-auto overflow-hidden",
              "transition-all duration-1000 ease-out",
              inView ? "opacity-100" : "opacity-0"
            )}
            style={{ transitionDelay: "200ms" }}
          >
            <Image
              src="/media/ceoedumax.png"
              alt="Okolo Uchenna Maxwell"
              fill
              sizes="(max-width: 768px) 100vw, 42vw"
              className="object-cover object-top"
              priority
            />
          </div>

          {/* ── Right panel — name top, bio bottom ── */}
          <div className="relative md:absolute md:inset-y-0 md:right-0 md:w-[62%] flex flex-col justify-between p-8 md:p-14">

            {/* Name — slides in from right */}
            <div
              className={cn(
                "transition-all duration-700 ease-out",
                inView ? "opacity-100 translate-x-0" : "opacity-0 translate-x-10"
              )}
              style={{ transitionDelay: "320ms" }}
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-foreground/40 mb-5">
                Meet the founder
              </p>
              <h2
                className="font-black uppercase leading-[0.88] tracking-tight text-foreground select-none"
                style={{ fontSize: "clamp(3rem, 5.5vw, 5.2rem)" }}
              >
                OKOLO<br />UCHENNA
              </h2>
            </div>

            {/* Bio — fades up */}
            <div
              className={cn(
                "transition-all duration-700 ease-out",
                inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
              )}
              style={{ transitionDelay: "500ms" }}
            >
              <p className="text-sm text-foreground leading-relaxed" style={{ maxWidth: 280 }}>
                <span className="font-semibold">Uchenna is the founder and CEO of EduMax Solutions.</span> He spent six years teaching and running school operations before he started EduMax. He watched teachers buried in paperwork while students prepared for JAMB on printed past questions from years back. No software existed at a price Nigerian schools could afford.
              </p>
              <p className="text-sm text-foreground/50 leading-relaxed mt-3" style={{ maxWidth: 280 }}>
                He built EduMax to close that gap. Offline exam practice on any device. A school portal that fits how Nigerian schools actually work. A CBT server any school can set up in one afternoon.
              </p>

              {/* Rule draws left to right */}
              <div
                className={cn(
                  "h-px bg-foreground/12 mt-6 origin-left transition-all duration-1000 ease-out",
                  inView ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
                )}
                style={{ transitionDelay: "720ms", maxWidth: 280 }}
              />
              <p className="text-[9px] uppercase tracking-[0.2em] text-foreground/35 mt-3">
                Founder and CEO, EduMax Solutions
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
