"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type RevealOnScrollProps = {
  children: React.ReactNode;
  className?: string;
  once?: boolean;
  rootMargin?: string;
  threshold?: number;
  direction?: "up" | "down" | "left" | "right" | "zoom" | "none";
  delayMs?: number;
  durationMs?: number;
};

export function RevealOnScroll({
  children,
  className,
  once = true,
  rootMargin = "0px 0px -8% 0px",
  threshold = 0.08,
  direction = "up",
  delayMs = 0,
  durationMs = 650,
}: RevealOnScrollProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  // mounted: false on server, true after hydration — prevents invisible SSR flash
  const [mounted, setMounted] = React.useState(false);
  const [isVisible, setIsVisible] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!mounted) return;
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setIsVisible(false);
        }
      },
      { root: null, rootMargin, threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [mounted, once, rootMargin, threshold]);

  const E = "cubic-bezier(0.16, 1, 0.3, 1)";

  const hiddenTransform: Record<string, string> = {
    up:    "translateY(32px)",
    down:  "translateY(-32px)",
    left:  "translateX(32px)",
    right: "translateX(-32px)",
    zoom:  "scale(0.95)",
    none:  "none",
  };

  const visibleTransform = direction === "zoom" ? "scale(1)" : "translateY(0) translateX(0)";

  // Before hydration: render normally, no animation
  if (!mounted) {
    return (
      <div ref={ref} className={cn(className)}>
        {children}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      className={cn("will-change-transform", className)}
      style={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? visibleTransform : hiddenTransform[direction],
        transition: `opacity ${durationMs}ms ${E} ${delayMs}ms, transform ${durationMs}ms ${E} ${delayMs}ms`,
      }}
    >
      {children}
    </div>
  );
}
