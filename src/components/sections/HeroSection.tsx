
"use client";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { Laptop, Layout, GraduationCap, CalendarDays, ArrowRight } from "lucide-react";
import { RequestDemoModal } from "@/components/RequestDemoModal";
import { FloatingDecor } from "@/components/FloatingDecor";
import { ParallaxWrapper } from "@/components/ParallaxWrapper";
import { useState } from "react";

const services = [
  {
    icon: <Laptop className="h-7 w-7" />,
    title: "Offline CBT & LMS",
    description: "Robust computer-based testing and learning management for seamless education — no internet required after setup.",
    link: "/solutions/bravo-central",
  },
  {
    icon: <Layout className="h-7 w-7" />,
    title: "School Websites",
    description: "Responsive, modern school websites that represent your brand excellence and handle admissions online.",
    link: "/#solutions",
  },
  {
    icon: <GraduationCap className="h-7 w-7" />,
    title: "School Portal",
    description: "Comprehensive management portal for students, staff, parents — results, fees, timetables and communication in one place.",
    link: "/solutions/prime-portal",
  },
  {
    icon: <CalendarDays className="h-7 w-7" />,
    title: "Academics Planning",
    description: "Expert consulting by a certified Educational Administrator to optimise your curriculum and school strategy.",
    link: "/#solutions",
  },
];

