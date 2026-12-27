"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import TextareaAutosize from "react-textarea-autosize";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown, ArrowUp, Check, Copy, Loader2, RefreshCw, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";
import type { UploadStatus } from "@/db/schema";

interface LocalMessage {
  id: string;
  text: string;
  isUserMessage: boolean;
  createdAt: Date | string;
  streaming?: boolean;
}

const SUGGESTIONS = [
  "Summarize the main argument",
  "What methodology did the authors use?",
  "List the limitations with page references",
];

function CitedText({ text, onCitation }: { text: string; onCitation: (page: number) => void }) {
  const parts = text.split(/(\[p\.\s*\d+\])/g);
  return parts.map((part, index) => {
    const match = part.match(/\[p\.\s*(\d+)\]/);
    if (!match) return <span key={index}>{part}</span>;
    const page = Number(match[1]);
    return <button key={`${part}-${index}`} type="button" className="citation-pill mx-0.5" onClick={() => onCitation(page)} title={`Open page ${page}`}>{part}</button>;
  });
}

function MessageText({ text, onCitation }: { text: string; onCitation: (page: number) => void }) {
  return text.split(/\n{2,}/).map((paragraph, index) => <p key={index}><CitedText text={paragraph} onCitation={onCitation} /></p>);
}

function ProcessingState({ status, onRetry, retrying }: { status: UploadStatus; onRetry: () => void; retrying: boolean }) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (status !== "PROCESSING") return;
    const timer = window.setInterval(() => setActive((value) => (value + 1) % 3), 1600);
    return () => window.clearInterval(timer);
  }, [status]);
  if (status === "FAILED") {
    return (
      <div className="grid h-full place-items-center p-8 text-center">
        <div className="max-w-xs"><p className="font-display text-3xl italic">The index didn’t finish.</p><p className="mt-3 text-sm leading-relaxed text-muted-foreground">The PDF is still here. Retry the shared ingestion pipeline—no second upload needed.</p><button type="button" onClick={onRetry} disabled={retrying} className="pressable focus-ring mt-5 inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2 text-xs font-medium text-background">{retrying ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}Retry indexing</button></div>
      </div>
    );
  }
  return (
    <div className="grid h-full place-items-center p-8">
      <div className="w-full max-w-xs">
        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-accent">Preparing your reader</p>
        <h2 className="mt-3 font-display text-3xl italic">Reading between the pages.</h2>
        <div className="mt-7 space-y-4">{["Extracting page text", "Building overlapping chunks", "Embedding into a private namespace"].map((label, index) => <div key={label} className="flex items-center gap-3"><span className={cn("grid size-5 place-items-center rounded-full border font-mono text-[8px]", index < active ? "border-success text-success" : index === active ? "border-accent text-accent" : "border-border text-muted-foreground")}>{index < active ? <Check className="size-3" /> : index === active ? <Loader2 className="size-3 animate-spin" /> : index + 1}</span><span className={cn("text-xs", index <= active ? "text-foreground" : "text-muted-foreground")}>{label}</span></div>)}</div>
        <p className="mt-7 font-mono text-[9px] leading-relaxed text-muted-foreground">This panel will open automatically when the file is ready.</p>
      </div>
    </div>
  );
}

