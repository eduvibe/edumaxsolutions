"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Menu, X, ChevronDown } from "lucide-react";
import { NAV_LINKS, SOLUTION_LINKS } from "@/constants";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/Logo";
import { RequestDemoModal } from "@/components/RequestDemoModal";
import React from "react";

export function Header() {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = React.useState(false);
  const [currentHash, setCurrentHash] = React.useState("");
  const [megaOpen, setMegaOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const closeTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    const handleHash = () => setCurrentHash(window.location.hash);
    handleScroll(); handleHash();
    window.addEventListener("scroll", handleScroll);
    window.addEventListener("hashchange", handleHash);
    return () => { window.removeEventListener("scroll", handleScroll); window.removeEventListener("hashchange", handleHash); };
  }, []);

  // Close mobile menu on route change
  React.useEffect(() => { setMobileOpen(false); }, [pathname]);

  // Lock body scroll when mobile menu open
  React.useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  const isActive = (href: string) => {
    if (href.includes("#")) {
      return pathname === "/" && currentHash && currentHash !== "#" && href.endsWith(currentHash);
    }
    if (href === "/") return pathname === "/" && (!currentHash || currentHash === "#");
    return pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
  };

  const solutionsActive = pathname.startsWith("/solutions") || pathname === "/bravo" || (pathname === "/" && currentHash === "#solutions");

  return (
    <>
      <header className={cn(
        "sticky top-0 z-50 w-full transition-all duration-300",
        isScrolled ? "bg-background/90 backdrop-blur-md border-b border-border shadow-sm" : "bg-background/0 border-b border-transparent"
      )}>
        <div className="container mx-auto flex h-20 items-center justify-between px-4 md:px-6">
          <Logo href="/" />

          {/* ── Desktop nav ── */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              if (link.label === "Solutions") {
                return (
                  <div
                    key="solutions"
                    className="relative"
                    onMouseEnter={() => { if (closeTimer.current) clearTimeout(closeTimer.current); setMegaOpen(true); }}
                    onMouseLeave={() => { closeTimer.current = setTimeout(() => setMegaOpen(false), 180); }}
                  >
                    <Link
                      href={link.href}
                      className={cn(
                        "flex items-center gap-1 px-3 py-2 rounded-md text-sm font-medium transition-colors hover:text-foreground hover:bg-muted/60",
                        solutionsActive ? "text-foreground font-semibold" : "text-foreground/70"
                      )}
                    >
                      Solutions
                      <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-200", megaOpen && "rotate-180")} />
                    </Link>

                    {/* Active underline */}
                    {solutionsActive && <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-foreground rounded-full" />}

                    {/* Mega-menu panel */}
                    {megaOpen && (
                      <div className="absolute top-full left-1/2 -translate-x-1/2 pt-4 w-max min-w-[520px]">
                        <div className="rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
                          {/* Top band */}
                          <div className="px-6 py-4 border-b border-border bg-muted/40">
                            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Our Solutions</p>
                          </div>
                          {/* Grid of solutions */}
                          <div className="grid grid-cols-2 gap-px bg-border">
                            {SOLUTION_LINKS.map((s) => (
                              <Link
                                key={s.href}
                                href={s.href}
                                onClick={() => setMegaOpen(false)}
                                className={cn(
                                  "flex flex-col gap-1 px-5 py-5 bg-card hover:bg-muted/50 transition-colors group",
                                  pathname === s.href && "bg-muted/40"
                                )}
                              >
                                <span className="text-sm font-bold text-foreground group-hover:text-foreground leading-snug">{s.label}</span>
                                <span className="text-xs text-muted-foreground leading-relaxed">{s.description}</span>
                              </Link>
                            ))}
                          </div>
                          {/* Footer row */}
                          <div className="px-6 py-3 border-t border-border bg-muted/20 flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">Tailored software for Nigerian schools</span>
                            <Link href="/#solutions" onClick={() => setMegaOpen(false)} className="text-xs font-semibold text-foreground underline underline-offset-2 hover:opacity-70 transition-opacity">
                              View all →
                            </Link>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={cn(
                    "relative px-3 py-2 rounded-md text-sm font-medium transition-colors hover:text-foreground hover:bg-muted/60",
                    isActive(link.href) ? "text-foreground font-semibold" : "text-foreground/70"
                  )}
                >
                  {link.label}
                  {isActive(link.href) && <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-foreground rounded-full" />}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:block">
            <RequestDemoModal>
              <Button size="sm" className="bg-foreground hover:bg-foreground/85 text-background font-semibold shadow-md hover:shadow-lg transition-all">
                Request a Demo
              </Button>
            </RequestDemoModal>
          </div>

          {/* ── Mobile hamburger ── */}
          <button
            className="md:hidden flex items-center justify-center w-10 h-10 rounded-lg border border-border text-foreground hover:bg-muted/60 transition-colors"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileOpen((o) => !o)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* ── Mobile full-screen overlay ── */}
      <div className={cn(
        "fixed inset-0 z-40 bg-background flex flex-col transition-all duration-300 md:hidden",
        mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      )}>
        {/* Mobile header bar */}
        <div className="flex items-center justify-between px-4 h-20 border-b border-border shrink-0">
          <Logo href="/" />
          <button
            className="flex items-center justify-center w-10 h-10 rounded-lg border border-border text-foreground hover:bg-muted/60 transition-colors"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav links */}
        <nav className="flex-1 overflow-y-auto px-4 py-6 flex flex-col gap-1">
          {NAV_LINKS.map((link, i) => (
            <Link
              key={link.label}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center px-4 py-4 rounded-xl text-lg font-semibold transition-colors",
                "border border-transparent",
                isActive(link.href)
                  ? "text-foreground bg-muted/60 border-border"
                  : "text-foreground/70 hover:text-foreground hover:bg-muted/40",
                // Animate stagger in
                mobileOpen ? "translate-x-0 opacity-100" : "translate-x-4 opacity-0",
              )}
              style={{ transitionDelay: mobileOpen ? `${i * 50}ms` : "0ms", transition: "all 0.3s ease" }}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* CTA */}
        <div className="px-4 pb-8 pt-4 border-t border-border shrink-0">
          <RequestDemoModal>
            <Button size="lg" className="w-full bg-foreground hover:bg-foreground/85 text-background font-bold text-base py-6">
              Request a Demo
            </Button>
          </RequestDemoModal>
        </div>
      </div>
    </>
  );
}
