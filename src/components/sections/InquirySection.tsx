import { Button } from "@/components/ui/button";
import { RequestDemoModal } from "@/components/RequestDemoModal";
import { MessageCircle } from "lucide-react";

export function InquirySection() {
  return (
    <section id="contact" className="py-20 md:py-28 bg-foreground">
      <div className="container mx-auto px-4 md:px-6 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-background/50 mb-5">
          Let&apos;s talk
        </p>
        <h2 className="text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight text-background leading-tight max-w-2xl mx-auto">
          Ready to transform your school?
        </h2>
        <p className="mt-5 text-base text-background/60 max-w-lg mx-auto leading-relaxed">
          Tell us about your school and we&apos;ll find the right solution together. Takes less than two minutes.
        </p>
        <div className="mt-10">
          <RequestDemoModal>
            <Button
              size="lg"
              className="bg-background text-foreground hover:bg-background/90 font-bold px-10 py-6 text-base shadow-xl hover:scale-[1.03] transition-all duration-200"
            >
              <MessageCircle className="mr-2 h-5 w-5" />
              Get in Touch
            </Button>
          </RequestDemoModal>
        </div>
        <p className="mt-6 text-sm text-background/35">
          Or email us directly at{" "}
          <a href="mailto:info@edumaxsolutions.com.ng" className="text-background/60 underline underline-offset-2 hover:text-background transition-colors">
            info@edumaxsolutions.com.ng
          </a>
        </p>
      </div>
    </section>
  );
}
