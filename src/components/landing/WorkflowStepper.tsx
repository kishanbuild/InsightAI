"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check, FileText, ShieldCheck } from "lucide-react";
import { easeOut, layoutSpring } from "@/lib/motion";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    id: "guard",
    number: "01",
    label: "Upload & guard",
    title: "Check the caller before touching the file.",
    copy: "Clerk identity, Stripe plan, file quota, size, and host trust are resolved up front. A failed check produces a useful error—not a half-indexed document.",
    telemetry: ["POST /api/uploadthing", "plan: free · limit: 4 MB", "quota: 3 / 10 PDFs", "host: utfs.io · trusted"],
  },
  {
    id: "parse",
    number: "02",
    label: "Parse & chunk",
    title: "Keep the page number attached to every word.",
    copy: "pdf-parse reads pages in order. Long pages become 1,200-character windows with a 200-character overlap, so a sentence is not orphaned at an arbitrary boundary.",
    telemetry: ["pages: 12", "chunks: 31", "window: 1,200 chars", "overlap: 200 chars"],
  },
  {
    id: "embed",
    number: "03",
    label: "Namespace embed",
    title: "Give the document its own vector space.",
    copy: "text-embedding-ada-002 produces 1,536-dimensional vectors. They are upserted into a namespace named after the file, alongside page and text metadata.",
    telemetry: ["model: text-embedding-ada-002", "dimensions: 1,536", "namespace: file_9a2f", "upserted: 31 / 31"],
  },
  {
    id: "stream",
    number: "04",
    label: "Cited stream",
    title: "Answer with the evidence still attached.",
    copy: "The top four matches and latest six turns ground gpt-4o-mini. Tokens stream immediately; the completed response and its citations are saved to PostgreSQL.",
    telemetry: ["matches: 4 · pages 4, 7, 12", "history: 6 turns", "first token: 184 ms", "persist: Message.create"],
  },
] as const;

