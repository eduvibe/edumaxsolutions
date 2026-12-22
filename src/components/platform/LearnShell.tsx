"use client";

import { Logo } from "@/components/Logo";
import { AdminIdleLogout } from "@/components/platform/AdminIdleLogout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ArrowLeft, Moon, Search, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

type LearnTheme = "light" | "dark";

const THEME_STORAGE_KEY = "learn_theme";

function getInitialTheme(): LearnTheme {
  if (typeof window === "undefined") return "light";
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function LearnShell({ children, adminLoginPath }: { children: React.ReactNode; adminLoginPath: string | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryFromUrl = searchParams.get("q") ?? "";

  const [theme, setTheme] = useState<LearnTheme>("light");
  const [query, setQuery] = useState("");

  useEffect(() => {
    setTheme(getInitialTheme());
  }, []);

  useEffect(() => {
    setQuery(queryFromUrl);
  }, [queryFromUrl]);

  function toggleTheme() {
    const next: LearnTheme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  }

  function submitSearch() {
    const q = query.trim();
    if (!q) {
      router.push("/learn/subjects?section=primary");
      return;
    }
    router.push(`/learn?q=${encodeURIComponent(q)}`);
  }

  return (
    <div className={cn(theme === "dark" ? "dark" : "")}>
      <AdminIdleLogout adminLoginPath={adminLoginPath} />
      <div className="min-h-screen bg-[#f6f2ed] text-[#0f172a] dark:bg-[#0b0f14] dark:text-zinc-100">
        <header className="sticky top-0 z-40 bg-[#f6f2ed]/85 backdrop-blur dark:bg-[#0b0f14]/85">
          <div className="border-b border-black/10 dark:border-white/10">
            <div className="mx-auto max-w-6xl px-4">
              <div className="flex h-16 items-center gap-4">
                <Link href="/learn" aria-label="EduMax Learn home" className="flex shrink-0 items-center gap-3">
                  <Logo />
                </Link>

                <nav aria-label="Learn navigation" className="flex min-w-0 items-center gap-2 text-xs font-medium text-black/80 dark:text-white/80 md:gap-5 md:text-sm">
                  <Link href="/learn/subjects?section=primary" className="hover:underline underline-offset-4">Browse resources</Link>
                  <Link href="/learn/scheme-of-work" className="hidden hover:underline underline-offset-4 lg:inline">Scheme of work</Link>
                  <Link href="/learn/teacher/login" className="hidden hover:underline underline-offset-4 sm:inline">For teachers</Link>
                  <Link href="/learn/subjects?section=primary" className="hidden hover:underline underline-offset-4 sm:inline">For students</Link>
                </nav>

                <div className="ml-auto flex shrink-0 items-center gap-2 md:gap-3">
                  <div className="hidden md:block">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-black/40 dark:text-white/40" />
                      <Input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") submitSearch();
                        }}
                        placeholder="Search"
                        className="h-10 w-[180px] rounded-full lg:w-[280px] border-black/10 bg-white/65 pl-11 pr-4 shadow-sm placeholder:text-black/40 focus-visible:ring-0 dark:border-white/10 dark:bg-white/5 dark:placeholder:text-white/35"
                      />
                    </div>
                  </div>

                  <Button asChild variant="secondary" className="rounded-full border-2 border-black bg-transparent px-2 text-xs text-black sm:hidden hover:bg-black/5 dark:border-white dark:text-white dark:hover:bg-white/10">
                    <Link href="/learn/teacher/login">
                      Teacher sign-in
                    </Link>
                  </Button>

                  <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
                    {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </header>

        {pathname !== "/learn" ? (
          <div className="mx-auto max-w-6xl px-4 pt-4">
            <button
              type="button"
              onClick={() => {
                const previous = document.referrer;
                if (previous.startsWith(window.location.origin) && new URL(previous).pathname.startsWith("/learn")) {
                  router.back();
                } else {
                  router.push("/learn");
                }
              }}
              className="inline-flex min-h-10 items-center gap-2 rounded-md px-2 text-sm font-semibold text-black/70 hover:bg-black/5 hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>
          </div>
        ) : null}

        <main>{children}</main>

        <footer className="border-t border-black/10 bg-white dark:border-white/10 dark:bg-[#0b0f14]">
          <div className="mx-auto max-w-6xl px-4 py-14">
            <div className="grid grid-cols-1 gap-10 md:grid-cols-[1fr_1fr_1fr_auto]">
              <div className="space-y-3">
                <div className="text-sm font-semibold">Students</div>
                <div className="space-y-2 text-sm text-black/70 dark:text-white/70">
                  <Link className="block hover:underline" href="/learn">
                    Learn online
                  </Link>
                  <Link className="block hover:underline" href="/learn/scheme-of-work">
                    Scheme of work
                  </Link>
                  <Link className="block hover:underline" href="/learn/templates">
                    Templates
                  </Link>
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-sm font-semibold">Teachers</div>
                <div className="space-y-2 text-sm text-black/70 dark:text-white/70">
                  <Link className="block hover:underline" href="/learn/teacher/login">
                    Teacher resources
                  </Link>
                  <Link className="block hover:underline" href="/learn/contribute">
                    Contribute content
                  </Link>
                  <Link className="block hover:underline" href="/learn/teacher/login">
                    Teacher sign-in
                  </Link>
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-sm font-semibold">Legal</div>
                <div className="space-y-2 text-sm text-black/70 dark:text-white/70">
                  <Link className="block hover:underline" href="/terms">
                    Terms & conditions
                  </Link>
                  <Link className="block hover:underline" href="/privacy-policy">
                    Privacy policy
                  </Link>
                  <Link className="block hover:underline" href="/cookies">
                    Cookie policy
                  </Link>
                </div>
              </div>

              <div className="flex items-start md:justify-end">
                <div className="flex items-center gap-3">
                  <Logo href="/learn" />
                  <div className="text-sm font-semibold">EduMax Resources</div>
                </div>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
