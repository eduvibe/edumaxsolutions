"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { inquirySchema } from "@/lib/schemas";
import { Loader2, ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

// Step definitions — max 2 fields each
const STEPS = [
  { title: "Your school", fields: ["schoolName", "contactPerson"] as const },
  { title: "How to reach you", fields: ["email", "phone"] as const },
  { title: "What you need", fields: ["service", "message"] as const },
];

export function InquiryForm({ onSuccess }: { onSuccess?: () => void }) {
  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const form = useForm<z.infer<typeof inquirySchema>>({
    resolver: zodResolver(inquirySchema),
    mode: "onTouched",
    defaultValues: { schoolName: "", contactPerson: "", email: "", phone: "", service: undefined, message: "" },
  });

  const isLast = step === STEPS.length - 1;

  async function advance() {
    const fields = STEPS[step].fields;
    const valid = await form.trigger([...fields] as (keyof z.infer<typeof inquirySchema>)[]);
    if (!valid) return;
    if (isLast) {
      await form.handleSubmit(onSubmit)();
    } else {
      setStep((s) => s + 1);
    }
  }

  async function onSubmit(data: z.infer<typeof inquirySchema>) {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        setIsSubmitted(true);
        if (onSuccess) setTimeout(onSuccess, 3000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isSubmitted) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-10 text-center">
        <div className="rounded-full bg-green-100 p-4">
          <CheckCircle2 className="h-10 w-10 text-green-600" />
        </div>
        <h3 className="text-xl font-bold text-foreground">We&apos;ll be in touch!</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          Your message has been sent. Expect to hear from us within one business day.
        </p>
      </div>
    );
  }

  return (
    <Form {...form}>
      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-8">
        {STEPS.map((s, i) => (
          <div key={s.title} className="flex items-center gap-2 flex-1 last:flex-none">
            <div className={cn(
              "flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold border-2 transition-all duration-300",
              i < step  ? "bg-foreground text-background border-foreground" :
              i === step ? "bg-foreground text-background border-foreground scale-110" :
                           "bg-transparent text-muted-foreground border-border"
            )}>
              {i < step ? "✓" : i + 1}
            </div>
            <span className={cn("text-xs font-medium hidden sm:block", i === step ? "text-foreground" : "text-muted-foreground")}>
              {s.title}
            </span>
            {i < STEPS.length - 1 && (
              <div className={cn("flex-1 h-px mx-1 transition-all duration-300", i < step ? "bg-foreground" : "bg-border")} />
            )}
          </div>
        ))}
      </div>

      {/* Step label */}
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-5">
        Step {step + 1} of {STEPS.length} &mdash; {STEPS[step].title}
      </p>

      {/* Fields */}
      <div className="space-y-5 min-h-[180px]">
        {/* Step 0 */}
        {step === 0 && (
          <>
            <FormField control={form.control} name="schoolName" render={({ field }) => (
              <FormItem>
                <FormLabel>School Name</FormLabel>
                <FormControl><Input placeholder="Your school's name" autoFocus {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="contactPerson" render={({ field }) => (
              <FormItem>
                <FormLabel>Your Name</FormLabel>
                <FormControl><Input placeholder="Your full name" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </>
        )}

        {/* Step 1 */}
        {step === 1 && (
          <>
            <FormField control={form.control} name="email" render={({ field }) => (
              <FormItem>
                <FormLabel>Email Address</FormLabel>
                <FormControl><Input placeholder="your.email@example.com" type="email" autoFocus {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="phone" render={({ field }) => (
              <FormItem>
                <FormLabel>Phone Number <span className="text-muted-foreground font-normal">(optional)</span></FormLabel>
                <FormControl><Input placeholder="Your phone number" type="tel" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <>
            <FormField control={form.control} name="service" render={({ field }) => (
              <FormItem>
                <FormLabel>Interested In</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger><SelectValue placeholder="Select a service" /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="CBT Software">CBT Software (Bravo)</SelectItem>
                    <SelectItem value="School Portal">Prime School Portal</SelectItem>
                    <SelectItem value="Website Design">School Website</SelectItem>
                    <SelectItem value="Academics Planning">Academics Planning</SelectItem>
                    <SelectItem value="General Inquiry">General Inquiry</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="message" render={({ field }) => (
              <FormItem>
                <FormLabel>Message <span className="text-muted-foreground font-normal">(optional)</span></FormLabel>
                <FormControl>
                  <Textarea placeholder="Anything specific you'd like us to know..." className="min-h-[90px] resize-none" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </>
        )}
      </div>

      {/* Navigation */}
      <div className="flex gap-3 mt-8">
        {step > 0 && (
          <Button type="button" variant="outline" onClick={() => setStep((s) => s - 1)} className="flex-1">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back
          </Button>
        )}
        <Button
          type="button"
          onClick={advance}
          disabled={isSubmitting}
          className={cn("flex-1 bg-foreground hover:bg-foreground/85 text-background font-semibold")}
        >
          {isSubmitting ? (
            <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Sending…</>
          ) : isLast ? (
            <>Send Message <CheckCircle2 className="ml-2 h-4 w-4" /></>
          ) : (
            <>Next <ArrowRight className="ml-2 h-4 w-4" /></>
          )}
        </Button>
      </div>
    </Form>
  );
}
