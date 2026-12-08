import { Check } from "lucide-react";

const tiers = [
  {
    label: "Up to 120 students",
    price: "₦100,000",
    period: "per term",
    note: "Flat rate for the whole school",
    items: [
      "All portal features included",
      "Unlimited admin and teacher accounts",
      "Student & parent portals",
      "Results, fees, timetables & messaging",
    ],
    highlight: false,
  },
  {
    label: "Above 120 students",
    price: "₦1,200",
    period: "per student, per term",
    note: "Charged on every enrolled student",
    items: [
      "150 students: ₦180,000 / term",
      "300 students: ₦360,000 / term",
      "All portal features included",
      "Multi-branch support available",
    ],
    highlight: true,
    examples: [
      { count: "150 students", total: "₦180,000 / term" },
      { count: "300 students", total: "₦360,000 / term" },
    ],
  },
];

const steps = [
  "Agree school setup, branding, sessions and access rules",
  "Import records and create accounts",
  "Enable chosen features and payment options",
  "Review with your EduMax contact and go live",
];

export function PrimePortalPricing() {
  return (
    <section id="pricing" className="py-20 md:py-28 bg-muted/30">
      <div className="container mx-auto px-4 md:px-6">

        <div className="max-w-2xl mb-14">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground mb-4">
            Investment
          </p>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground leading-tight">
            Simple pricing, easy start.
          </h2>
          <p className="mt-3 text-base text-muted-foreground">
            Annual quotation available on request — any discount is stated in writing.
          </p>
        </div>

        {/* Pricing tiers */}
        <div className="grid md:grid-cols-2 gap-8 mb-16 max-w-3xl">
          {tiers.map((tier) => (
            <div
              key={tier.label}
              className={`rounded-2xl border p-8 flex flex-col gap-5 ${
                tier.highlight
                  ? "bg-foreground text-background border-foreground"
                  : "bg-card text-foreground border-border"
              }`}
            >
              <div>
                <p className={`text-xs font-semibold uppercase tracking-widest mb-2 ${tier.highlight ? "text-background/60" : "text-muted-foreground"}`}>
                  {tier.label}
                </p>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold">{tier.price}</span>
                  <span className={`text-sm ${tier.highlight ? "text-background/60" : "text-muted-foreground"}`}>
                    {tier.period}
                  </span>
                </div>
                <p className={`text-xs mt-1 ${tier.highlight ? "text-background/50" : "text-muted-foreground"}`}>
                  {tier.note}
                </p>
              </div>

              <ul className="space-y-2.5">
                {tier.items.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm">
                    <Check className={`h-4 w-4 shrink-0 mt-0.5 ${tier.highlight ? "text-background/70" : "text-foreground"}`} />
                    <span className={tier.highlight ? "text-background/80" : "text-foreground/80"}>
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Steps to go live */}
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground mb-6">
            Four steps to go live
          </p>
          <ol className="space-y-0">
            {steps.map((step, i) => (
              <li
                key={step}
                className="flex gap-5 py-5 border-t border-border first:border-t-0"
              >
                <span className="text-[2rem] font-extrabold text-foreground/10 leading-none tabular-nums select-none shrink-0 mt-0.5">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="text-sm text-foreground/75 leading-snug self-center">{step}</p>
              </li>
            ))}
          </ol>
        </div>

      </div>
    </section>
  );
}
