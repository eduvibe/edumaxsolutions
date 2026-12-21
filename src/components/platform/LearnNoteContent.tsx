"use client";

import { useEffect, useState } from "react";
import { RichTextRenderer } from "@/components/platform/RichTextRenderer";
import type { RichTextContent } from "@/lib/platform/types";

export function LearnNoteContent({ html, text }: { html: string; text: string }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="whitespace-pre-wrap text-sm leading-relaxed">{text}</div>;
  return <RichTextRenderer doc={{ type: "html", html } as unknown as RichTextContent}
    className="prose prose-sm max-w-none dark:prose-invert" />;
}
