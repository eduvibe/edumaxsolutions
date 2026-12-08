"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu, ChevronDown } from "lucide-react";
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
  const [solutionsOpen, setSolutionsOpen] = React.useState(false);
  const closeTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    const handleHashChange = () => setCurrentHash(window.location.hash);
    handleScroll();
    handleHashChange();
    window.addEventListener("scroll", handleScroll);
    window.addEventListener("hashchange", handleHashChange, false);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("hashchange", handleHashChange, false);
    };
  }, []);

  const getLinkActiveClass = (linkHref: string) => {
    const isHomePage = pathname === "/";
    const linkIsForCurrentActiveHash =
      isHomePage &&
      linkHref.includes("#") &&
      currentHash &&
      currentHash !== "#" &&
      linkHref.endsWith(currentHash);
    if (linkIsForCurrentActiveHash) return "text-primary";
    if (!linkHref.includes("#")) {
      if (pathname === linkHref) {
        if (linkHref === "/" && isHomePage && currentHash && currentHash !== "#") {
          const aHashLinkIsActive = NAV_LINKS.some(
            (nav) => nav.href.startsWith("/#") && nav.href.endsWith(currentHash)
          );
          if (aHashLinkIsActive) return "text-foreground/80";
        }
        return "text-primary";
      }
      if (linkHref !== "/" && pathname.startsWith(linkHref + "/")) return "text-primary";
    }
    return "text-foreground/80";
  };

  // Solutions link is "active" if we're on any /solutions/* page or /bravo
  const solutionsActive =
    pathname.startsWith("/solutions") ||
    pathname === "/bravo" ||
    (pathname === "/" && currentHash === "#solutions");

  const handleSolutionsMouseEnter = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setSolutionsOpen(true);
  };
  const handleSolutionsMouseLeave = () => {
    closeTimer.current = setTimeout(() => setSolutionsOpen(false), 150);
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full border-b border-transparent transition-all duration-300",
        isScrolled ? "bg-background/80 backdrop-blur-md border-border" : "bg-background/0"
      )}
    >
      <div className="container mx-auto flex h-20 items-center justify-between px-4 md:px-6">
        <Logo href="/" />

        {/* Desktop nav */}
        <nav className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((link) => {
            if (link.label === "Solutions") {
              return (
                <div
                  key={link.label}
                  className="relative"
                  onMouseEnter={handleSolutionsMouseEnter}
                  onMouseLeave={handleSolutionsMouseLeave}
                >
                  <Link
                    href={link.href}
                    className={cn(
                      "flex items-center gap-1 text-sm font-medium transition-colors hover:text-primary",
                      solutionsActive ? "text-primary" : "text-foreground/80"
                    )}
                  >
                    Solutions
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-200",
                        solutionsOpen && "rotate-180"
                      )}
                    />
                  </Link>

                  {/* Dropdown */}
                  {solutionsOpen && (
                    <div className="absolute top-full left-1/2 -translate-x-1/2 pt-3">
                      <div className="w-72 rounded-xl border border-border bg-card shadow-xl overflow-hidden">
                        {SOLUTION_LINKS.map((s, i) => (
                          <Link
                            key={s.href}
                            href={s.href}
                            onClick={() => setSolutionsOpen(false)}
                            className={cn(
                              "flex flex-col gap-0.5 px-4 py-3.5 hover:bg-muted/60 transition-colors",
                              i !== 0 && "border-t border-border/50",
                              pathname === s.href && "bg-muted/40"
                            )}
                          >
                            <span className="text-sm font-semibold text-foreground">
                              {s.label}
                            </span>
                            <span className="text-xs text-muted-foreground leading-snug">
                              {s.description}
                            </span>
                          </Link>
                        ))}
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
                  "text-sm font-medium transition-colors hover:text-primary",
                  getLinkActiveClass(link.href)
                )}
              >
                {link.label}
              </Link>
            );
          })}

          <RequestDemoModal>
            <Button
              size="sm"
              className="shadow-md hover:shadow-lg transition-all bg-primary hover:bg-accent text-primary-foreground"
            >
              Request a Demo
            </Button>
          </RequestDemoModal>
        </nav>

        {/* Mobile menu */}
        <div className="flex items-center gap-2 md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="md:hidden">
                <Menu className="h-6 w-6" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <div className="flex flex-col gap-6 p-6">
                <Logo href="/" />
                <nav className="flex flex-col gap-1">
                  {NAV_LINKS.map((link) => (
                    <React.Fragment key={link.label}>
                      <Link
                        href={link.href}
                        className={cn(
                          "text-lg font-medium transition-colors hover:text-primary py-2",
                          getLinkActiveClass(link.href)
                        )}
                      >
                        {link.label}
                      </Link>
                      {/* Inline solution sub-links under "Solutions" in mobile */}
                      {link.label === "Solutions" && (
                        <div className="ml-4 flex flex-col gap-1 mb-1">
                          {SOLUTION_LINKS.map((s) => (
                            <Link
                              key={s.href}
                              href={s.href}
                              className={cn(
                                "text-sm text-muted-foreground hover:text-primary transition-colors py-1.5",
                                pathname === s.href && "text-primary"
                              )}
                            >
                              {s.label}
                            </Link>
                          ))}
                        </div>
                      )}
                    </React.Fragment>
                  ))}
                </nav>
                <RequestDemoModal className="w-full">
                  <Button
                    size="lg"
                    className="w-full mt-4 bg-primary hover:bg-accent text-primary-foreground"
                  >
                    Request a Demo
                  </Button>
                </RequestDemoModal>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
