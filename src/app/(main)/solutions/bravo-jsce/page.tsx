import { Separator } from "@/components/ui/separator";
import { RevealOnScroll } from "@/components/RevealOnScroll";
import { BravoJsceHero } from "@/components/sections/bravo-jsce/BravoJsceHero";
import { BravoJsceFeatures } from "@/components/sections/bravo-jsce/BravoJsceFeatures";
import { BravoJsceCta } from "@/components/sections/bravo-jsce/BravoJsceCta";
import type { Metadata } from "next";
import { canonicalUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Bravo JSCE — Junior School Certificate Exam Practice | EduMax Solutions",
  description: "Bravo JSCE is a focused offline CBT practice app for Nigerian JSS3 students preparing for the Junior School Certificate Examination.",
  alternates: { canonical: canonicalUrl("/solutions/bravo-jsce") },
  openGraph: { url: canonicalUrl("/solutions/bravo-jsce") },
};

export default function BravoJscePage() {
  return (
    <>
      <BravoJsceHero />
      <RevealOnScroll className="my-8 md:my-12"><Separator /></RevealOnScroll>
      <RevealOnScroll><BravoJsceFeatures /></RevealOnScroll>
      <RevealOnScroll className="my-8 md:my-12"><Separator /></RevealOnScroll>
      <RevealOnScroll><BravoJsceCta /></RevealOnScroll>
    </>
  );
}
