import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { SITE_ORIGIN } from "@/lib/site";

describe("SEO metadata routes", () => {
  it("uses the canonical origin for robots and all sitemap URLs", () => {
    const sitemapEntries = sitemap();
    const robotsEntry = robots();

    expect(robotsEntry.sitemap).toBe(`${SITE_ORIGIN}/sitemap.xml`);
    expect(sitemapEntries.map((entry) => entry.url)).toEqual([
      `${SITE_ORIGIN}/`,
      `${SITE_ORIGIN}/bravo`,
      `${SITE_ORIGIN}/solutions/bravo-central`,
      `${SITE_ORIGIN}/solutions/bravo-jsce`,
      `${SITE_ORIGIN}/solutions/prime-portal`,
      `${SITE_ORIGIN}/contact`,
      `${SITE_ORIGIN}/privacy-policy`,
    ]);
  });
});
