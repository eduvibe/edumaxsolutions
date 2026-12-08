import { Logo } from "@/components/Logo";
import { NAV_LINKS, SOLUTION_LINKS } from "@/constants";
import Link from "next/link";
import { Facebook, Twitter, Linkedin } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-muted/50 py-12 mt-16">
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">

          {/* Brand */}
          <div className="md:col-span-1">
            <Logo href="/" />
            <p className="mt-4 text-sm text-muted-foreground">
              Empowering Nigerian schools with innovative technology solutions.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold text-foreground uppercase tracking-widest mb-4">
              Quick Links
            </h3>
            <ul className="space-y-2">
              {NAV_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Solutions */}
          <div>
            <h3 className="text-sm font-semibold text-foreground uppercase tracking-widest mb-4">
              Solutions
            </h3>
            <ul className="space-y-2">
              {SOLUTION_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-semibold text-foreground uppercase tracking-widest mb-4">
              Connect With Us
            </h3>
            <div className="flex space-x-4 mb-4">
              <Link href="#" aria-label="Facebook" className="text-muted-foreground hover:text-primary transition-colors">
                <Facebook className="h-5 w-5" />
              </Link>
              <Link href="#" aria-label="Twitter" className="text-muted-foreground hover:text-primary transition-colors">
                <Twitter className="h-5 w-5" />
              </Link>
              <Link href="#" aria-label="LinkedIn" className="text-muted-foreground hover:text-primary transition-colors">
                <Linkedin className="h-5 w-5" />
              </Link>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              No 1 Liberty Estate, Greenroof Bus Stop,<br />
              Magboro, Ogun State, Nigeria
            </p>
            <p className="mt-3 text-sm text-muted-foreground flex flex-col gap-1">
              <a href="tel:+2348059403939" className="hover:text-primary transition-colors">
                +234 805 940 3939
              </a>
              <a href="tel:+2348067819642" className="hover:text-primary transition-colors">
                +234 806 781 9642
              </a>
              <a href="mailto:info@edumaxsolutions.com.ng" className="hover:text-primary transition-colors">
                info@edumaxsolutions.com.ng
              </a>
            </p>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-8 text-center">
          <div className="flex flex-col items-center justify-center gap-2 sm:flex-row sm:gap-4">
            <p className="text-sm text-muted-foreground">
              &copy; {new Date().getFullYear()} EduMax Solutions. All rights reserved.
            </p>
            <Link
              href="/privacy-policy"
              className="text-sm text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
            >
              Privacy notice
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
