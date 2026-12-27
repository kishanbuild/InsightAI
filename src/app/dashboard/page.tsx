"use client";

import { useDeferredValue, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Loader2, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { UploadModal } from "@/components/dashboard/upload-modal";
import { trpc } from "@/lib/trpc/client";
import { layoutSpring } from "@/lib/motion";
import { cn, formatDate } from "@/lib/utils";
import type { InsightFile } from "@/db/schema";

const FILTERS = [
  { value: "ALL", label: "All" },
  { value: "SUCCESS", label: "Ready" },
  { value: "PROCESSING", label: "Processing" },
  { value: "FAILED", label: "Failed" },
] as const;

type Filter = (typeof FILTERS)[number]["value"];

function StatusPill({ status }: { status: InsightFile["uploadStatus"] }) {
  if (status === "SUCCESS") return <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider text-success"><span className="size-1.5 rounded-full bg-success" />Ready</span>;
  if (status === "PROCESSING") return <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider text-warning"><Loader2 className="size-3 animate-spin" />Indexing</span>;
  return <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider text-destructive"><X className="size-3" />Failed</span>;
}

function PaperPreview({ file }: { file: InsightFile }) {
  return (
    <div className="relative h-36 overflow-hidden border-b border-border bg-muted/45 px-5 pt-5">
      <div className="absolute inset-x-5 top-5 h-40 rounded-t-[3px] border border-black/[0.08] bg-[#fffefb] px-4 py-3 shadow-[0_3px_10px_rgba(0,0,0,0.05)] transition-transform duration-200 ease-[var(--ease-out-strong)] group-hover:-translate-y-1 dark:bg-[#e9e7e1]">
        <div className="flex items-center justify-between font-mono text-[6px] uppercase tracking-wider text-[#88847b]"><span>INSIGHTAI / SOURCE</span><span>{file.pageCount || "—"} pp</span></div>
        <div className="mt-3 h-1.5 w-3/5 rounded-full bg-black/20" />
        <div className="mt-3 space-y-1.5">{[92, 100, 96, 84, 98, 68].map((width, index) => <div key={index} className="h-[3px] rounded-full bg-black/[0.09]" style={{ width: `${width}%` }} />)}</div>
        <div className="mt-3 flex gap-1.5"><span className="h-6 w-1/2 border border-black/10" /><span className="h-6 w-1/2 border border-black/10" /></div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<InsightFile | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const deferredSearch = useDeferredValue(search);
  const utils = trpc.useUtils();
  const usage = trpc.subscription.get.useQuery();
  const filesQuery = trpc.files.getUserFiles.useQuery(
    { query: deferredSearch || undefined, status: filter === "ALL" ? undefined : filter },
    { refetchInterval: (query) => query.state.data?.some((file) => file.uploadStatus === "PROCESSING") ? 2500 : false },
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";
      if ((event.key === "/" && !typing) || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k")) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const deleteMutation = trpc.files.deleteFile.useMutation({
    onSuccess: async () => {
      toast.success("Document removed", { description: "Vectors and conversation history deleted too." });
      setDeleteTarget(null);
      await Promise.all([utils.files.getUserFiles.invalidate(), utils.subscription.get.invalidate()]);
    },
    onError: (error) => toast.error("Couldn’t delete the document", { description: error.message }),
  });
  const retryMutation = trpc.files.retryFileProcessing.useMutation({
    onMutate: async () => { await utils.files.getUserFiles.invalidate(); },
    onSuccess: async () => { toast.success("Document is ready"); await utils.files.getUserFiles.invalidate(); },
    onError: (error) => toast.error("Indexing failed again", { description: error.message }),
  });

  const files = filesQuery.data ?? [];
  const hasFilters = Boolean(search) || filter !== "ALL";

  return (
    <div>
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-accent">Your reading room</p>
          <h1 className="mt-2 text-[32px] font-medium tracking-[-0.045em]">Documents</h1>
          <p className="mt-2 text-sm text-muted-foreground">Open a file, ask a question, check the page.</p>
        </div>
        <Button onClick={() => setUploadOpen(true)}><Plus /> Upload PDF</Button>
      </div>

      <div className="mt-8 flex flex-col gap-3 border-y border-border py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-0 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={searchRef}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Find a document…"
            className="focus-ring h-9 w-full rounded-md bg-transparent pl-6 pr-16 text-sm placeholder:text-muted-foreground"
          />
          <kbd className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 rounded border border-border bg-paper px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground">⌘ K</kbd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
            {FILTERS.map((item) => (
              <button key={item.value} type="button" onClick={() => setFilter(item.value)} className={cn("focus-ring relative rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors", filter === item.value ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
                {filter === item.value && <motion.span layoutId="library-filter" transition={layoutSpring} className="absolute inset-0 rounded-md bg-paper shadow-sm" />}
                <span className="relative">{item.label}</span>
              </button>
            ))}
          </div>
          <div className="hidden items-center gap-2 sm:flex"><span className="font-mono text-[10px] tabular-nums text-muted-foreground">{usage.data?.used ?? "—"} / {usage.data?.quota ?? "—"} PDFs</span><div className="h-1 w-14 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${usage.data?.percent ?? 0}%` }} /></div></div>
        </div>
      </div>

      <div className="mt-7">
        {filesQuery.isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 3 }).map((_, index) => <div key={index} className="overflow-hidden rounded-xl bg-paper shadow-[var(--shadow-card)]"><Skeleton className="h-36 rounded-none" /><div className="p-5"><Skeleton className="h-4 w-3/4" /><Skeleton className="mt-3 h-3 w-1/2" /></div></div>)}</div>
        ) : files.length === 0 ? (
          <div className="grid min-h-[360px] place-items-center rounded-[16px] border border-dashed border-[var(--border-strong)] bg-paper/40 p-8 text-center">
            <div>
              <button type="button" onClick={() => hasFilters ? (setSearch(""), setFilter("ALL")) : setUploadOpen(true)} className="group relative mx-auto block h-24 w-20" aria-label={hasFilters ? "Clear filters" : "Upload a PDF"}>
                <span className="absolute inset-x-2 top-2 h-20 rotate-6 rounded-[3px] border border-border bg-paper transition-transform group-hover:rotate-3" />
                <span className="absolute inset-x-1 top-1 h-20 -rotate-3 rounded-[3px] border border-border bg-paper transition-transform group-hover:rotate-0" />
                <span className="absolute inset-0 grid place-items-center rounded-[3px] border border-border bg-paper shadow-sm"><Plus className="size-5 text-accent transition-transform group-hover:rotate-90" /></span>
              </button>
              <h2 className="mt-6 text-xl font-medium tracking-[-0.03em]">{hasFilters ? "Nothing matches that search." : "A shelf for your first paper."}</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{hasFilters ? "Clear the search and filters to see the whole library." : "Drop a PDF up to 4 MB—we’ll split, embed, and isolate it in its own index in seconds."}</p>
              <Button variant="secondary" className="mt-5" onClick={() => hasFilters ? (setSearch(""), setFilter("ALL")) : setUploadOpen(true)}>{hasFilters ? "Clear filters" : "Choose a PDF"}</Button>
            </div>
          </div>
        ) : (
          <motion.div layout className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {files.map((file) => (
                <motion.article
                  layout
                  key={file.id}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.14 } }}
                  transition={layoutSpring}
                  className="group overflow-hidden rounded-[12px] bg-paper shadow-[var(--shadow-card)] transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-raised)]"
                >
                  <Link href={`/dashboard/${file.id}`} className="focus-ring block"><PaperPreview file={file} /></Link>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/dashboard/${file.id}`} className="focus-ring min-w-0 rounded-sm"><h2 className="truncate text-sm font-medium tracking-[-0.015em]">{file.name}</h2></Link>
                      <StatusPill status={file.uploadStatus} />
                    </div>
                    <p className="mt-2 font-mono text-[9px] tabular-nums text-muted-foreground">{file.pageCount ? `${file.pageCount} pages · ` : ""}added {formatDate(file.createdAt)}</p>
                    <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                      {file.uploadStatus === "FAILED" ? (
                        <button type="button" onClick={() => retryMutation.mutate({ fileId: file.id })} disabled={retryMutation.isPending} className="pressable inline-flex items-center gap-1.5 text-[11px] font-medium text-accent"><RefreshCw className={cn("size-3", retryMutation.isPending && "animate-spin")} />Retry indexing</button>
                      ) : file.uploadStatus === "PROCESSING" ? (
                        <span className="text-[11px] text-muted-foreground">Reading and embedding pages…</span>
                      ) : (
                        <Link href={`/dashboard/${file.id}`} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground">Open reader <ArrowUpRight className="size-3" /></Link>
                      )}
                      <button type="button" onClick={() => setDeleteTarget(file)} className="pressable focus-ring grid size-7 place-items-center rounded-md text-muted-foreground opacity-60 hover:bg-muted hover:text-destructive group-hover:opacity-100" aria-label={`Delete ${file.name}`}><Trash2 className="size-3.5" /></button>
                    </div>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      <UploadModal open={uploadOpen} onOpenChange={setUploadOpen} />
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Remove “{deleteTarget?.name}”?</DialogTitle><DialogDescription>The PDF, its private vector namespace, and the whole conversation will be deleted. There’s no undo.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="ghost" onClick={() => setDeleteTarget(null)}>Keep it</Button><Button variant="destructive" disabled={deleteMutation.isPending} onClick={() => deleteTarget && deleteMutation.mutate({ id: deleteTarget.id })}>{deleteMutation.isPending ? <Loader2 className="animate-spin" /> : <Trash2 />}Delete permanently</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
