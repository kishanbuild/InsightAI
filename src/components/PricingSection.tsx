"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { layoutSpring, snappySpring } from "@/lib/motion";
import { cn } from "@/lib/utils";

const FEATURES = [
  { label: "PDFs in your library", free: "10", pro: "50" },
  { label: "Largest single upload", free: "4 MB", pro: "16 MB" },
  { label: "Pages per PDF", free: "5", pro: "Unlimited" },
  { label: "Page-level citations", free: true, pro: true },
  { label: "Private vector namespace", free: true, pro: true },
  { label: "Streaming answers", free: true, pro: true },
  { label: "Saved conversations", free: true, pro: true },
  { label: "Priority indexing", free: false, pro: true },
];

function RollingNumber({ value }: { value: number }) {
  return (
    <span className="inline-flex tabular-nums">
      {String(value).split("").map((digit, index) => (
        <span key={index} className="relative inline-block h-[1em] w-[0.62em] overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={digit}
              initial={{ y: "105%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              exit={{ y: "-105%", opacity: 0 }}
              transition={snappySpring}
              className="absolute inset-0 text-center"
            >{digit}</motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

function Value({ children, pro = false }: { children: string | boolean; pro?: boolean }) {
  if (typeof children === "boolean") {
    return children ? <Check className={cn("size-4", pro ? "text-accent" : "text-foreground")} /> : <Minus className="size-4 text-muted-foreground/40" />;
  }
  return <span className={cn("font-mono text-xs tabular-nums", pro && "text-accent")}>{children}</span>;
}

export function PricingSection({ compact = false }: { compact?: boolean }) {
  const [annual, setAnnual] = useState(false);
  return (
    <section id="pricing" className={cn("scroll-mt-24", compact ? "pb-20 pt-10" : "py-24 md:py-32")}>
      <div className="container-page">
        <div className="grid gap-8 md:grid-cols-2 md:items-end">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">Simple limits, stated plainly</p>
            <h2 className="text-balance mt-4 text-[clamp(2.25rem,4.4vw,4rem)] font-medium leading-[1.03] tracking-[-0.045em]">Read for free.<br /><span className="font-display italic">Stay for the library.</span></h2>
          </div>
          <div className="md:justify-self-end">
            <p className="mb-5 max-w-sm text-[15px] leading-[1.7] text-muted-foreground">Both plans use the same cited retrieval pipeline. Pro is for longer documents and more of them.</p>
            <div className="inline-flex rounded-full border border-border bg-paper p-1 shadow-[var(--shadow-card)]">
              {[{ label: "Monthly", value: false }, { label: "Annual · save 33%", value: true }].map((option) => (
                <button key={option.label} type="button" onClick={() => setAnnual(option.value)} className={cn("pressable focus-ring relative rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-150", annual === option.value ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
                  {annual === option.value && <motion.span layoutId="pricing-period" transition={layoutSpring} className="absolute inset-0 rounded-full bg-muted" />}
                  <span className="relative">{option.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-2">
          <article className="hover-lift rounded-[18px] bg-paper p-6 shadow-[var(--shadow-card)] sm:p-8">
            <div className="flex items-center justify-between"><h3 className="text-xl font-medium tracking-[-0.03em]">Free</h3><span className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">No card</span></div>
            <p className="mt-2 text-sm text-muted-foreground">A careful reader for your next paper.</p>
            <div className="mt-8 flex items-end gap-2"><span className="text-5xl font-medium tracking-[-0.05em]">$0</span><span className="pb-1 text-sm text-muted-foreground">forever</span></div>
            <Button asChild variant="secondary" className="mt-7 w-full"><Link href="/dashboard">Start with a PDF <ArrowUpRight /></Link></Button>
            <div className="mt-8 space-y-4 border-t border-border pt-6">
              {FEATURES.map((feature) => <div key={feature.label} className="flex items-center justify-between gap-4 text-sm"><span className="text-muted-foreground">{feature.label}</span><Value>{feature.free}</Value></div>)}
            </div>
          </article>

          <article className="hover-lift relative rounded-[18px] border border-accent-border bg-paper p-6 shadow-[var(--shadow-raised)] sm:p-8">
            <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-accent/80 to-transparent" />
            <div className="flex items-center justify-between"><h3 className="text-xl font-medium tracking-[-0.03em]">Pro</h3><span className="font-mono text-[9px] uppercase tracking-wider text-accent">For the long reading list</span></div>
            <p className="mt-2 text-sm text-muted-foreground">Whole textbooks, filings, and contracts.</p>
            <div className="mt-8 flex items-end gap-2"><span className="flex items-end text-5xl font-medium tracking-[-0.05em]">$<RollingNumber value={annual ? 8 : 12} /></span><span className="pb-1 text-sm text-muted-foreground">/ month</span></div>
            <p className="mt-2 h-4 font-mono text-[10px] text-muted-foreground">{annual ? "$96 charged once a year" : "Cancel from the billing portal"}</p>
            <Button asChild className="mt-4 w-full"><Link href={`/dashboard/billing?interval=${annual ? "yearly" : "monthly"}`}>Choose Pro <ArrowUpRight /></Link></Button>
            <div className="mt-8 space-y-4 border-t border-border pt-6">
              {FEATURES.map((feature) => <div key={feature.label} className="flex items-center justify-between gap-4 text-sm"><span className="text-muted-foreground">{feature.label}</span><Value pro>{feature.pro}</Value></div>)}
            </div>
          </article>
        </div>
        <p className="mt-6 text-center font-mono text-[10px] text-muted-foreground">Stripe Checkout · taxes calculated at payment · no credit card for Free</p>
      </div>
    </section>
  );
}
