"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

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

const E = "cubic-bezier(0.16, 1, 0.3, 1)";

function reveal(inView: boolean, delay: number): React.CSSProperties {
  return {
    opacity: inView ? 1 : 0,
    transform: inView ? "translateY(0px)" : "translateY(36px)",
    transition: `opacity 750ms ${E} ${delay}ms, transform 750ms ${E} ${delay}ms`,
  };
}

export function FounderProfileSection() {
  const { ref, inView } = useInView();

  return (
    <section id="founder" className="relative overflow-hidden py-12 md:py-20" ref={ref}>

      {/* Dark strip — left third, desktop only */}
      <div
        className="absolute inset-y-0 left-0 w-[36%] bg-foreground hidden md:block"
        style={{ opacity: inView ? 1 : 0, transition: `opacity 600ms ${E} 0ms` }}
      />

      <div className="container mx-auto px-4 md:px-6 relative z-10">
        <div
          className="bg-white shadow-2xl overflow-hidden"
          style={{ ...reveal(inView, 60), minHeight: 480 }}
        >
          <div
            className="relative flex flex-col md:flex-row"
            style={{ minHeight: 480 }}
          >

            {/* Left — circular headshot centred in column */}
            <div
              className="w-full md:w-[38%] shrink-0 flex items-center justify-center py-12 md:py-0 bg-muted/10"
              style={reveal(inView, 180)}
            >
              <div
                className="relative rounded-full overflow-hidden border-4 border-white shadow-xl"
                style={{ width: 220, height: 220 }}
              >
                <Image
                  src="/media/ceoedumax.png"
                  alt="Okolo Uchenna Maxwell"
                  fill
                  sizes="220px"
                  className="object-cover object-top"
                  priority
                />
              </div>
            </div>

            {/* Right — name top, bio bottom */}
            <div className="flex flex-col justify-between flex-1 p-8 md:p-12">

              {/* Label + name */}
              <div style={reveal(inView, 280)}>
                <p
                  className="font-semibold uppercase text-foreground"
                  style={{ fontSize: 10, letterSpacing: "0.22em", marginBottom: 20, opacity: 0.45 }}
                >
                  Meet the founder
                </p>
                <h2
                  className="font-black uppercase text-foreground leading-none tracking-tight"
                  style={{ fontSize: "clamp(2rem, 4vw, 3.4rem)" }}
                >
                  OKOLO<br />UCHENNA
                </h2>
              </div>

              {/* Bio */}
              <div style={reveal(inView, 420)}>
                <p className="text-sm text-foreground leading-relaxed">
                  <span className="font-semibold">Uchenna is the founder and CEO of EduMax Solutions.</span>{" "}
                  He spent six years teaching and running school operations before he started EduMax. He watched teachers buried in paperwork while students prepared for JAMB on printed past questions from years back. No software existed at a price Nigerian schools could afford.
                </p>
                <p className="text-sm text-foreground leading-relaxed mt-3">
                  He built EduMax to close that. Offline exam practice on any device. A school portal that fits how Nigerian schools work. A CBT server any school can set up in one afternoon.
                </p>

                {/* Rule */}
                <div
                  className="h-px bg-foreground/20 mt-6 origin-left"
                  style={{
                    transform: inView ? "scaleX(1)" : "scaleX(0)",
                    opacity: inView ? 1 : 0,
                    transition: `transform 1000ms ${E} 650ms, opacity 1000ms ${E} 650ms`,
                  }}
                />
                <p
                  className="text-foreground mt-3"
                  style={{ fontSize: 9, letterSpacing: "0.2em", textTransform: "uppercase", opacity: 0.4 }}
                >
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
