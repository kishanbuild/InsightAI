"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUp, Check, ChevronRight, FileText } from "lucide-react";
import { easeOut, layoutSpring } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface PaperPage {
  page: number;
  section: string;
  paragraphs: string[];
  callout?: string;
}

const PAGES: PaperPage[] = [
  {
    page: 4,
    section: "3.2 Attention and inference cost",
    paragraphs: [
      "An attention function maps a query and a set of key-value pairs to an output. We compute the dot products of the query with all keys, divide each by √dₖ, and apply a softmax function to obtain the weights on the values.",
      "In our latency measurements, the base model processed 1,000 tokens in 42 ms on a single A100. Restricted self-attention reduced this to 31 ms by attending only within a local neighborhood, at the cost of dependencies beyond that window.",
      "Multi-head attention allows the model to jointly attend to information from different representation subspaces at different positions. Averaging across heads inhibits this, so each head uses a reduced dimension.",
    ],
    callout: "Figure 3 — Attention latency falls from 42 ms to 31 ms with a restricted window.",
  },
  {
    page: 7,
    section: "5.4 Ablation study",
    paragraphs: [
      "To evaluate the importance of different components, we varied the base model in different ways, measuring the change in performance on English-to-German translation. Our results are summarized in Table 3.",
      "Reducing the number of attention heads from 8 to 1 decreased BLEU by 0.9. A model with 16 heads scored within 0.1 of the baseline, suggesting diminishing returns beyond eight heads.",
      "Removing positional encodings produced the largest regression: 2.3 BLEU. Reducing the key dimension also hurt quality, while increasing the feed-forward dimension improved it modestly.",
    ],
    callout: "Table 3 — 8 heads: 25.8 BLEU · 1 head: 24.9 · no position: 23.5.",
  },
  {
    page: 12,
    section: "7. Limitations and future work",
    paragraphs: [
      "Self-attention replaces sequential computation with a quadratic memory cost in sequence length. For very long inputs, attention must be restricted to a local neighborhood or sparsified.",
      "The evaluation covers translation tasks and does not establish whether the same training recipe transfers to long-form reasoning. Attention weights should not be treated as a complete explanation of model behavior.",
      "Future work includes investigating local, restricted attention mechanisms to handle large inputs such as images, audio, and video efficiently. Making generation less sequential is another research goal.",
    ],
  },
];

const QUESTIONS = [
  {
    id: "ablation",
    short: "What were the ablation results?",
    page: 7,
    answer:
      "Eight attention heads were the sweet spot: dropping to one head cost 0.9 BLEU, while sixteen heads gained less than 0.1 [p. 7]. Removing positional encodings hurt most—2.3 BLEU [p. 7].",
  },
  {
    id: "latency",
    short: "Compare latency on p. 4",
    page: 4,
    answer:
      "The base model took 42 ms per 1,000 tokens; restricted attention took 31 ms, a 26% reduction [p. 4]. The trade-off is losing dependencies outside the local window [p. 4].",
  },
  {
    id: "limits",
    short: "List the limitations",
    page: 12,
    answer:
      "Three caveats: attention memory grows quadratically with sequence length, the evaluation is limited to translation, and attention weights are not a complete explanation [p. 12].",
  },
] as const;

function CitedText({ text, onPage }: { text: string; onPage: (page: number) => void }) {
  return text.split(/(\[p\.\s*\d+\])/g).map((part, index) => {
    const match = part.match(/\[p\.\s*(\d+)\]/);
    if (!match) return <span key={index}>{part}</span>;
    const page = Number(match[1]);
    return (
      <button
        type="button"
        key={`${part}-${index}`}
        className="citation-pill mx-0.5"
        onClick={() => onPage(page)}
        onMouseEnter={() => onPage(page)}
      >
        {part}
      </button>
    );
  });
}

