"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, ArrowUpRight, ChevronRight, FileSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HeroShowcase } from "@/components/landing/HeroShowcase";
import { easeOut } from "@/lib/motion";

export function Hero() {
  return (
    <section className="relative overflow-hidden pb-24 pt-32 md:pb-32 md:pt-40">
      <div className="grid-surface mask-fade-b pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px] opacity-45" />
      <div className="container-page">
        <motion.div
          initial="hidden"
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.075 } } }}
          className="mx-auto max-w-4xl text-center"
        >
          <motion.div variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }}>
            <a
              href="#capabilities"
              className="pressable focus-ring inline-flex items-center gap-2 rounded-full border border-border bg-paper/85 px-3.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] backdrop-blur-sm transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-foreground"
            >
              <span className="size-1.5 rounded-full bg-accent" />
              Citation-grounded PDF intelligence
              <ChevronRight className="size-3" />
            </a>
          </motion.div>

          <motion.h1
            variants={{
              hidden: { opacity: 0, y: 14 },
              show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: easeOut } },
            }}
            className="text-balance mt-7 text-[clamp(3.1rem,7.4vw,6.4rem)] font-medium leading-[0.96] tracking-[-0.06em]"
          >
            Ask the document.
            <br />
            <span className="inline-flex flex-wrap items-center justify-center gap-[0.16em]">
              Keep the
              <span
                aria-hidden="true"
                className="inline-flex size-[0.82em] translate-y-[0.04em] items-center justify-center rounded-[0.22em] border border-accent-border bg-accent-soft text-accent shadow-[0_2px_10px_-4px_rgba(229,77,46,0.35)]"
              >
                <FileSearch className="size-[0.52em]" />
              </span>
              <span className="font-display font-normal italic tracking-[-0.03em]">
                evidence.
              </span>
            </span>
          </motion.h1>

          <motion.p
            variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.5 } } }}
            className="text-pretty mx-auto mt-7 max-w-[610px] text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8"
          >
            InsightAI turns dense PDFs into cited, searchable conversations—so
            you can move from question to proof without losing the page.
          </motion.p>

          <motion.div
            variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.5 } } }}
            className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/dashboard">
                Open your workspace
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary" className="w-full sm:w-auto">
              <Link href="#architecture">
                See how it works
                <ArrowUpRight className="size-4" />
              </Link>
            </Button>
          </motion.div>

          <motion.p
            variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.45 } } }}
            className="mt-5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground"
          >
            No card required <span className="mx-1.5 text-border-strong">·</span> Five-page sample included{" "}
            <span className="mx-1.5 text-border-strong">·</span> Private by default
          </motion.p>
        </motion.div>

        <motion.div
          id="playground"
          initial={{ opacity: 0, y: 20, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.28, duration: 0.65, ease: easeOut }}
          className="mt-14 scroll-mt-28 md:mt-20"
        >
          <div className="mb-3 flex items-end justify-between px-1">
            <p className="text-xs font-medium">One question. Three receipts.</p>
            <p className="hidden font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground sm:block">
              Click a prompt · hover a citation
            </p>
          </div>
          <HeroShowcase />
        </motion.div>
      </div>
    </section>
  );
}
