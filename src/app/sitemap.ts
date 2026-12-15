import type { MetadataRoute } from "next";
import { SITE_ORIGIN } from "@/lib/site";

const publicPages = [
  { path: "/", changeFrequency: "monthly", priority: 1 },
  { path: "/bravo", changeFrequency: "monthly", priority: 0.9 },
  { path: "/solutions/bravo-central", changeFrequency: "monthly", priority: 0.8 },
  { path: "/solutions/bravo-jsce", changeFrequency: "monthly", priority: 0.8 },
  { path: "/solutions/prime-portal", changeFrequency: "monthly", priority: 0.8 },
  { path: "/contact", changeFrequency: "yearly", priority: 0.6 },
  { path: "/privacy-policy", changeFrequency: "yearly", priority: 0.3 },
] as const satisfies ReadonlyArray<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}>;

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPages.map(({ path, changeFrequency, priority }) => ({
    url: new URL(path, SITE_ORIGIN).toString(),
    changeFrequency,
    priority,
  }));
}