export function HeroSection() {
  const [activeIndex, setActiveIndex] = useState(0);

  const active = services[activeIndex];

  // Positions for the 4 service nodes on the circle (in degrees)
  const angles = [270, 0, 90, 180]; // top, right, bottom, left

  return (
    <section className="relative pt-20 md:pt-32 bg-gradient-to-br from-foreground/5 via-background to-background overflow-hidden">
      <ParallaxWrapper
        offset={100}
        className="absolute inset-0 overflow-hidden pointer-events-none z-0"
      >
        <FloatingDecor />
        <div
          aria-hidden="true"
          className="absolute inset-0 grid grid-cols-2 -space-x-52 opacity-10 dark:opacity-5"
        >
          <div className="blur-[106px] h-56 bg-gradient-to-br from-foreground/30 to-foreground/10" />
          <div className="blur-[106px] h-32 bg-gradient-to-r from-foreground/20 to-foreground/5" />
        </div>
      </ParallaxWrapper>

      <div className="container mx-auto px-4 md:px-6 relative z-10">
        {/* Hero top — headline + image */}
        <div className="grid md:grid-cols-2 gap-12 items-center mb-12">
          <ParallaxWrapper
            offset={-30}
            className="space-y-6 text-center md:text-left animate-in fade-in slide-in-from-bottom-10 duration-1000 ease-out"
          >
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground">
              <span className="text-foreground">Best CBT</span> &amp;{" "}
              <span className="text-foreground">School Portal</span> Software in Nigeria
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground">
              EduMax Solutions provides the most <strong>affordable LMS</strong> and
              comprehensive <strong>School Portal</strong>. Trusted by schools across Nigeria
              for primary and secondary education.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
              <Button
                asChild
                size="lg"
                className="bg-foreground hover:bg-foreground/80 text-background shadow-lg transform hover:scale-[1.03] transition-all duration-300"
              >
                <Link href="/#solutions">
                  <span className="flex items-center gap-2">
                    Explore Solutions
                    <ArrowRight className="h-5 w-5" />
                  </span>
                </Link>
              </Button>
              <RequestDemoModal>
                <Button
                  size="lg"
                  variant="outline"
                  className="shadow-lg transform hover:scale-[1.03] transition-all duration-300 border-foreground/30 text-foreground hover:bg-foreground/5 hover:text-foreground"
                >
                  <span className="flex items-center gap-2">
                    <CalendarDays className="h-5 w-5" />
                    Request a Demo
                  </span>
                </Button>
              </RequestDemoModal>
            </div>
          </ParallaxWrapper>

          <ParallaxWrapper
            offset={-60}
            className="relative group animate-in fade-in zoom-in-95 duration-1000 ease-out delay-300"
          >
            <div className="absolute -inset-0.5 bg-gradient-to-r from-foreground/30 via-foreground/15 to-foreground/10 rounded-lg blur opacity-40 group-hover:opacity-60 transition duration-1000 group-hover:duration-200 animate-tilt" />
            <div className="relative">
              <Image
                src="/media/heroimage.png"
                alt="EduMax Solutions Platform Showcase"
                width={600}
                height={400}
                className="rounded-lg shadow-2xl relative"
                data-ai-hint="education tech"
                priority
              />
            </div>
          </ParallaxWrapper>
        </div>

        {/* ── Animated Services Orbits ── */}
        <div className="relative z-20 pb-10 md:pb-16">
          <div className="text-center mb-10">
            <span className="inline-block py-1 px-3 rounded-full bg-foreground/8 text-foreground text-sm font-semibold tracking-wide uppercase border border-foreground/15">
              Our Services
            </span>
          </div>

          {/* Orbit layout */}
          <div className="flex items-center justify-center">
            <div className="relative" style={{ width: 420, height: 420 }}>
              {/* ── SVG: rotating dashed rings + spokes ── */}
              <svg
                className="absolute inset-0 w-full h-full"
                viewBox="0 0 420 420"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                {/* Outer dashed orbit ring — spins */}
                <circle
                  cx="210"
                  cy="210"
                  r="175"
                  stroke="currentColor"
                  strokeOpacity="0.12"
                  strokeWidth="1"
                  strokeDasharray="6 8"
                  className="text-foreground"
                  style={{ transformOrigin: "210px 210px", animation: "edumax-spin 28s linear infinite" }}
                />
                {/* Inner dashed ring — counter-spins */}
                <circle
                  cx="210"
                  cy="210"
                  r="130"
                  stroke="currentColor"
                  strokeOpacity="0.08"
                  strokeWidth="1"
                  strokeDasharray="4 10"
                  className="text-foreground"
                  style={{ transformOrigin: "210px 210px", animation: "edumax-spin-reverse 20s linear infinite" }}
                />
                {/* Static spoke lines from center to each node */}
                {angles.map((deg, i) => {
                  const rad = (deg * Math.PI) / 180;
                  const x2 = 210 + 175 * Math.cos(rad);
                  const y2 = 210 + 175 * Math.sin(rad);
                  return (
                    <line
                      key={i}
                      x1="210"
                      y1="210"
                      x2={x2}
                      y2={y2}
                      stroke="currentColor"
                      strokeOpacity={i === activeIndex ? 0.25 : 0.06}
                      strokeWidth="1"
                      strokeDasharray="3 5"
                      className="text-foreground transition-all duration-500"
                    />
                  );
                })}
              </svg>

              {/* ── Centre circle: active service content ── */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div
                  className="rounded-full bg-card border border-border/60 shadow-2xl flex flex-col items-center justify-center text-center px-6 transition-all duration-500"
                  style={{ width: 220, height: 220 }}
                >
                  <div className="p-3 rounded-full bg-foreground text-background mb-3 transition-all duration-300">
                    {active.icon}
                  </div>
                  <h3 className="text-sm font-bold text-foreground leading-snug mb-1">
                    {active.title}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                    {active.description}
                  </p>
                  <Link
                    href={active.link}
                    className="mt-2 text-xs font-semibold text-foreground underline underline-offset-2 hover:opacity-70 transition-opacity"
                  >
                    Learn more →
                  </Link>
                </div>
              </div>

              {/* ── Orbit nodes ── */}
              {services.map((svc, i) => {
                const deg = angles[i];
                const rad = (deg * Math.PI) / 180;
                const r = 175;
                const cx = 210 + r * Math.cos(rad);
                const cy = 210 + r * Math.sin(rad);
                const isActive = i === activeIndex;

                return (
                  <button
                    key={i}
                    onClick={() => setActiveIndex(i)}
                    aria-label={svc.title}
                    className="absolute group focus:outline-none"
                    style={{
                      left: cx - 28,
                      top: cy - 28,
                      width: 56,
                      height: 56,
                    }}
                  >
                    {/* Pulse ring on active */}
                    {isActive && (
                      <span className="absolute inset-0 rounded-full bg-foreground/10 animate-ping" />
                    )}
                    <span
                      className={`
                        relative flex items-center justify-center w-full h-full rounded-full border-2 shadow-lg transition-all duration-300
                        ${isActive
                          ? "bg-foreground text-background border-foreground scale-110 shadow-foreground/20"
                          : "bg-card text-foreground border-border hover:border-foreground/40 hover:scale-105"
                        }
                      `}
                    >
                      {svc.icon}
                    </span>
                    {/* Tooltip label */}
                    <span
                      className={`
                        absolute whitespace-nowrap text-xs font-semibold text-foreground transition-all duration-300
                        ${deg === 270 ? "bottom-full mb-2 left-1/2 -translate-x-1/2" : ""}
                        ${deg === 90  ? "top-full mt-2 left-1/2 -translate-x-1/2" : ""}
                        ${deg === 0   ? "left-full ml-2 top-1/2 -translate-y-1/2" : ""}
                        ${deg === 180 ? "right-full mr-2 top-1/2 -translate-y-1/2" : ""}
                      `}
                    >
                      {svc.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Keyframe animations injected via style tag */}
      <style>{`
        @keyframes edumax-spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        @keyframes edumax-spin-reverse {
          from { transform: rotate(0deg); }
          to   { transform: rotate(-360deg); }
        }
      `}</style>
    </section>
  );
}
