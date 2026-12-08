import { Separator } from "@/components/ui/separator";
import { RevealOnScroll } from "@/components/RevealOnScroll";
import { PrimePortalHero } from "@/components/sections/prime-portal/PrimePortalHero";
import { PrimePortalFeatures } from "@/components/sections/prime-portal/PrimePortalFeatures";
import { PrimePortalScreenshots } from "@/components/sections/prime-portal/PrimePortalScreenshots";
import { PrimePortalPricing } from "@/components/sections/prime-portal/PrimePortalPricing";
import { PrimePortalCta } from "@/components/sections/prime-portal/PrimePortalCta";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Prime School Portal — School Management System | EduMax Solutions",
  description:
    "Prime School Portal by EduMax Solutions brings academic administration, communication, and parent access together in one online system. Manage students, deliver results, track fees, and connect families.",
};

export default function PrimePortalPage() {
  return (
    <>
      <PrimePortalHero />
      <RevealOnScroll className="my-8 md:my-12">
        <Separator />
      </RevealOnScroll>
      <RevealOnScroll>
        <PrimePortalFeatures />
      </RevealOnScroll>
      <RevealOnScroll className="my-8 md:my-12">
        <Separator />
      </RevealOnScroll>
      <RevealOnScroll>
        <PrimePortalScreenshots />
      </RevealOnScroll>
      <RevealOnScroll className="my-8 md:my-12">
        <Separator />
      </RevealOnScroll>
      <RevealOnScroll>
        <PrimePortalPricing />
      </RevealOnScroll>
      <RevealOnScroll className="my-8 md:my-12">
        <Separator />
      </RevealOnScroll>
      <RevealOnScroll>
        <PrimePortalCta />
      </RevealOnScroll>
    </>
  );
}
