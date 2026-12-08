import { Separator } from "@/components/ui/separator";
import { RevealOnScroll } from "@/components/RevealOnScroll";
import { BravoCentralHero } from "@/components/sections/bravo-central/BravoCentralHero";
import { BravoCentralHow } from "@/components/sections/bravo-central/BravoCentralHow";
import { BravoCentralScreenshots } from "@/components/sections/bravo-central/BravoCentralScreenshots";
import { BravoCentralFeatures } from "@/components/sections/bravo-central/BravoCentralFeatures";
import { BravoCentralCta } from "@/components/sections/bravo-central/BravoCentralCta";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bravo Central — Offline CBT Server for School Internal Exams | EduMax Solutions",
  description:
    "Bravo Central is an offline CBT server that turns any school network into a full computer-based exam hall. Deliver internal examinations to every student simultaneously — no internet needed.",
};

export default function BravoCentralPage() {
  return (
    <>
      <BravoCentralHero />
      <RevealOnScroll className="my-8 md:my-12">
        <Separator />
      </RevealOnScroll>
      <RevealOnScroll>
        <BravoCentralHow />
      </RevealOnScroll>
      <RevealOnScroll className="my-8 md:my-12">
        <Separator />
      </RevealOnScroll>
      <RevealOnScroll>
        <BravoCentralScreenshots />
      </RevealOnScroll>
      <RevealOnScroll className="my-8 md:my-12">
        <Separator />
      </RevealOnScroll>
      <RevealOnScroll>
        <BravoCentralFeatures />
      </RevealOnScroll>
      <RevealOnScroll className="my-8 md:my-12">
        <Separator />
      </RevealOnScroll>
      <RevealOnScroll>
        <BravoCentralCta />
      </RevealOnScroll>
    </>
  );
}
