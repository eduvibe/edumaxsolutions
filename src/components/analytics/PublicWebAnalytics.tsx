'use client';

import { usePathname } from 'next/navigation';
import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next';

const trackedPublicPages = new Set([
  '/',
  '/bravo',
  '/contact',
  '/examvault',
  '/privacy-policy',
  '/rsm',
  '/solutions/bravo-central',
  '/solutions/bravo-jsce',
  '/solutions/prime-portal',
]);

function beforeSend(event: BeforeSendEvent): BeforeSendEvent | null {
  const url = new URL(event.url, window.location.origin);

  // Only allow known public marketing pages. This is a second guard in addition to
  // rendering the analytics script only on those pages.
  if (!trackedPublicPages.has(url.pathname)) return null;

  // Query strings and fragments can contain identifiers, tokens, or other sensitive values.
  url.search = '';
  url.hash = '';

  return { ...event, url: url.toString() };
}

export function PublicWebAnalytics() {
  const pathname = usePathname();

  if (!pathname || !trackedPublicPages.has(pathname)) return null;

  return <Analytics beforeSend={beforeSend} />;
}
