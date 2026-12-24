"use client";

import { Logo } from "@/components/Logo";
import { AdminIdleLogout } from "@/components/platform/AdminIdleLogout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Moon, Search, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

type LearnTheme = "light" | "dark";

const THEME_STORAGE_KEY = "learn_theme";
const learnerLinks = [
  { label: "Primary", href: "/learn/subjects?section=primary", section: "primary" },
  { label: "Junior secondary", href: "/learn/subjects?section=jss", section: "jss" },
  { label: "Senior secondary", href: "/learn/subjects?section=sss", section: "sss" },
  { label: "Resources", href: "/learn/templates", section: null },
];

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
  const activeSection = searchParams.get("section") ?? "primary";
  const isTeacherArea = pathname.startsWith("/learn/teacher") || pathname.startsWith("/learn/admin");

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

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = query.trim();
    router.push(q ? `/learn?q=${encodeURIComponent(q)}` : "/learn/subjects?section=primary");
  }

  return (
    <div className={cn(theme === "dark" ? "dark" : "")}>
      <AdminIdleLogout adminLoginPath={adminLoginPath} />
      <div className="min-h-screen bg-[#f7f8fc] text-[#111827] dark:bg-[#0b0f14] dark:text-zinc-100">
        <header className="sticky top-0 z-40 shadow-sm">
          <div className="bg-[#202124] text-white">
            <nav aria-label="Choose a learning portal" className="mx-auto flex h-9 max-w-7xl items-center gap-1 px-4 text-xs font-semibold sm:px-6">
              {isTeacherArea ? (
                <>
                  <Link href="/learn/teacher/login" aria-current="page" className="inline-flex h-9 items-center border-b-2 border-white px-3 text-white" prefetch={false}>Teachers</Link>
                  <Link href="/learn/subjects?section=primary" prefetch={false} className="inline-flex h-9 items-center px-3 text-white/75 transition hover:bg-white/10 hover:text-white">Go to pupils</Link>
                </>
              ) : (
                <>
                  <Link href="/learn/teacher/login" className="inline-flex h-9 items-center px-3 text-white/75 transition hover:bg-white/10 hover:text-white" prefetch={false}>Go to teachers</Link>
                  <Link href="/learn/subjects?section=primary" prefetch={false} aria-current="page" className="inline-flex h-9 items-center border-b-2 border-white px-3 text-white">Pupils</Link>
                </>
              )}
            </nav>
          </div>

          <div className="border-b border-black/10 bg-white/95 backdrop-blur dark:border-white/10 dark:bg-[#111827]/95">
            <div className="mx-auto flex h-[4.25rem] max-w-7xl items-center gap-4 px-4 sm:px-6">
              <Link href="/learn" prefetch={false} aria-label="EduMax Learn home" className="shrink-0">
                <Logo />
              </Link>

              <nav aria-label="Browse learning resources" className="hidden min-w-0 items-center gap-1 lg:flex">
                {learnerLinks.map((link) => {
                  const active = link.section
                    ? pathname.startsWith("/learn/subjects") && activeSection === link.section
                    : pathname.startsWith(link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      prefetch={false}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "rounded-md px-3 py-2 text-sm font-semibold transition-colors hover:bg-[#eef2ff] hover:text-black dark:hover:bg-white/10 dark:hover:text-white",
                        active ? "bg-[#eef2ff] text-[#172554] dark:bg-white/10 dark:text-white" : "text-black/70 dark:text-white/70",
                      )}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </nav>

              <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
                <form onSubmit={submitSearch} role="search" className="relative hidden md:block">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-black/40 dark:text-white/40" />
                  <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    aria-label="Search EduMax Learn"
                    placeholder="Search subjects and topics"
                    className="h-10 w-[220px] rounded-full border-black/10 bg-[#f7f8fc] pl-10 pr-4 text-sm shadow-none placeholder:text-black/40 focus-visible:ring-2 focus-visible:ring-[#4f46e5] lg:w-[290px] dark:border-white/10 dark:bg-white/5 dark:placeholder:text-white/35"
                  />
                </form>
                <Button asChild variant="outline" size="sm" className="hidden rounded-md border-black/20 font-semibold sm:inline-flex dark:border-white/20">
                  <Link href={isTeacherArea ? (adminLoginPath ?? "/learn/teacher/login") : "/learn/account"} prefetch={false}>{isTeacherArea ? "Teacher sign-in" : "Sign in"}</Link>
                </Button>
                <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme" className="shrink-0">
                  {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                </Button>
              </div>
            </div>

            <nav aria-label="Browse by school level" className="flex gap-1 overflow-x-auto border-t border-black/5 px-4 py-2 lg:hidden dark:border-white/10">
              {learnerLinks.slice(0, 3).map((link) => {
                const active = pathname.startsWith("/learn/subjects") && activeSection === link.section;
                return (
                  <Link key={link.href} href={link.href} prefetch={false} aria-current={active ? "page" : undefined} className={cn("shrink-0 rounded-full px-3 py-2 text-xs font-semibold", active ? "bg-[#e0e7ff] text-[#172554] dark:bg-white/15 dark:text-white" : "text-black/65 dark:text-white/65")}>
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </header>

        <main>{children}</main>

        <footer className="mt-16 border-t border-black/10 bg-white dark:border-white/10 dark:bg-[#0b0f14]">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
            <div className="grid grid-cols-2 gap-8 md:grid-cols-[1fr_1fr_1fr_auto]">
              <div className="space-y-3">
                <div className="text-sm font-bold">Pupils</div>
                <div className="space-y-2 text-sm text-black/70 dark:text-white/70">
                  <Link className="block hover:underline" href="/learn/subjects?section=primary" prefetch={false}>Browse subjects</Link>
                  <Link className="block hover:underline" href="/learn/templates" prefetch={false}>Resources</Link>
                </div>
              </div>
              <div className="space-y-3">
                <div className="text-sm font-bold">Teachers</div>
                <div className="space-y-2 text-sm text-black/70 dark:text-white/70">
                  <Link className="block hover:underline" href="/learn/teacher/login" prefetch={false}>Teacher resources</Link>
                  <Link className="block hover:underline" href="/learn/contribute" prefetch={false}>Contribute content</Link>
                  <Link className="block hover:underline" href="/learn/teacher/login" prefetch={false}>Teacher sign-in</Link>
                </div>
              </div>
              <div className="space-y-3">
                <div className="text-sm font-bold">Legal</div>
                <div className="space-y-2 text-sm text-black/70 dark:text-white/70">
                  <Link className="block hover:underline" href="/terms" prefetch={false}>Terms &amp; conditions</Link>
                  <Link className="block hover:underline" href="/privacy-policy" prefetch={false}>Privacy policy</Link>
                  <Link className="block hover:underline" href="/cookies" prefetch={false}>Cookie policy</Link>
                </div>
              </div>
              <div className="col-span-2 flex items-start md:col-span-1 md:justify-end">
                <div className="flex items-center gap-3"><Logo href="/learn" /><div className="text-sm font-semibold">EduMax Learning</div></div>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
