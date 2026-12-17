"use client";

export function StudentActionLink({
  href,
  className,
  children,
}: {
  href: string;
  mode: "navigate" | "download";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a href={href} className={className}>
      {children}
    </a>
  );
}
