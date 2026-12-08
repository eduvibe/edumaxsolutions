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
    icon: Laptop,
    title: "Offline CBT & LMS",
    description: "Computer-based testing and learning management — no internet required after setup.",
    link: "/solutions/bravo-central",
  },
  {
    icon: Layout,
    title: "School Websites",
    description: "Responsive, modern school websites that handle admissions and enquiries online.",
    link: "/#solutions",
  },
  {
    icon: GraduationCap,
    title: "School Portal",
    description: "Results, fees, timetables and parent communication — all in one place.",
    link: "/solutions/prime-portal",
  },
  {
    icon: CalendarDays,
    title: "Academics Planning",
    description: "Curriculum consulting by a certified Educational Administrator.",
    link: "/#solutions",
  },
];

// Orbital geometry — all in SVG viewBox units (500×500)
const VB = 500;
const CX = 250;
const CY = 250;
const ORBIT_R = 185;   // radius of the node ring
const CENTER_R = 120;  // radius of the centre content circle
const NODE_R = 28;     // radius of each service node button

// Place 4 nodes: top, right, bottom, left
const NODE_ANGLES_DEG = [270, 0, 90, 180];

function degToRad(d: number) {
  return (d * Math.PI) / 180;
}

export function HeroSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = services[activeIndex];
  const ActiveIcon = active.icon;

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

        {/* ── Our Services ── */}
        <div className="pb-12 md:pb-20">
          <div className="text-center mb-10">
            <span className="inline-block py-1 px-4 rounded-full bg-foreground/8 text-foreground text-sm font-semibold tracking-widest uppercase border border-foreground/15">
              Our Services
            </span>
          </div>

          {/* Orbital — SVG scales via viewBox, capped width on desktop */}
          <div className="flex justify-center">
            <div className="relative w-full max-w-[340px] sm:max-w-[400px] md:max-w-[460px]">
              <svg
                viewBox={`0 0 ${VB} ${VB}`}
                className="w-full h-auto"
                style={{ overflow: "visible" }}
                aria-label="EduMax services diagram"
              >
                {/* ── Outer orbit ring — slow spin ── */}
                <circle
                  cx={CX} cy={CY} r={ORBIT_R}
                  fill="none"
                  stroke="currentColor" strokeOpacity="0.13" strokeWidth="1.5"
                  strokeDasharray="8 10"
                  className="text-foreground"
                  style={{
                    transformOrigin: `${CX}px ${CY}px`,
                    animation: "edumax-spin 30s linear infinite",
                  }}
                />

                {/* ── Inner dashed ring — counter-spin ── */}
                <circle
                  cx={CX} cy={CY} r={ORBIT_R - 28}
                  fill="none"
                  stroke="currentColor" strokeOpacity="0.07" strokeWidth="1"
                  strokeDasharray="4 12"
                  className="text-foreground"
                  style={{
                    transformOrigin: `${CX}px ${CY}px`,
                    animation: "edumax-spin-reverse 22s linear infinite",
                  }}
                />

                {/* ── Spoke lines from centre to each node ── */}
                {NODE_ANGLES_DEG.map((deg, i) => {
                  const rad = degToRad(deg);
                  return (
                    <line
                      key={`spoke-${i}`}
                      x1={CX} y1={CY}
                      x2={CX + ORBIT_R * Math.cos(rad)}
                      y2={CY + ORBIT_R * Math.sin(rad)}
                      stroke="currentColor"
                      strokeOpacity={i === activeIndex ? 0.35 : 0.08}
                      strokeWidth="1"
                      strokeDasharray="4 6"
                      className="text-foreground transition-all duration-500"
                    />
                  );
                })}

                {/* ── Centre content circle ── */}
                {/* Shadow/glow ring */}
                <circle
                  cx={CX} cy={CY} r={CENTER_R + 4}
                  fill="none"
                  stroke="currentColor" strokeOpacity="0.06" strokeWidth="8"
                  className="text-foreground"
                />
                {/* White fill circle */}
                <circle
                  cx={CX} cy={CY} r={CENTER_R}
                  fill="white"
                  stroke="currentColor" strokeOpacity="0.1" strokeWidth="1.5"
                  className="text-foreground"
                  style={{ filter: "drop-shadow(0 4px 24px rgba(0,0,0,0.10))" }}
                />

                {/* ── Orbit node buttons ── */}
                {services.map((svc, i) => {
                  const deg = NODE_ANGLES_DEG[i];
                  const rad = degToRad(deg);
                  const nx = CX + ORBIT_R * Math.cos(rad);
                  const ny = CY + ORBIT_R * Math.sin(rad);
                  const isActive = i === activeIndex;
                  const Icon = svc.icon;

                  return (
                    <g
                      key={`node-${i}`}
                      onClick={() => setActiveIndex(i)}
                      style={{ cursor: "pointer" }}
                      role="button"
                      aria-label={svc.title}
                      aria-pressed={isActive}
                    >
                      {/* Pulse ring on active */}
                      {isActive && (
                        <circle
                          cx={nx} cy={ny} r={NODE_R + 10}
                          fill="currentColor" fillOpacity="0.07"
                          className="text-foreground"
                          style={{ animation: "edumax-pulse 2s ease-out infinite" }}
                        />
                      )}
                      {/* Node circle */}
                      <circle
                        cx={nx} cy={ny} r={NODE_R}
                        fill={isActive ? "rgb(10 10 10)" : "white"}
                        stroke="currentColor"
                        strokeOpacity={isActive ? 1 : 0.18}
                        strokeWidth={isActive ? 2 : 1.5}
                        className="text-foreground transition-all duration-300"
                        style={{ filter: isActive ? "drop-shadow(0 2px 8px rgba(0,0,0,0.25))" : undefined }}
                      />
                      {/* Node icon — rendered as foreignObject for Lucide */}
                      <foreignObject
                        x={nx - NODE_R + 8}
                        y={ny - NODE_R + 8}
                        width={(NODE_R - 8) * 2}
                        height={(NODE_R - 8) * 2}
                        style={{ pointerEvents: "none" }}
                      >
                        {/* eslint-disable-next-line @typescript-eslint/ban-ts-comment */}
                        {/* foreignObject requires xmlns on the inner html element in some renderers */}
                        <div className="w-full h-full flex items-center justify-center">
                          <Icon
                            className="transition-colors duration-300"
                            style={{
                              width: 20,
                              height: 20,
                              color: isActive ? "white" : "rgb(60 60 60)",
                            }}
                          />
                        </div>
                      </foreignObject>

                      {/* Node label — positioned outside the ring */}
                      {(() => {
                        const PAD = 14;
                        let tx = nx;
                        let ty = ny;
                        let anchor = "middle";
                        if (deg === 270) { ty = ny - NODE_R - PAD; anchor = "middle"; }
                        if (deg === 90)  { ty = ny + NODE_R + PAD + 10; anchor = "middle"; }
                        if (deg === 0)   { tx = nx + NODE_R + PAD; ty = ny + 5; anchor = "start"; }
                        if (deg === 180) { tx = nx - NODE_R - PAD; ty = ny + 5; anchor = "end"; }
                        return (
                          <text
                            x={tx} y={ty}
                            textAnchor={anchor as "middle" | "start" | "end"}
                            fontSize="13"
                            fontWeight={isActive ? "700" : "500"}
                            fill="currentColor"
                            fillOpacity={isActive ? 0.9 : 0.5}
                            className="text-foreground transition-all duration-300 select-none"
                          >
                            {svc.title}
                          </text>
                        );
                      })()}
                    </g>
                  );
                })}
              </svg>

              {/* ── Centre content — absolutely positioned over SVG centre ── */}
              {/* We use a positioned div overlay instead of foreignObject for better rendering */}
              <div
                className="absolute flex flex-col items-center justify-center text-center px-3 pointer-events-none"
                style={{
                  // Centre the div over the SVG circle.
                  // SVG viewBox is 500×500, centre at 250,250, circle r=120.
                  // As a percentage of rendered SVG width:
                  left: `${((CX - CENTER_R) / VB) * 100}%`,
                  top:  `${((CY - CENTER_R) / VB) * 100}%`,
                  width:  `${(CENTER_R * 2 / VB) * 100}%`,
                  height: `${(CENTER_R * 2 / VB) * 100}%`,
                }}
              >
                {/* Icon badge */}
                <div
                  className="rounded-full bg-foreground text-background flex items-center justify-center mb-2 transition-all duration-300"
                  style={{ width: "28%", height: "28%", minWidth: 28, minHeight: 28 }}
                >
                  <ActiveIcon style={{ width: "55%", height: "55%" }} />
                </div>

                {/* Title */}
                <p className="font-bold text-foreground leading-tight transition-all duration-300" style={{ fontSize: "clamp(9px, 2.5vw, 13px)" }}>
                  {active.title}
                </p>

                {/* Description */}
                <p className="text-muted-foreground leading-snug mt-1 transition-all duration-300" style={{ fontSize: "clamp(7px, 1.8vw, 10px)" }}>
                  {active.description}
                </p>

                {/* Link */}
                <a
                  href={active.link}
                  className="mt-1 font-semibold text-foreground underline underline-offset-2 hover:opacity-70 transition-opacity pointer-events-auto"
                  style={{ fontSize: "clamp(7px, 1.8vw, 10px)" }}
                >
                  Learn more →
                </a>
              </div>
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
        @keyframes edumax-pulse {
          0%   { transform: scale(1);   opacity: 0.7; }
          100% { transform: scale(1.6); opacity: 0; }
        }
      `}</style>
    </section>
  );
}