export function ChatWrapper({
  fileId,
  fileName,
  status,
  onCitation,
  onRetry,
  retrying,
}: {
  fileId: string;
  fileName: string;
  status: UploadStatus;
  onCitation: (page: number) => void;
  onRetry: () => void;
  retrying: boolean;
}) {
  const [input, setInput] = useState("");
  const [localMessages, setLocalMessages] = useState<LocalMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [pinned, setPinned] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);
  const [rateLimit, setRateLimit] = useState(0);
  const [remaining, setRemaining] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const messageIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const utils = trpc.useUtils();

  const messagesQuery = trpc.files.getFileMessages.useInfiniteQuery(
    { fileId, limit: 12 },
    { getNextPageParam: (lastPage) => lastPage.nextCursor, enabled: status === "SUCCESS" },
  );

  useEffect(() => {
    if (rateLimit <= 0) return;
    const timer = window.setInterval(() => setRateLimit((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [rateLimit]);
  useEffect(() => () => abortRef.current?.abort(), []);

  const messages = useMemo(() => {
    const history = (messagesQuery.data?.pages ?? []).slice().reverse().flatMap((page) => page.messages);
    const all: LocalMessage[] = [...history, ...localMessages];
    const seen = new Set<string>();
    return all.filter((message) => {
      const minute = new Date(message.createdAt).toISOString().slice(0, 16);
      const key = `${message.isUserMessage}:${minute}:${message.text}`;
      if (message.text && seen.has(key)) return false;
      if (message.text) seen.add(key);
      return true;
    }).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [localMessages, messagesQuery.data]);

  useEffect(() => {
    const node = scrollRef.current;
    if (node && pinned) node.scrollTo({ top: node.scrollHeight, behavior: streaming ? "auto" : "smooth" });
  }, [messages, pinned, streaming]);

  const sendMessage = async (value = input) => {
    const text = value.trim();
    if (!text || streaming || rateLimit > 0 || status !== "SUCCESS") return;
    messageIdRef.current += 1;
    const messageId = messageIdRef.current;
    const userId = `local-user-${messageId}`;
    const assistantId = `local-assistant-${messageId}`;
    const now = new Date();
    setInput("");
    setPinned(true);
    setStreaming(true);
    setLocalMessages((current) => [...current, { id: userId, text, isUserMessage: true, createdAt: now }, { id: assistantId, text: "", isUserMessage: false, createdAt: new Date(now.getTime() + 1), streaming: true }]);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId, message: text }),
        signal: controller.signal,
      });
      const remainingHeader = response.headers.get("X-RateLimit-Remaining");
      if (remainingHeader !== null) setRemaining(Number(remainingHeader));
      if (!response.ok) {
        let detail = `Request failed (${response.status})`;
        try { const body = await response.json() as { error?: string }; detail = body.error ?? detail; } catch { /* non-json response */ }
        if (response.status === 429) setRateLimit(Number(response.headers.get("Retry-After") ?? 20));
        throw new Error(detail);
      }
      if (!response.body) throw new Error("The response stream was empty");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      while (true) {
        const { done, value: chunk } = await reader.read();
        if (done) break;
        answer += decoder.decode(chunk, { stream: true });
        const snapshot = answer;
        setLocalMessages((current) => current.map((message) => message.id === assistantId ? { ...message, text: snapshot } : message));
      }
      setLocalMessages((current) => current.map((message) => message.id === assistantId ? { ...message, streaming: false } : message));
      await utils.files.getFileMessages.invalidate();
      setLocalMessages((current) => current.filter((message) => message.id !== userId && message.id !== assistantId));
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setLocalMessages((current) => current.filter((message) => message.id !== userId && message.id !== assistantId));
      setInput(text);
      toast.error("The answer didn’t finish", { description: error instanceof Error ? error.message : "Your prompt was restored. Try again." });
      await utils.files.getFileMessages.invalidate();
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const copyMessage = async (message: LocalMessage) => {
    await navigator.clipboard.writeText(message.text);
    setCopied(message.id);
    window.setTimeout(() => setCopied(null), 1400);
  };

  if (status !== "SUCCESS") {
    return <div className="h-full bg-paper"><ProcessingState status={status} onRetry={onRetry} retrying={retrying} /></div>;
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-paper">
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-border px-4">
        <div><p className="text-xs font-medium">Ask the document</p><p className="mt-0.5 max-w-[240px] truncate font-mono text-[8px] text-muted-foreground">namespace · {fileId}</p></div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[9px] text-success"><span className="size-1.5 rounded-full bg-success" />Ready</span>
      </div>

      <div
        ref={scrollRef}
        onScroll={(event) => { const node = event.currentTarget; setPinned(node.scrollHeight - node.scrollTop - node.clientHeight < 110); }}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        <div className="mx-auto max-w-2xl px-4 py-5 sm:px-6">
          {messagesQuery.hasNextPage && <button type="button" onClick={() => void messagesQuery.fetchNextPage()} disabled={messagesQuery.isFetchingNextPage} className="focus-ring mx-auto mb-6 flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[10px] text-muted-foreground hover:text-foreground">{messagesQuery.isFetchingNextPage ? <Loader2 className="size-3 animate-spin" /> : <RotateCcw className="size-3" />}Load earlier messages</button>}

          {messages.length === 0 && !messagesQuery.isLoading ? (
            <div className="py-10">
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-accent">A fresh conversation</p>
              <h2 className="mt-3 font-display text-[34px] italic leading-tight">What are you trying to verify?</h2>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">Ask in plain language. Every answer will point back to a page in {fileName}.</p>
              <div className="mt-7 space-y-2">{SUGGESTIONS.map((suggestion, index) => <button key={suggestion} type="button" onClick={() => void sendMessage(suggestion)} className="pressable focus-ring group flex w-full items-center gap-3 rounded-lg border border-border px-3 py-2.5 text-left text-xs text-muted-foreground transition-colors hover:border-[var(--border-strong)] hover:text-foreground"><span className="font-mono text-[9px] text-accent">0{index + 1}</span><span className="flex-1">{suggestion}</span><ArrowUp className="size-3 rotate-45 opacity-0 transition-opacity group-hover:opacity-100" /></button>)}</div>
            </div>
          ) : (
            <div className="space-y-7">
              {messages.map((message) => (
                <div key={message.id} className={cn("group/message", message.isUserMessage && "flex justify-end")}>
                  {message.isUserMessage ? (
                    <div className="max-w-[88%] border-l-2 border-foreground/65 pl-3 text-[14px] font-medium leading-[1.6]">{message.text}</div>
                  ) : (
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="font-mono text-[8px] uppercase tracking-[0.16em] text-muted-foreground">Insight · grounded answer</span>
                        {message.text && !message.streaming && <button type="button" onClick={() => void copyMessage(message)} className="pressable focus-ring grid size-6 place-items-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-muted hover:text-foreground group-hover/message:opacity-100" aria-label="Copy answer"><AnimatePresence mode="wait" initial={false}><motion.span key={copied === message.id ? "copied" : "copy"} initial={{ opacity: 0, scale: 0.75, rotate: -20 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ duration: 0.14 }} className="grid place-items-center">{copied === message.id ? <Check className="size-3 text-success" /> : <Copy className="size-3" />}</motion.span></AnimatePresence></button>}
                      </div>
                      <div className="prose-chat text-foreground/85"><MessageText text={message.text} onCitation={onCitation} />{message.streaming && <span className="animate-cursor ml-0.5 inline-block h-3.5 w-[1.5px] translate-y-0.5 bg-accent" />}</div>
                      {!message.streaming && message.text && <div className="mt-3 border-t border-border pt-2 font-mono text-[8px] text-muted-foreground">Sources are links · select one to inspect the page</div>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          {messagesQuery.isLoading && <div className="grid place-items-center py-12"><Loader2 className="size-4 animate-spin text-muted-foreground" /></div>}
        </div>
      </div>

      <AnimatePresence>
        {!pinned && <motion.button type="button" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} onClick={() => { setPinned(true); scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }} className="focus-ring absolute bottom-[132px] left-1/2 z-10 grid size-8 -translate-x-1/2 place-items-center rounded-full border border-border bg-paper text-muted-foreground shadow-[var(--shadow-card)] hover:text-foreground" aria-label="Scroll to latest"><ArrowDown className="size-3.5" /></motion.button>}
      </AnimatePresence>

      <div className="shrink-0 border-t border-border bg-paper p-3 sm:p-4">
        <div className="rounded-[12px] border border-[var(--border-strong)] bg-background shadow-[0_2px_10px_rgba(0,0,0,0.03)] focus-within:border-accent/45">
          <TextareaAutosize
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) { event.preventDefault(); void sendMessage(); } }}
            minRows={1}
            maxRows={6}
            maxLength={4000}
            placeholder={streaming ? "Finishing the current answer…" : "Ask for a claim, number, or passage…"}
            disabled={streaming}
            className="max-h-40 w-full resize-none bg-transparent px-3.5 pb-1 pt-3 text-[13px] leading-relaxed outline-none placeholder:text-muted-foreground disabled:opacity-60"
          />
          <div className="flex items-center justify-between px-2.5 pb-2 pt-1">
            <div className="flex items-center gap-2 font-mono text-[8px] text-muted-foreground"><span>⌘ ↵ to send</span><span>·</span><span className="tabular-nums">{input.length} / 4000</span>{rateLimit > 0 && <span className="text-warning">retry in {rateLimit}s</span>}{remaining !== null && remaining < 5 && rateLimit === 0 && <span className="text-warning">{remaining} requests left</span>}</div>
            <button type="button" onClick={() => void sendMessage()} disabled={!input.trim() || streaming || rateLimit > 0} className="pressable focus-ring grid size-7 place-items-center rounded-[7px] bg-foreground text-background shadow-[var(--shadow-button)] disabled:opacity-25" aria-label="Send message">{streaming ? <Loader2 className="size-3.5 animate-spin" /> : <ArrowUp className="size-3.5" />}</button>
          </div>
        </div>
        <p className="mt-2 text-center font-mono text-[8px] text-muted-foreground">Answers use this PDF only · check citations before quoting</p>
      </div>
    </div>
  );
}
