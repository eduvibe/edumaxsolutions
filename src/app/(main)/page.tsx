import { HeroSection } from "@/components/sections/HeroSection";
import { SolutionsSection } from "@/components/sections/SolutionsSection";
import { FounderProfileSection } from "@/components/sections/FounderProfileSection";
import { InquirySection } from "@/components/sections/InquirySection";
import { FaqSection } from "@/components/sections/FaqSection";
import { Separator } from "@/components/ui/separator";
import { RevealOnScroll } from "@/components/RevealOnScroll";
import type { Metadata } from "next";
import { canonicalUrl } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: canonicalUrl("/") },
  openGraph: { url: canonicalUrl("/") },
};

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <RevealOnScroll>
        <SolutionsSection />
      </RevealOnScroll>
      <RevealOnScroll className="my-8 md:my-12">
        <Separator />
      </RevealOnScroll>
      <RevealOnScroll>
        <InquirySection />
      </RevealOnScroll>
      <RevealOnScroll className="my-8 md:my-12">
        <Separator />
      </RevealOnScroll>
      <RevealOnScroll>
        <FaqSection />
      </RevealOnScroll>
      <RevealOnScroll className="my-8 md:my-12">
        <Separator />
      </RevealOnScroll>
      <RevealOnScroll>
        <FounderProfileSection />
      </RevealOnScroll>
    </>
  );
}
