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

const easing = "cubic-bezier(0.16, 1, 0.3, 1)";

function anim(inView: boolean, delay: number, from: string = "translateY(28px)"): React.CSSProperties {
  return {
    opacity: inView ? 1 : 0,
    transform: inView ? "translate(0,0)" : from,
    transition: `opacity 700ms ${easing} ${delay}ms, transform 700ms ${easing} ${delay}ms`,
  };
}

export function FounderProfileSection() {
  const { ref, inView } = useInView();

  return (
    <section id="founder" className="relative overflow-hidden py-10 md:py-16" ref={ref}>

      {/* Dark strip behind left side */}
      <div
        className="absolute inset-y-0 left-0 w-[36%] bg-foreground hidden md:block"
        style={{ opacity: inView ? 1 : 0, transition: `opacity 600ms ${easing} 0ms` }}
      />

      <div className="container mx-auto px-4 md:px-6 relative z-10">

        {/* Card — fixed height on desktop */}
        <div
          className="bg-white shadow-2xl overflow-hidden"
          style={{
            ...anim(inView, 80),
            minHeight: 500,
          }}
        >
          <div className="relative flex flex-col md:flex-row" style={{ minHeight: 500 }}>

            {/* Photo — fixed width left column, full height */}
            <div
              className="relative w-full md:w-[40%] shrink-0"
              style={{ minHeight: 320 }}
            >
              <div
                className="absolute inset-0"
                style={anim(inView, 180, "scale(1.04)")}
              >
                <Image
                  src="/media/ceoedumax.png"
                  alt="Okolo Uchenna Maxwell"
                  fill
                  sizes="(max-width: 768px) 100vw, 40vw"
                  className="object-cover object-top"
                  priority
                />
              </div>
            </div>

            {/* Right panel — name top, bio bottom */}
            <div className="flex flex-col justify-between flex-1 p-8 md:p-12">

              {/* Label + name */}
              <div style={anim(inView, 300, "translateX(32px)")}>
                <p
                  className="font-semibold uppercase text-foreground/40"
                  style={{ fontSize: 10, letterSpacing: "0.22em", marginBottom: 20 }}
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
              <div style={anim(inView, 480)}>
                <p className="text-sm text-foreground leading-relaxed">
                  <span className="font-semibold">Uchenna is the founder and CEO of EduMax Solutions.</span>{" "}
                  He spent six years teaching and running school operations before he started EduMax. He watched teachers buried in paperwork while students prepared for JAMB on printed past questions from years back. No software existed at a price Nigerian schools could afford.
                </p>
                <p className="text-sm text-foreground/50 leading-relaxed mt-3">
                  He built EduMax to close that. Offline exam practice on any device. A school portal that fits how Nigerian schools work. A CBT server any school can set up in one afternoon.
                </p>

                {/* Rule */}
                <div
                  className="h-px bg-foreground/15 mt-6 origin-left"
                  style={{
                    transform: inView ? "scaleX(1)" : "scaleX(0)",
                    opacity: inView ? 1 : 0,
                    transition: `transform 1000ms ${easing} 700ms, opacity 1000ms ${easing} 700ms`,
                  }}
                />
                <p
                  className="uppercase text-foreground/35 mt-3"
                  style={{ fontSize: 9, letterSpacing: "0.2em" }}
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