export function HeroShowcase() {
  const reduceMotion = useReducedMotion();
  const [questionId, setQuestionId] = useState<(typeof QUESTIONS)[number]["id"]>("ablation");
  const [streamed, setStreamed] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [activePage, setActivePage] = useState(7);
  const runRef = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<Record<number, HTMLElement | null>>({});
  const question = QUESTIONS.find((item) => item.id === questionId) ?? QUESTIONS[0];

  const goToPage = useCallback(
    (page: number) => {
      setActivePage(page);
      const container = scrollRef.current;
      const target = pageRefs.current[page];
      if (container && target) {
        const top =
          target.getBoundingClientRect().top -
          container.getBoundingClientRect().top +
          container.scrollTop -
          8;
        container.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
      }
    },
    [reduceMotion],
  );

  const ask = useCallback(
    async (next: (typeof QUESTIONS)[number]) => {
      const run = ++runRef.current;
      setQuestionId(next.id);
      setStreamed("");
      setStreaming(true);
      goToPage(next.page);
      if (reduceMotion) {
        setStreamed(next.answer);
        setStreaming(false);
        return;
      }
      const tokens = next.answer.match(/\S+\s*/g) ?? [next.answer];
      let result = "";
      for (const token of tokens) {
        await new Promise((resolve) => setTimeout(resolve, 24));
        if (runRef.current !== run) return;
        result += token;
        setStreamed(result);
      }
      setStreaming(false);
    },
    [goToPage, reduceMotion],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => void ask(QUESTIONS[0]), 650);
    return () => window.clearTimeout(timer);
    // Run the opening question once; subsequent runs are user initiated.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="overflow-hidden rounded-[18px] bg-paper shadow-[var(--shadow-raised)]">
      <div className="flex h-11 items-center border-b border-border bg-paper px-4">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="size-2 rounded-full bg-foreground/12" />
          <span className="size-2 rounded-full bg-foreground/12" />
          <span className="size-2 rounded-full bg-foreground/12" />
        </div>
        <div className="mx-auto flex items-center gap-2 rounded-md border border-border bg-muted/70 px-3 py-1 font-mono text-[10px] text-muted-foreground">
          <FileText className="size-3" /> attention-is-all-you-need.pdf
        </div>
        <span className="hidden items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider text-success sm:flex">
          <span className="size-1.5 rounded-full bg-success" /> indexed
        </span>
      </div>

      <div className="grid md:grid-cols-[1.06fr_0.94fr]">
        <div className="relative border-b border-border bg-muted/65 md:border-b-0 md:border-r">
          <div className="flex h-10 items-center justify-between border-b border-border px-4">
            <span className="font-mono text-[10px] text-muted-foreground">12 pages · text extracted</span>
            <span className="rounded border border-border bg-paper px-1.5 py-0.5 font-mono text-[10px] tabular-nums">
              p. {activePage}
            </span>
          </div>
          <div ref={scrollRef} className="h-[310px] scroll-smooth overflow-y-auto p-4 sm:h-[390px] md:h-[470px]">
            <div className="mx-auto max-w-[420px] space-y-4">
              {PAGES.map((page) => (
                <article
                  key={page.page}
                  ref={(node) => { pageRefs.current[page.page] = node; }}
                  className={cn(
                    "relative min-h-[360px] rounded-[3px] border bg-[#fffefb] p-6 text-[#292824] shadow-[0_3px_12px_rgba(0,0,0,0.07)] transition-colors dark:bg-[#e9e7e1]",
                    activePage === page.page ? "border-accent/35" : "border-black/10",
                  )}
                >
                  <div className="mb-5 flex justify-between border-b border-black/10 pb-2 font-mono text-[8px] uppercase tracking-[0.16em] text-[#77746d]">
                    <span>arXiv:1706.03762</span><span>{page.page}</span>
                  </div>
                  <h3 className="font-display text-[19px] leading-tight">{page.section}</h3>
                  <div className="mt-4 space-y-3">
                    {page.paragraphs.map((paragraph, index) => (
                      <div key={index} className="relative">
                        {activePage === page.page && index === 1 && (
                          <motion.span
                            layoutId="hero-passage-marker"
                            transition={layoutSpring}
                            className="absolute -inset-x-2 -inset-y-1 rounded-[3px] border-l-2 border-accent bg-accent/[0.09]"
                          />
                        )}
                        <p className="relative font-serif text-[10.5px] leading-[1.7]">{paragraph}</p>
                      </div>
                    ))}
                  </div>
                  {page.callout && (
                    <div className="mt-4 border-y border-black/15 py-2 text-center font-mono text-[8px] leading-relaxed text-[#5d5a53]">
                      {page.callout}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        </div>

        <div className="flex min-h-[470px] flex-col bg-paper">
          <div className="flex h-10 items-center justify-between border-b border-border px-4">
            <span className="text-xs font-medium">Ask the paper</span>
            <span className="font-mono text-[9px] text-muted-foreground">namespace · file_9a2f</span>
          </div>
          <div className="flex-1 p-4 sm:p-5">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={question.id}
                initial={{ opacity: 0, x: 8, filter: "blur(2px)" }}
                animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, x: -6, filter: "blur(2px)", transition: { duration: 0.14, ease: easeOut } }}
                transition={{ duration: 0.2, ease: easeOut }}
              >
                <div className="ml-auto max-w-[90%] border-l-2 border-foreground/70 pl-3 text-[13px] font-medium leading-5">
                  {question.short}
                </div>
              </motion.div>
            </AnimatePresence>
            <div className="mt-6 border-t border-border pt-5">
              <div className="mb-2 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                <span>Answer</span>
                {!streaming && streamed && (
                  <span className="inline-flex items-center gap-1 normal-case tracking-normal text-success">
                    <Check className="size-3" /> sources attached
                  </span>
                )}
              </div>
              <p className="min-h-[144px] text-[13px] leading-[1.75] tracking-[-0.006em] text-foreground/85">
                <CitedText text={streamed} onPage={goToPage} />
                {streaming && <span className="animate-cursor ml-1 inline-block h-3.5 w-[1.5px] translate-y-0.5 bg-accent" />}
              </p>
              <div className="mt-3 flex items-center gap-3 border-t border-border pt-3 font-mono text-[9px] text-muted-foreground">
                <span>184 ms to first token</span><span>4 passages retrieved</span>
              </div>
            </div>
          </div>
          <div className="border-t border-border p-3">
            <div className="space-y-1.5">
              {QUESTIONS.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void ask(item)}
                  className={cn(
                    "pressable focus-ring group flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition-colors",
                    questionId === item.id
                      ? "border-[var(--border-strong)] bg-muted text-foreground"
                      : "border-transparent text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                  )}
                >
                  <span className="font-mono text-[9px] text-accent">0{index + 1}</span>
                  <span className="flex-1">{item.short}</span>
                  <ChevronRight className="size-3 opacity-0 transition-[opacity,transform] group-hover:translate-x-0.5 group-hover:opacity-100" />
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-[10px] border border-border bg-muted/45 px-3 py-2">
              <span className="flex-1 text-xs text-muted-foreground">Ask about this paper…</span>
              <kbd className="font-mono text-[9px] text-muted-foreground">⌘ ↵</kbd>
              <span className="grid size-6 place-items-center rounded-md bg-foreground text-background"><ArrowUp className="size-3" /></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
