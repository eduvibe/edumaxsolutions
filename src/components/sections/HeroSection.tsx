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
    icon: <Laptop className="h-6 w-6" />,
    title: "Offline CBT & LMS",
    description: "Computer-based testing and learning management — no internet required after setup.",
    link: "/solutions/bravo-central",
  },
  {
    icon: <Layout className="h-6 w-6" />,
    title: "School Websites",
    description: "Responsive, modern school websites that handle admissions and enquiries online.",
    link: "/#solutions",
  },
  {
    icon: <GraduationCap className="h-6 w-6" />,
    title: "School Portal",
    description: "Results, fees, timetables and parent communication in one place.",
    link: "/solutions/prime-portal",
  },
  {
    icon: <CalendarDays className="h-6 w-6" />,
    title: "Academics Planning",
    description: "Curriculum consulting by a certified Educational Administrator.",
    link: "/#solutions",
  },
];

// Orbital radius and angles — scaled to fit any screen via viewBox
const ANGLES = [270, 0, 90, 180]; // top, right, bottom, left
const VB = 320; // viewBox size
const CX = VB / 2;
const R_OUTER = 128;
const R_INNER = 90;
const NODE_R = 22;

export function HeroSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = services[activeIndex];

  return (
    <section className="relative pt-20 md:pt-32 bg-gradient-to-br from-foreground/5 via-background to-background overflow-hidden">
      <ParallaxWrapper
        offset={80}
        className="absolute inset-0 overflow-hidden pointer-events-none z-0"
      >
        <FloatingDecor />
        <div aria-hidden="true" className="absolute inset-0 grid grid-cols-2 -space-x-52 opacity-10 dark:opacity-5">
          <div className="blur-[106px] h-56 bg-gradient-to-br from-foreground/30 to-foreground/10" />
          <div className="blur-[106px] h-32 bg-gradient-to-r from-foreground/20 to-foreground/5" />
        </div>
      </ParallaxWrapper>

      <div className="container mx-auto px-4 md:px-6 relative z-10">
        {/* ── Hero headline + image ── */}
        <div className="grid md:grid-cols-2 gap-10 items-center mb-16">
          <div className="space-y-6 text-center md:text-left animate-in fade-in slide-in-from-bottom-10 duration-700 ease-out">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground">
              Best CBT &amp; School Portal Software in Nigeria
            </h1>
            <p className="text-lg text-muted-foreground">
              EduMax Solutions provides the most <strong>affordable LMS</strong> and
              comprehensive <strong>School Portal</strong>. Trusted by schools across Nigeria.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center md:justify-start">
              <Button asChild size="lg" className="bg-foreground hover:bg-foreground/80 text-background shadow-lg">
                <Link href="/#solutions">
                  Explore Solutions <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <RequestDemoModal>
                <Button size="lg" variant="outline" className="border-foreground/30 text-foreground hover:bg-foreground/5">
                  <CalendarDays className="mr-2 h-5 w-5" />
                  Request a Demo
                </Button>
              </RequestDemoModal>
            </div>
          </div>

          <div className="relative group animate-in fade-in zoom-in-95 duration-700 ease-out delay-200">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-foreground/30 via-foreground/15 to-foreground/10 rounded-xl blur opacity-40 group-hover:opacity-60 transition duration-700" />
            <Image
              src="/media/heroimage.png"
              alt="EduMax Solutions Platform Showcase"
              width={600}
              height={400}
              sizes="(max-width: 768px) 100vw, 50vw"
              className="rounded-xl shadow-2xl relative w-full h-auto"
              priority
            />
          </div>
        </div>

        {/* ── Our Services — SVG orbital ── */}
        <div className="pb-12 md:pb-20">
          <div className="text-center mb-8">
            <span className="inline-block py-1 px-4 rounded-full bg-foreground/8 text-foreground text-sm font-semibold tracking-widest uppercase border border-foreground/15">
              Our Services
            </span>
          </div>

          {/* Two-column on md+: orbit left, detail panel right */}
          <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12 justify-center">

            {/* SVG orbit — scales via viewBox, max-width caps it */}
            <div className="w-full max-w-[300px] md:max-w-[340px] shrink-0">
              <svg
                viewBox={`0 0 ${VB} ${VB}`}
                className="w-full h-auto"
                aria-label="Our services diagram"
              >
                {/* Outer dashed ring */}
                <circle
                  cx={CX} cy={CX} r={R_OUTER}
                  stroke="currentColor" strokeOpacity="0.12" strokeWidth="1"
                  strokeDasharray="6 8" fill="none"
                  className="text-foreground"
                  style={{ transformOrigin: `${CX}px ${CX}px`, animation: "edumax-spin 28s linear infinite" }}
                />
                {/* Inner dashed ring */}
                <circle
                  cx={CX} cy={CX} r={R_INNER}
                  stroke="currentColor" strokeOpacity="0.07" strokeWidth="1"
                  strokeDasharray="4 10" fill="none"
                  className="text-foreground"
                  style={{ transformOrigin: `${CX}px ${CX}px`, animation: "edumax-spin-reverse 20s linear infinite" }}
                />
                {/* Spokes */}
                {ANGLES.map((deg, i) => {
                  const rad = (deg * Math.PI) / 180;
                  return (
                    <line
                      key={i}
                      x1={CX} y1={CX}
                      x2={CX + R_OUTER * Math.cos(rad)}
                      y2={CX + R_OUTER * Math.sin(rad)}
                      stroke="currentColor"
                      strokeOpacity={i === activeIndex ? 0.3 : 0.07}
                      strokeWidth="1" strokeDasharray="3 5"
                      className="text-foreground transition-all duration-500"
                    />
                  );
                })}
                {/* Centre circle background */}
                <circle cx={CX} cy={CX} r={R_INNER - 8} fill="white" fillOpacity="0.03" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" />

                {/* Orbit nodes */}
                {services.map((svc, i) => {
                  const deg = ANGLES[i];
                  const rad = (deg * Math.PI) / 180;
                  const nx = CX + R_OUTER * Math.cos(rad);
                  const ny = CX + R_OUTER * Math.sin(rad);
                  const isActive = i === activeIndex;
                  return (
                    <g key={i} style={{ cursor: "pointer" }} onClick={() => setActiveIndex(i)} role="button" aria-label={svc.title}>
                      {/* Pulse on active */}
                      {isActive && (
                        <circle cx={nx} cy={ny} r={NODE_R + 6} fill="currentColor" fillOpacity="0.06" className="text-foreground animate-ping" style={{ animationDuration: "2s" }} />
                      )}
                      <circle
                        cx={nx} cy={ny} r={NODE_R}
                        fill={isActive ? "currentColor" : "white"}
                        fillOpacity={isActive ? 1 : 0.9}
                        stroke="currentColor"
                        strokeOpacity={isActive ? 1 : 0.2}
                        strokeWidth="1.5"
                        className="text-foreground transition-all duration-300"
                      />
                    </g>
                  );
                })}

                {/* Centre EduMax logo mark (simple E) */}
                <text
                  x={CX} y={CX + 6}
                  textAnchor="middle"
                  fontSize="18"
                  fontWeight="800"
                  fill="currentColor"
                  fillOpacity="0.15"
                  className="text-foreground select-none"
                >
                  E
                </text>
              </svg>
            </div>

            {/* Active service detail card */}
            <div className="w-full max-w-sm">
              {services.map((svc, i) => (
                <button
                  key={i}
                  onClick={() => setActiveIndex(i)}
                  className={`w-full text-left flex items-start gap-4 px-5 py-4 rounded-xl border transition-all duration-300 mb-2 last:mb-0 ${
                    i === activeIndex
                      ? "bg-foreground text-background border-foreground shadow-lg"
                      : "bg-card border-border hover:border-foreground/30 hover:bg-muted/40"
                  }`}
                >
                  <span className={`mt-0.5 p-2 rounded-lg shrink-0 ${i === activeIndex ? "bg-background/15" : "bg-foreground/8"}`}>
                    <span className={i === activeIndex ? "text-background" : "text-foreground"}>
                      {svc.icon}
                    </span>
                  </span>
                  <div className="min-w-0">
                    <p className={`text-sm font-bold leading-snug ${i === activeIndex ? "text-background" : "text-foreground"}`}>
                      {svc.title}
                    </p>
                    <p className={`text-xs leading-relaxed mt-0.5 line-clamp-2 ${i === activeIndex ? "text-background/70" : "text-muted-foreground"}`}>
                      {svc.description}
                    </p>
                    {i === activeIndex && (
                      <Link
                        href={svc.link}
                        className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-background/80 underline underline-offset-2 hover:text-background transition-colors"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Learn more <ArrowRight className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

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
