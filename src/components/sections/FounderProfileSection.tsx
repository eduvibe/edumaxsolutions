"use client";

import Image from "next/image";
import { Briefcase, Award, Quote } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

function useInView(threshold = 0.2) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); obs.disconnect(); } }, { threshold });
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, inView };
}

export function FounderProfileSection() {
  const { ref, inView } = useInView(0.15);

  return (
    <section id="founder" className="py-20 md:py-28 bg-background overflow-hidden" ref={ref}>
      <div className="container mx-auto px-4 md:px-6">

        {/* Heading */}
        <div className={cn(
          "text-center mb-16 transition-all duration-700 ease-out",
          inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
        )}>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground mb-3">Leadership</p>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">Meet Our Founder</h2>
        </div>

        {/* Two-column layout */}
        <div className="grid md:grid-cols-2 gap-12 md:gap-20 items-center">

          {/* Left — photo with floating badge */}
          <div className={cn(
            "relative transition-all duration-700 ease-out delay-150",
            inView ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-12"
          )}>
            {/* Decorative ring */}
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-foreground/6 via-transparent to-foreground/4 -z-10" />

            <div className="rounded-2xl overflow-hidden shadow-2xl border border-border">
              <Image
                src="/media/ceoedumax.png"
                alt="Okolo Uchenna Maxwell, Founder of EduMax Solutions"
                width={520}
                height={620}
                sizes="(max-width: 768px) 100vw, 50vw"
                className="w-full h-auto object-cover"
                priority
              />
            </div>

            {/* Floating credential badge */}
            <div className={cn(
              "absolute -bottom-5 -right-4 md:-right-8 bg-foreground text-background rounded-2xl px-5 py-4 shadow-xl transition-all duration-700 ease-out delay-500",
              inView ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-4 scale-95"
            )}>
              <p className="text-2xl font-extrabold leading-none">6+</p>
              <p className="text-xs text-background/60 mt-0.5">Years in Education</p>
            </div>
          </div>

          {/* Right — text content */}
          <div className={cn(
            "space-y-7 transition-all duration-700 ease-out delay-300",
            inView ? "opacity-100 translate-x-0" : "opacity-0 translate-x-12"
          )}>
            {/* Quote mark */}
            <Quote className="h-10 w-10 text-foreground/10" />

            <div>
              <h3 className="text-2xl md:text-3xl font-extrabold text-foreground leading-tight">
                Okolo Uchenna Maxwell
              </h3>
              <p className="text-sm text-muted-foreground mt-1">Founder &amp; CEO, EduMax Solutions</p>
            </div>

            {/* Credential pills */}
            <div className="flex flex-wrap gap-3">
              {[
                { icon: <Briefcase className="h-3.5 w-3.5" />, label: "6+ Years in Education" },
                { icon: <Award className="h-3.5 w-3.5" />, label: "Teaching & School Management" },
              ].map((c) => (
                <span key={c.label} className="inline-flex items-center gap-1.5 text-xs font-semibold border border-border rounded-full px-3 py-1.5 text-foreground/70">
                  {c.icon}{c.label}
                </span>
              ))}
            </div>

            <p className="text-base text-foreground/75 leading-relaxed">
              With over six years of dedicated experience in teaching and school management, Okolo founded EduMax Solutions to bridge the gap between traditional education and modern technology. His firsthand understanding of Nigerian schools fuels his passion for empowering students and educators alike.
            </p>

            <p className="text-base text-foreground/75 leading-relaxed">
              His vision is to deliver impactful, easy-to-use software that improves learning outcomes and streamlines school operations — transforming how schools run across Nigeria.
            </p>

            {/* Animated underline divider */}
            <div className={cn(
              "h-px bg-gradient-to-r from-foreground/20 via-foreground/8 to-transparent transition-all duration-1000 ease-out delay-700",
              inView ? "w-full opacity-100" : "w-0 opacity-0"
            )} />

            <p className="text-sm text-muted-foreground italic">
              &ldquo;Technology should work for schools, not against them.&rdquo;
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
