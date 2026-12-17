"use client";

import { Button } from "@/components/ui/button";

export function StudentActionButton({
  href,
  variant,
  className,
  children,
}: {
  href: string;
  mode: "navigate" | "download";
  variant?: React.ComponentProps<typeof Button>["variant"];
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Button asChild variant={variant} className={className}>
      <a href={href}>{children}</a>
    </Button>
  );
}
