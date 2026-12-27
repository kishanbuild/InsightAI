"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  FileText,
  Lock,
  Pause,
  Play,
  RotateCw,
  ShieldAlert,
  ShieldCheck,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { assertTrustedPdfUrl } from "@/lib/security";
import { chunkText } from "@/lib/pdf-chunks";
import { easeOut, fluid, layoutSpring, snappy, snappySpring } from "@/lib/motion";
import { cn } from "@/lib/utils";

function CardFrame({
  index,
  title,
  copy,
  className,
  children,
}: {
  index: string;
  title: string;
  copy: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <article
      className={cn(
        "card-surface hover-lift group relative flex h-full min-h-[385px] flex-col overflow-hidden rounded-2xl",
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-[10px] tabular-nums text-accent">{index}</span>
          <h3 className="text-[14.5px] font-medium tracking-[-0.015em]">{title}</h3>
        </div>
        <span className="size-1.5 rounded-full bg-foreground/15 transition-colors duration-150 group-hover:bg-accent" />
      </div>
      <div className="flex-1 p-5">{children}</div>
      <p className="border-t border-border px-5 py-4 text-[13px] leading-relaxed text-muted-foreground">
        {copy}
      </p>
    </article>
  );
}

const CITATIONS = [
  {
    page: 12,
    document: "Master-Lease.pdf",
    section: "§ 8.2 Early termination",
    quote:
      "Either party may terminate this agreement with sixty days’ written notice after the initial twelve-month term.",
  },
  {
    page: 19,
    document: "Master-Lease.pdf",
    section: "Schedule B · Repairs",
    quote:
      "The landlord remains responsible for structural repairs and all building systems not damaged by tenant negligence.",
  },
  {
    page: 24,
    document: "Master-Lease.pdf",
    section: "Addendum · Deposit",
    quote:
      "The security deposit shall be returned within twenty-one days, less an itemized statement of allowable deductions.",
  },
] as const;

function CitationDemo() {
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const shown = hovered ?? active;
  const citation = CITATIONS[shown];

  return (
    <div className="grid h-full gap-4 sm:grid-cols-[0.88fr_1.12fr]">
      <div className="flex flex-col">
        <div className="flex flex-wrap items-center gap-1.5">
          {CITATIONS.map((item, index) => (
            <button
              key={item.page}
              type="button"
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(index)}
              onBlur={() => setHovered(null)}
              onClick={() => setActive(index)}
              className={cn(
                "pressable rounded-md border px-2 py-1 font-mono text-[11px] tabular-nums transition-colors",
                shown === index
                  ? "border-accent-border bg-accent-soft text-accent"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              [p. {item.page}]
            </button>
          ))}
        </div>
        <div className="well mt-4 flex flex-1 flex-col rounded-xl p-4">
          <AnimatePresence mode="wait" initial={false}>
            <motion.blockquote
              key={citation.page}
              initial={{ opacity: 0, y: 6, filter: "blur(2px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -4, filter: "blur(2px)", transition: { duration: 0.12, ease: easeOut } }}
              transition={{ duration: 0.2, ease: easeOut }}
              className="flex h-full flex-col"
            >
              <div className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
                {citation.section}
              </div>
              <p className="mt-3 font-display text-[19px] italic leading-[1.3] text-foreground/95">
                “{citation.quote}”
              </p>
              <div className="mt-auto flex items-center justify-between pt-3 font-mono text-[9px] text-muted-foreground">
                <span>{citation.document}</span>
                <span className="text-accent">exact match</span>
              </div>
            </motion.blockquote>
          </AnimatePresence>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {CITATIONS.map((item, index) => {
          const focused = shown === index;
          return (
            <button
              key={item.page}
              type="button"
              onClick={() => setActive(index)}
              className={cn(
                "paper-surface relative flex flex-col overflow-hidden rounded-lg border p-2.5 text-left transition-colors",
                focused ? "border-accent/55" : "border-border hover:border-[var(--border-strong)]",
              )}
            >
              <span className="font-mono text-[8px] text-muted-foreground">p. {item.page}</span>
              <span className="mt-2 space-y-1.5">
                {[0, 1, 2, 3, 4, 5].map((line) => (
                  <span key={line} className="block">
                    <span
                      className={cn(
                        "block h-[3px] rounded-full transition-colors",
                        focused && line >= 2 && line <= 4 ? "bg-accent/55" : "bg-foreground/12",
                        line === 5 ? "w-2/3" : line === 4 ? "w-11/12" : "w-full",
                      )}
                    />
                  </span>
                ))}
              </span>
              {focused && (
                <motion.span
                  layoutId="citation-thumbnail-focus"
                  className="pointer-events-none absolute inset-0 rounded-lg ring-1 ring-accent/45"
                  transition={snappy}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const FILES = [
  { name: "Q4-Filing.pdf", id: "file_81c2", pages: 84, chunks: 186 },
  { name: "Attention.pdf", id: "file_9a2f", pages: 12, chunks: 48 },
  { name: "Lease.pdf", id: "file_3e70", pages: 31, chunks: 94 },
];

function NamespaceDemo() {
  const [active, setActive] = useState(1);
  const file = FILES[active];

  return (
    <div className="flex h-full flex-col">
      <div className="flex gap-1.5 rounded-lg border border-border bg-muted p-1">
        {FILES.map((item, index) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActive(index)}
            className={cn(
              "pressable relative min-w-0 flex-1 rounded-md px-2 py-1.5 font-mono text-[9.5px] transition-colors",
              active === index ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active === index && (
              <motion.span
                layoutId="namespace-file-tab"
                className="absolute inset-0 rounded-md bg-card shadow-[var(--shadow-card)]"
                transition={snappy}
              />
            )}
            <span className="relative block truncate">{item.name}</span>
          </button>
        ))}
      </div>

      <div className="well relative mt-4 flex flex-1 items-center justify-between overflow-hidden rounded-xl px-4 py-5">
        <div className="relative z-10 flex w-24 flex-col items-center gap-2">
          <div className="grid size-10 place-items-center rounded-xl border border-border bg-card">
            <FileText className="size-4 text-accent" />
          </div>
          <span className="max-w-full truncate font-mono text-[9px] text-muted-foreground">
            {file.name}
          </span>
        </div>

        <div className="relative mx-2 h-16 flex-1">
          <div className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-[var(--border-strong)]" />
          {[0, 1, 2, 3].map((packet) => (
            <motion.span
              key={`${file.id}-${packet}`}
              initial={{ left: "0%", opacity: 0 }}
              animate={{ left: ["0%", "96%"], opacity: [0, 1, 1, 0] }}
              transition={{
                duration: 1.8,
                repeat: Infinity,
                delay: packet * 0.42,
                ease: "linear",
              }}
              className="absolute top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-accent"
            />
          ))}
        </div>

        <div className="relative z-10 flex w-28 flex-col items-center gap-2">
          <div className="grid size-10 place-items-center rounded-xl border border-accent-border bg-accent-soft">
            <Database className="size-4 text-accent" />
          </div>
          <span className="font-mono text-[9px] text-accent">ns:{file.id}</span>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[9.5px]">
        <div className="rounded-md border border-border bg-card px-2 py-1.5">
          <span className="block text-muted-foreground">pages</span>
          <span className="tabular-nums">{file.pages}</span>
        </div>
        <div className="rounded-md border border-border bg-card px-2 py-1.5">
          <span className="block text-muted-foreground">vectors</span>
          <span className="tabular-nums">{file.chunks}</span>
        </div>
        <div className="rounded-md border border-border bg-card px-2 py-1.5">
          <span className="block text-muted-foreground">cross-leak</span>
          <span className="text-success">0</span>
        </div>
      </div>
      <p className="mt-2.5 flex items-center gap-1.5 font-mono text-[9.5px] text-muted-foreground">
        <Lock className="size-3" /> queries are scoped to one namespace at a time
      </p>
    </div>
  );
}

function SecurityDemo() {
  const [url, setUrl] = useState("https://utfs.io/f/Q4-Filing.pdf");
  const [result, setResult] = useState<{ ok: boolean; message: string }>({
    ok: true,
    message: "utfs.io · public HTTPS host",
  });

  const validate = (value = url) => {
    try {
      const trusted = assertTrustedPdfUrl(value);
      setResult({ ok: true, message: `${trusted.hostname} · public HTTPS host` });
    } catch (error) {
      setResult({ ok: false, message: error instanceof Error ? error.message : "URL rejected" });
    }
  };

  return (
    <div className="flex h-full flex-col">
      <label
        htmlFor="ssrf-demo"
        className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground"
      >
        Remote document URL
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="ssrf-demo"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") validate();
          }}
          spellCheck={false}
          className="focus-ring min-w-0 flex-1 rounded-lg border border-border bg-muted/60 px-3 py-2 font-mono text-[10px] text-foreground"
        />
        <button
          type="button"
          onClick={() => validate()}
          className="pressable focus-ring rounded-lg bg-foreground px-3 text-[11px] font-medium text-background"
        >
          Check
        </button>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {[
          { label: "Trusted", value: "https://utfs.io/f/Q4-Filing.pdf" },
          { label: "Loopback", value: "https://127.0.0.1/admin.pdf" },
          { label: "Metadata", value: "http://169.254.169.254/latest/meta-data" },
        ].map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => {
              setUrl(preset.value);
              validate(preset.value);
            }}
            className="pressable rounded-full border border-border px-2.5 py-1 font-mono text-[9.5px] text-muted-foreground hover:text-foreground"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="well mt-3 flex-1 rounded-xl p-3.5">
        <div className="space-y-1.5 font-mono text-[9.5px] text-muted-foreground">
          <div className="flex items-center justify-between">
            <span>scheme</span>
            <span className={result.ok ? "text-success" : "text-destructive"}>
              {url.startsWith("https://") ? "https" : "rejected"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>private ranges</span>
            <span className={result.ok ? "text-success" : "text-destructive"}>
              {result.ok ? "none" : "blocked"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>redirects</span>
            <span>re-validated</span>
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${result.ok}-${result.message}`}
            initial={{ opacity: 0, y: 5, filter: "blur(2px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -3, filter: "blur(2px)", transition: { duration: 0.12, ease: easeOut } }}
            transition={{ duration: 0.18, ease: easeOut }}
            className={cn(
              "mt-4 flex items-center gap-2 rounded-lg border px-3 py-2 font-mono text-[10px]",
              result.ok
                ? "border-success/25 bg-success/10 text-success"
                : "border-destructive/25 bg-destructive/10 text-destructive",
            )}
          >
            {result.ok ? <ShieldCheck className="size-3.5 shrink-0" /> : <ShieldAlert className="size-3.5 shrink-0" />}
            <span className="truncate">{result.message}</span>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function ChunkDemo() {
  const [characters, setCharacters] = useState(3600);
  const chunks = useMemo(() => chunkText("x".repeat(characters)), [characters]);
  const visible = chunks.slice(0, 6);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-end justify-between">
        <div>
          <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
            Source page length
          </div>
          <div className="mt-1 text-2xl font-medium tabular-nums tracking-[-0.04em]">
            {characters.toLocaleString()} <span className="text-sm font-normal text-muted-foreground">chars</span>
          </div>
        </div>
        <div className="text-right font-mono text-[10px] text-muted-foreground">
          <span className="text-accent">{chunks.length}</span> windows
          <br />
          200 chars shared
        </div>
      </div>

      <input
        aria-label="Page character count"
        type="range"
        min={800}
        max={6000}
        step={200}
        value={characters}
        onChange={(event) => setCharacters(Number(event.target.value))}
        className="mt-4 w-full accent-[var(--accent)]"
      />

      <div className="well mt-4 flex-1 rounded-xl p-4">
        <div className="mb-3 flex justify-between font-mono text-[8.5px] text-muted-foreground">
          <span>PAGE START</span>
          <span>PAGE END</span>
        </div>
        <div className="space-y-2">
          {visible.map((chunk, index) => {
            const start = index * 1000;
            const end = Math.min(start + chunk.length, characters);
            return (
              <motion.div layout key={`${index}-${chunk.length}`} transition={layoutSpring} className="flex items-center gap-3">
                <span className="w-[46px] font-mono text-[8.5px] text-muted-foreground">
                  chk_0{index}
                </span>
                <div className="relative h-5 flex-1 overflow-hidden rounded-[4px] bg-card">
                  <motion.div
                    layout
                    className="absolute inset-y-0 rounded-[4px] border border-accent-border bg-accent-soft"
                    style={{
                      left: `${(start / characters) * 100}%`,
                      width: `${Math.max(4, (chunk.length / characters) * 100)}%`,
                    }}
                  />
                  {index > 0 && (
                    <span
                      className="absolute inset-y-0 w-[2px] bg-accent/55"
                      style={{ left: `${(start / characters) * 100}%` }}
                    />
                  )}
                </div>
                <span className="w-[64px] text-right font-mono text-[8.5px] tabular-nums text-muted-foreground">
                  {start}–{end}
                </span>
              </motion.div>
            );
          })}
        </div>
        {chunks.length > 6 && (
          <p className="mt-3 font-mono text-[9px] text-muted-foreground">
            + {chunks.length - 6} more windows
          </p>
        )}
      </div>
    </div>
  );
}

const STREAM_ANSWER =
  "Retrieval is scoped to the active file namespace. Four passages arrive with their page numbers intact, then the answer streams one token at a time [p. 7].";

function StreamDemo() {
  const reduceMotion = useReducedMotion();
  const [running, setRunning] = useState(true);
  const [count, setCount] = useState(0);
  const tokens = useMemo(() => STREAM_ANSWER.match(/\S+\s*/g) ?? [], []);

  useEffect(() => {
    if (!running || reduceMotion) return;
    if (count >= tokens.length) {
      const timer = window.setTimeout(() => setCount(0), 2200);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => setCount((value) => value + 1), 48);
    return () => window.clearTimeout(timer);
  }, [count, running, reduceMotion, tokens.length]);

  const displayed = reduceMotion ? STREAM_ANSWER : tokens.slice(0, count).join("");

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground">
          <span className="relative flex size-1.5">
            {running && !reduceMotion && (
              <span className="animate-soft-pulse absolute inline-flex size-full rounded-full bg-success" />
            )}
            <span className="relative inline-flex size-1.5 rounded-full bg-success" />
          </span>
          gpt-4o-mini · 6 turns in context
        </div>
        <button
          type="button"
          onClick={() => setRunning((value) => !value)}
          className="pressable focus-ring inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 font-mono text-[9.5px] text-muted-foreground hover:text-foreground"
        >
          {running ? <Pause className="size-3" /> : <Play className="size-3" />}
          {running ? "pause" : "resume"}
        </button>
      </div>
      <div className="well mt-3 min-h-[112px] flex-1 rounded-xl p-4 font-mono text-[11px] leading-[1.75]">
        {displayed}
        <span className="animate-cursor ml-0.5 inline-block h-3 w-[2px] translate-y-0.5 bg-accent" />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[9.5px]">
        <div className="rounded-md border border-border bg-card px-2 py-1.5">
          <span className="block text-muted-foreground">TTFT</span>
          <span className="tabular-nums">184ms</span>
        </div>
        <div className="rounded-md border border-border bg-card px-2 py-1.5">
          <span className="block text-muted-foreground">tokens</span>
          <span className="tabular-nums">{reduceMotion ? tokens.length : count}</span>
        </div>
        <div className="rounded-md border border-border bg-card px-2 py-1.5">
          <span className="block text-muted-foreground">persisted</span>
          <span className="text-success">yes</span>
        </div>
      </div>
    </div>
  );
}

function PdfControlsDemo() {
  const [page, setPage] = useState(3);
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous page"
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            className="pressable grid size-7 place-items-center rounded-md border border-border bg-card text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="size-3.5" />
          </button>
          <span className="rounded-md border border-border bg-card px-2 py-1 font-mono text-[10px] tabular-nums">
            {String(page).padStart(2, "0")} / 06
          </span>
          <button
            type="button"
            aria-label="Next page"
            onClick={() => setPage((value) => Math.min(6, value + 1))}
            className="pressable grid size-7 place-items-center rounded-md border border-border bg-card text-muted-foreground hover:text-foreground"
          >
            <ChevronRight className="size-3.5" />
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setZoom((value) => Math.max(75, value - 25))}
            className="pressable grid size-7 place-items-center rounded-md border border-border bg-card text-muted-foreground hover:text-foreground"
          >
            <ZoomOut className="size-3.5" />
          </button>
          <span className="w-11 text-center font-mono text-[10px] tabular-nums">{zoom}%</span>
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setZoom((value) => Math.min(150, value + 25))}
            className="pressable grid size-7 place-items-center rounded-md border border-border bg-card text-muted-foreground hover:text-foreground"
          >
            <ZoomIn className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Rotate 90 degrees"
            onClick={() => setRotation((value) => (value + 90) % 360)}
            className="pressable grid size-7 place-items-center rounded-md border border-border bg-card text-muted-foreground hover:text-foreground"
          >
            <RotateCw className="size-3.5" />
          </button>
        </div>
      </div>

      <div className="well relative mt-3 grid flex-1 place-items-center overflow-hidden rounded-xl">
        <motion.div
          animate={{ scale: zoom / 100, rotate: rotation }}
          transition={snappySpring}
          className="paper-surface w-[112px] rounded-[3px] p-3"
        >
          <div className="font-display text-[10px] text-foreground/85">3. Model Architecture</div>
          <div className="mt-2 space-y-1.5">
            {[0, 1, 2, 3, 4, 5].map((line) => (
              <div
                key={line}
                className={cn("h-1 rounded-full bg-foreground/12", line === 5 ? "w-2/3" : "w-full")}
              />
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-border pt-1.5 font-mono text-[7px] text-muted-foreground">
            <span>FIG {page}</span>
            <span className="inline-flex items-center gap-0.5 text-accent">
              <Check className="size-2" /> p. {page}
            </span>
          </div>
        </motion.div>
        <span className="absolute bottom-2 right-2.5 font-mono text-[9px] text-muted-foreground">
          {rotation}° · {zoom}%
        </span>
      </div>

      <div className="mt-3 flex gap-1">
        {[1, 2, 3, 4, 5, 6].map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setPage(item)}
            className="pressable h-1 flex-1 rounded-full bg-foreground/10"
            aria-label={`Jump to page ${item}`}
          >
            {page === item && (
              <motion.span
                layoutId="pdf-page-progress"
                className="block h-full rounded-full bg-accent"
                transition={fluid}
              />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

export function CapabilitiesBento() {
  return (
    <section id="capabilities" className="scroll-mt-24 border-t border-border py-24 md:py-32">
      <div className="container-page">
        <div className="mb-12 grid gap-6 md:grid-cols-2 md:items-end">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
              Capabilities · playable
            </p>
            <h2 className="text-balance mt-4 max-w-xl text-[clamp(2.25rem,4.4vw,4rem)] font-medium leading-[1.03] tracking-[-0.045em]">
              Not a black box.
              <br />
              <span className="font-display italic">A reading instrument.</span>
            </h2>
          </div>
          <p className="max-w-md text-[15px] leading-[1.7] text-muted-foreground md:justify-self-end">
            Every card below is wired to the same primitives the product uses.
            Hover, drag, switch, and replay them.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <CardFrame
              index="01"
              title="Page-grounded citations"
              copy="Hover a page reference to see the exact extracted passage, not a similarity score or a vague document name."
            >
              <CitationDemo />
            </CardFrame>
          </div>
          <div className="lg:col-span-5">
            <CardFrame
              index="02"
              title="Isolated vector namespaces"
              copy="Switch files and watch vectors route only into that file’s index. Retrieval cannot wander into another PDF."
            >
              <NamespaceDemo />
            </CardFrame>
          </div>
          <div className="lg:col-span-5">
            <CardFrame
              index="03"
              title="SSRF-hardened ingestion"
              copy="Try the actual ingestion validator: HTTPS and trusted hosts pass; loopback and private ranges never reach the network."
            >
              <SecurityDemo />
            </CardFrame>
          </div>
          <div className="lg:col-span-7">
            <CardFrame
              index="04"
              title="Overlapping semantic chunks"
              copy="Drag the page length. The real splitter creates overlapping 1,200-character windows with 200 characters shared."
            >
              <ChunkDemo />
            </CardFrame>
          </div>
          <div className="lg:col-span-6">
            <CardFrame
              index="05"
              title="Streaming with thread memory"
              copy="Pause the stream, inspect the last six turns, and resume without losing the conversation."
              className="min-h-[340px]"
            >
              <StreamDemo />
            </CardFrame>
          </div>
          <div className="lg:col-span-6">
            <CardFrame
              index="06"
              title="Precision PDF controls"
              copy="Rotate, zoom, and jump pages in the reader itself. Citations never take you away from the document."
              className="min-h-[340px]"
            >
              <PdfControlsDemo />
            </CardFrame>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2 font-mono text-[9px] text-muted-foreground">
          All six panels are interactive <ArrowRight className="size-3" />
        </div>
      </div>
    </section>
  );
}
