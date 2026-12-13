export const SITE_ORIGIN = "https://www.edumaxsolutions.com.ng";

export function canonicalUrl(path: string): string {
  return new URL(path, SITE_ORIGIN).toString();
}
