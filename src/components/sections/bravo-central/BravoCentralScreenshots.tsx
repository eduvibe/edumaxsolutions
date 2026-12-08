import Image from "next/image";
import { ParallaxWrapper } from "@/components/ParallaxWrapper";

const screens = [
  {
    src: "/media/bravo central login.png",
    alt: "Bravo Central — Staff sign-in screen",
    label: "Staff Sign-In",
    description:
      "Staff sign in through any browser on the school network. No software installation needed — just open the address and log in.",
  },
  {
    src: "/media/bravo central.png",
    alt: "Bravo Central — Admin workspace dashboard",
    label: "Admin Workspace",
    description:
      "The admin workspace shows the current school term, calendar, and links to Administration for exam setup and result management.",
  },
];

export function BravoCentralScreenshots() {
  return (
    <section className="py-20 md:py-28 bg-muted/30">
      <div className="container mx-auto px-4 md:px-6">

        <div className="max-w-xl mb-16">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground mb-4">
            Inside the platform
          </p>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground leading-tight">
            Runs in any browser.<br />No install required.
          </h2>
          <p className="mt-4 text-base text-muted-foreground leading-relaxed max-w-md">
            Students and staff access Bravo Central through a standard web browser on the school
            network — nothing to download or configure on each device.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
          {screens.map((screen, index) => (
            <ParallaxWrapper
              key={screen.label}
              offset={index % 2 === 0 ? 20 : -20}
              className="flex flex-col gap-5"
              smooth
            >
              <div className="rounded-xl overflow-hidden border border-border shadow-lg bg-card">
                <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-border bg-muted/60">
                  <span className="h-2.5 w-2.5 rounded-full bg-foreground/20" />
                  <span className="h-2.5 w-2.5 rounded-full bg-foreground/12" />
                  <span className="h-2.5 w-2.5 rounded-full bg-foreground/8" />
                  <span className="ml-3 text-xs text-muted-foreground">
                    Bravo Central &middot; School CBT Network
                  </span>
                </div>
                <Image
                  src={screen.src}
                  alt={screen.alt}
                  width={700}
                  height={440}
                  className="w-full h-auto block"
                />
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-muted-foreground mb-1">
                  {screen.label}
                </p>
                <p className="text-sm text-foreground/75 leading-relaxed">
                  {screen.description}
                </p>
              </div>
            </ParallaxWrapper>
          ))}
        </div>
      </div>
    </section>
  );
}