function GuardVisual() {
  return (
    <div className="mx-auto w-full max-w-sm rounded-xl bg-paper p-4 shadow-[var(--shadow-card)]">
      <div className="flex items-center gap-3 border-b border-border pb-3">
        <FileText className="size-5 text-accent" />
        <div><p className="text-xs font-medium">Q4-Filing.pdf</p><p className="font-mono text-[9px] text-muted-foreground">2.8 MB · application/pdf</p></div>
        <span className="ml-auto font-mono text-[9px] text-success">accepted</span>
      </div>
      <div className="mt-3 space-y-2">
        {["Session belongs to this user", "Plan allows 4 MB uploads", "8 document slots remain", "Host is public and allowlisted"].map((item, index) => (
          <motion.div key={item} initial={{ opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.06 }} className="flex items-center gap-2 text-[10px] text-muted-foreground">
            <Check className="size-3 text-success" />{item}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function ParseVisual() {
  return (
    <div className="mx-auto grid w-full max-w-md grid-cols-[0.75fr_1.25fr] gap-4">
      <div className="rounded-[3px] border border-black/10 bg-[#fffefb] p-4 shadow-sm dark:bg-[#e9e7e1]">
        <div className="font-display text-lg text-[#292824]">3. Attention</div>
        <div className="mt-3 space-y-2">{[0, 1, 2, 3, 4, 5, 6].map((line) => <div key={line} className={cn("h-1 rounded-full bg-black/10", line === 6 && "w-2/3")} />)}</div>
        <div className="mt-5 text-right font-mono text-[7px] text-[#77746d]">PAGE 4 · 3,842 CHARS</div>
      </div>
      <div className="space-y-2">
        {[1200, 1200, 1200, 242].map((size, index) => (
          <motion.div key={index} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.07 }} className="rounded-lg border border-border bg-paper p-2.5">
            <div className="flex justify-between font-mono text-[8px]"><span>chunk_04_0{index}</span><span className="text-accent">p. 4</span></div>
            <div className="mt-2 h-1 rounded-full bg-muted"><motion.div initial={{ scaleX: 0 }} animate={{ scaleX: size / 1200 }} className="h-full origin-left rounded-full bg-foreground/25" /></div>
            <div className="mt-1.5 text-right font-mono text-[7px] tabular-nums text-muted-foreground">{size.toLocaleString()} chars</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function EmbedVisual() {
  return (
    <div className="mx-auto w-full max-w-md">
      <div className="rounded-xl border border-accent-border bg-accent-soft p-4">
        <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Target namespace</div>
        <div className="mt-1 font-mono text-sm text-accent">ns:file_9a2f</div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {["chunk_04_00", "chunk_04_01", "chunk_04_02"].map((chunk, index) => (
          <motion.div key={chunk} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }} className="rounded-lg border border-border bg-paper p-3">
            <div className="font-mono text-[8px] text-muted-foreground">{chunk}</div>
            <div className="my-3 flex h-8 items-end gap-[3px]">
              {[0.45, 0.8, 0.6, 0.95, 0.35, 0.7, 0.55, 0.85].map((height, bar) => <motion.span key={bar} initial={{ scaleY: 0 }} animate={{ scaleY: height }} transition={{ delay: index * 0.08 + bar * 0.025 }} className="h-full flex-1 origin-bottom rounded-sm bg-foreground/30" />)}
            </div>
            <div className="font-mono text-[7px] text-success">1,536 dims · p. 4</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function StreamVisual() {
  return (
    <div className="mx-auto w-full max-w-md rounded-xl bg-paper p-5 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between border-b border-border pb-3 font-mono text-[9px] text-muted-foreground"><span>RESPONSE</span><span className="text-success">streaming · 184 ms</span></div>
      <p className="mt-4 text-[13px] leading-[1.8]">
        Restricted self-attention lowered latency from 42 ms to 31 ms
        <span className="citation-pill mx-1">[p. 4]</span>, but limits dependencies to the local window
        <span className="citation-pill mx-1">[p. 12]</span>.
        <span className="animate-cursor ml-1 inline-block h-3 w-px translate-y-0.5 bg-accent" />
      </p>
      <div className="mt-5 flex items-center gap-2 border-t border-border pt-3 font-mono text-[8px] text-muted-foreground"><Check className="size-3 text-success" /> response queued for persistence</div>
    </div>
  );
}

const VISUALS = [GuardVisual, ParseVisual, EmbedVisual, StreamVisual];

export function WorkflowStepper() {
  const [active, setActive] = useState(0);
  const step = STEPS[active];
  const Visual = VISUALS[active];
  const move = (direction: number) => setActive((value) => (value + direction + STEPS.length) % STEPS.length);

  return (
    <section id="architecture" className="scroll-mt-24 border-y border-border bg-muted/35 py-24 md:py-32">
      <div className="container-page">
        <div className="grid gap-8 md:grid-cols-[0.8fr_1.2fr] md:items-end">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">Under the hood</p>
            <h2 className="text-balance mt-4 text-[clamp(2.25rem,4.4vw,4rem)] font-medium leading-[1.03] tracking-[-0.045em]">Four steps.<br /><span className="font-display italic">No missing middle.</span></h2>
          </div>
          <p className="max-w-md text-[15px] leading-[1.7] text-muted-foreground md:justify-self-end">Use the steps or your arrow keys to follow one PDF from an HTTPS upload to a cited, streamed answer.</p>
        </div>

        <div
          tabIndex={0}
          role="group"
          aria-label="RAG pipeline walkthrough. Use left and right arrow keys to change steps."
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") { event.preventDefault(); move(1); }
            if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); }
          }}
          className="focus-ring mt-12 rounded-[18px]"
        >
          <div className="grid grid-cols-2 border-y border-border md:grid-cols-4">
            {STEPS.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActive(index)}
                className={cn("pressable focus-ring relative flex items-center gap-3 border-b border-r border-border px-3 py-4 text-left transition-colors duration-150 last:border-r-0 md:border-b-0 md:px-5", active === index ? "text-foreground" : "text-muted-foreground hover:bg-paper/50 hover:text-foreground")}
              >
                {active === index && <motion.span layoutId="workflow-active-step" transition={layoutSpring} className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-accent" />}
                <span className={cn("font-mono text-[9px]", active === index && "text-accent")}>{item.number}</span>
                <span className="text-xs font-medium">{item.label}</span>
              </button>
            ))}
          </div>

          <div className="overflow-hidden rounded-b-[18px] border-x border-b border-border bg-paper shadow-[var(--shadow-card)]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step.id}
                initial={{ opacity: 0, x: 10, filter: "blur(2px)" }}
                animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, x: -6, filter: "blur(2px)", transition: { duration: 0.14, ease: easeOut } }}
                transition={{ duration: 0.22, ease: easeOut }}
                className="grid min-h-[440px] lg:grid-cols-[0.85fr_1.15fr]"
              >
                <div className="flex flex-col border-b border-border p-6 sm:p-8 lg:border-b-0 lg:border-r">
                  <span className="font-display text-[64px] leading-none text-foreground/10">{step.number}</span>
                  <h3 className="text-balance mt-5 text-2xl font-medium leading-[1.15] tracking-[-0.035em]">{step.title}</h3>
                  <p className="mt-4 text-sm leading-[1.75] text-muted-foreground">{step.copy}</p>
                  <div className="mt-auto space-y-2 border-t border-border pt-5 font-mono text-[9px] text-muted-foreground">
                    {step.telemetry.map((line) => <div key={line} className="flex items-center gap-2"><span className="size-1 rounded-full bg-accent" />{line}</div>)}
                  </div>
                </div>
                <div className="relative grid place-items-center overflow-hidden bg-muted/30 p-6 sm:p-8">
                  <div className="absolute inset-x-0 top-0 flex h-9 items-center justify-between border-b border-border px-4 font-mono text-[8px] uppercase tracking-wider text-muted-foreground"><span>stage / {step.id}</span><span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-3 text-success" /> verified</span></div>
                  <div className="mt-5 w-full"><Visual /></div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <button type="button" onClick={() => move(1)} className="pressable focus-ring mt-4 ml-auto flex items-center gap-2 rounded-md text-xs text-muted-foreground hover:text-foreground">Next stage <ArrowRight className="size-3.5" /></button>
      </div>
    </section>
  );
}
