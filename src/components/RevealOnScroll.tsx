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
  smooth?: boolean;
};

export function RevealOnScroll({
  children,
  className,
  once = true,
  rootMargin = "0px 0px -6% 0px",
  threshold = 0.1,
  direction = "up",
  delayMs = 0,
  durationMs = 600,
  smooth = false,
}: RevealOnScrollProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Respect reduced-motion preference
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIsVisible(true);
      return;
    }

    if (isVisible && once) return;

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
  }, [isVisible, once, rootMargin, threshold]);

  // Smaller initial offsets for subtlety
  const initialTransform: Record<string, string> = {
    up:    "translateY(24px)",
    down:  "translateY(-24px)",
    left:  "translateX(24px)",
    right: "translateX(-24px)",
    zoom:  "scale(0.96)",
    none:  "none",
  };

  const easing = smooth ? "cubic-bezier(0.25, 0.46, 0.45, 0.94)" : "cubic-bezier(0.16, 1, 0.3, 1)";

  return (
    <div
      ref={ref}
      className={cn("will-change-transform", className)}
      style={{
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? (direction === "zoom" ? "scale(1)" : "translate(0,0)") : initialTransform[direction],
        transition: `opacity ${durationMs}ms ${easing} ${delayMs}ms, transform ${durationMs}ms ${easing} ${delayMs}ms`,
      }}
    >
      {children}
    </div>
  );
}
