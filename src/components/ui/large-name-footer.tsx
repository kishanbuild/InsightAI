"use client";

import Link from "next/link";
import { Icons } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function Footer() {
  return (
    <footer className="py-12 px-4 md:px-6 border-t border-border bg-background">
      <div className="container mx-auto max-w-6xl">
        <div className="flex flex-col md:flex-row justify-between gap-8">
          <div className="mb-4 md:mb-0">
            <Link href="/" className="flex items-center gap-2">
              <Logo />
              <span
                className="font-bold tracking-wide text-xl leading-tight"
                style={{
                  background: "linear-gradient(to right, #7182ff, #54e7a3, #3cff52)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                Insight AI
              </span>
            </Link>

            <p className="text-muted-foreground mt-4 text-sm">
              Built by{" "}
              <Link
                href="https://x.com/thekishandev"
                target="_blank"
                rel="noreferrer"
                className="text-foreground underline-offset-4 hover:underline"
              >
                @thekishandev
              </Link>
            </p>
            <div className="mt-3">
              <Link
                href="https://github.com/thekishandev/InsightAI"
                target="_blank"
                rel="noreferrer"
              >
                <Button variant="secondary" size="sm" className="gap-2">
                  View Repository
                  <Icons.gitHub className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>
            <p className="text-xs text-muted-foreground mt-5">
              © {new Date().getFullYear()} Insight AI. Open-source MIT License.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-10 text-sm">
            <div>
              <h3 className="font-semibold mb-3 text-foreground">Product</h3>
              <ul className="space-y-2">
                <li>
                  <Link
                    href="/dashboard"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Dashboard
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#features"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Features
                  </Link>
                </li>
                <li>
                  <Link
                    href="/pricing"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Pricing
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-3 text-foreground">Socials</h3>
              <ul className="space-y-2">
                <li>
                  <Link
                    href="https://github.com/thekishandev/InsightAI"
                    target="_blank"
                    rel="noreferrer"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    GitHub
                  </Link>
                </li>
                <li>
                  <Link
                    href="https://www.linkedin.com/in/thekishandev/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    LinkedIn
                  </Link>
                </li>
                <li>
                  <Link
                    href="https://x.com/thekishandev"
                    target="_blank"
                    rel="noreferrer"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    X (Twitter)
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="w-full flex mt-12 items-center justify-center overflow-hidden">
          <span
            className="text-center font-bold tracking-wide text-4xl sm:text-6xl lg:text-[9rem] leading-tight select-none"
            style={{
              background: "linear-gradient(to right, #7182ff, #54e7a3, #3cff52)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Insight AI
          </span>
        </div>
      </div>
    </footer>
  );
}

function Logo({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="url(#brain-gradient-footer)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-5 w-5", className)}
    >
      <defs>
        <linearGradient
          id="brain-gradient-footer"
          x1="0"
          y1="0"
          x2="24"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#7182ff" />
          <stop offset="50%" stopColor="#54e7a3" />
          <stop offset="100%" stopColor="#3cff52" />
        </linearGradient>
      </defs>
      <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" />
      <path d="M9 13a4.5 4.5 0 0 0 3-4" />
      <path d="M6.003 5.125A3 3 0 0 0 6.401 6.5" />
      <path d="M3.477 10.896a4 4 0 0 1 .585-.396" />
      <path d="M6 18a4 4 0 0 1-1.967-.516" />
      <path d="M12 13h4" />
      <path d="M12 18h6a2 2 0 0 1 2 2v1" />
      <path d="M12 8h8" />
      <path d="M16 8V5a2 2 0 0 1 2-2" />
      <circle cx="16" cy="13" r=".5" />
      <circle cx="18" cy="3" r=".5" />
      <circle cx="20" cy="21" r=".5" />
      <circle cx="20" cy="8" r=".5" />
    </svg>
  );
}

export { Footer };
