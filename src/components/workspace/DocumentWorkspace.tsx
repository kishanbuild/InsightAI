"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, FileText, MessageSquareText } from "lucide-react";
import { toast } from "sonner";
import { LogoMark } from "@/components/site/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { PdfRenderer } from "@/components/workspace/PdfRenderer";
import { ChatWrapper } from "@/components/workspace/ChatWrapper";
import { trpc } from "@/lib/trpc/client";
import { layoutSpring } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { UploadStatus } from "@/db/schema";

export interface WorkspaceFile {
  id: string;
  name: string;
  url: string;
  uploadStatus: UploadStatus;
  pageCount: number | null;
}

export function DocumentWorkspace({ file }: { file: WorkspaceFile }) {
  const [page, setPage] = useState(1);
  const [split, setSplit] = useState(54);
  const [dragging, setDragging] = useState(false);
  const [mobileTab, setMobileTab] = useState<"document" | "chat">("document");
  const [status, setStatus] = useState<UploadStatus>(file.uploadStatus);
  const containerRef = useRef<HTMLDivElement>(null);
  const utils = trpc.useUtils();

  const statusQuery = trpc.files.getFileUploadStatus.useQuery(
    { fileId: file.id },
    {
      refetchInterval: (query) => {
        const polled = query.state.data?.status;
        if (polled) return polled === "PROCESSING" ? 1800 : false;
        return status === "PROCESSING" ? 1800 : false;
      },
    },
  );
  const currentStatus = statusQuery.data?.status ?? status;

  const retry = trpc.files.retryFileProcessing.useMutation({
    onMutate: () => setStatus("PROCESSING"),
    onSuccess: async () => { setStatus("SUCCESS"); await utils.files.getFileMessages.invalidate(); toast.success("Indexing finished"); },
    onError: (error) => { setStatus("FAILED"); toast.error("Indexing failed", { description: error.message }); },
  });

  const goToCitation = (nextPage: number) => {
    setPage(nextPage);
    setMobileTab("document");
  };

  return (
    <div className="flex h-dvh min-h-[560px] flex-col overflow-hidden bg-background">
      <header className="flex h-13 shrink-0 items-center justify-between border-b border-border bg-paper px-3 py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link href="/dashboard" className="pressable focus-ring grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Back to library"><ArrowLeft className="size-4" /></Link>
          <Link href="/" className="focus-ring hidden rounded-md sm:block"><LogoMark className="size-5" /></Link>
          <span className="hidden h-4 w-px bg-border sm:block" />
          <div className="min-w-0"><p className="truncate text-xs font-medium">{file.name}</p><p className="mt-0.5 hidden font-mono text-[8px] text-muted-foreground sm:block">{file.pageCount ? `${file.pageCount} pages · ` : ""}private namespace</p></div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 font-mono text-[9px] text-muted-foreground sm:flex"><span className={cn("size-1.5 rounded-full", currentStatus === "SUCCESS" ? "bg-success" : currentStatus === "FAILED" ? "bg-destructive" : "animate-pulse bg-warning")} />{currentStatus === "SUCCESS" ? `p. ${page}` : currentStatus.toLowerCase()}</span>
          <ThemeToggle />
        </div>
      </header>

      <div className="flex h-11 shrink-0 items-center justify-center border-b border-border bg-paper md:hidden">
        <div className="flex rounded-lg bg-muted p-1">
          {[{ id: "document", label: "Document", icon: FileText }, { id: "chat", label: "Chat", icon: MessageSquareText }].map((tab) => (
            <button key={tab.id} type="button" onClick={() => setMobileTab(tab.id as "document" | "chat")} className={cn("focus-ring relative flex items-center gap-1.5 rounded-md px-4 py-1.5 text-[11px] font-medium", mobileTab === tab.id ? "text-foreground" : "text-muted-foreground")}>
              {mobileTab === tab.id && <motion.span layoutId="workspace-mobile-tab" transition={layoutSpring} className="absolute inset-0 rounded-md bg-paper shadow-sm" />}
              <tab.icon className="relative size-3.5" /><span className="relative">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div ref={containerRef} className="hidden min-h-0 flex-1 md:flex">
        <div style={{ width: `${split}%` }} className="min-w-0"><PdfRenderer url={file.url} fileName={file.name} page={page} onPageChange={setPage} /></div>
        <div
          role="separator"
          aria-label="Resize document and chat panes"
          aria-orientation="vertical"
          tabIndex={0}
          onPointerDown={(event) => { setDragging(true); event.currentTarget.setPointerCapture(event.pointerId); }}
          onPointerMove={(event) => {
            if (!dragging || !containerRef.current) return;
            const rect = containerRef.current.getBoundingClientRect();
            setSplit(Math.max(30, Math.min(72, ((event.clientX - rect.left) / rect.width) * 100)));
          }}
          onPointerUp={(event) => { setDragging(false); event.currentTarget.releasePointerCapture(event.pointerId); }}
          onKeyDown={(event) => { if (event.key === "ArrowLeft") setSplit((value) => Math.max(30, value - 3)); if (event.key === "ArrowRight") setSplit((value) => Math.min(72, value + 3)); }}
          className={cn("focus-ring group relative z-20 w-px shrink-0 cursor-col-resize bg-border transition-colors hover:bg-accent", dragging && "bg-accent")}
        >
          <span className={cn("absolute left-1/2 top-1/2 h-8 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--border-strong)] transition-[height,background-color] group-hover:h-12 group-hover:bg-accent", dragging && "h-12 bg-accent")} />
        </div>
        <div className="min-w-0 flex-1"><ChatWrapper fileId={file.id} fileName={file.name} status={currentStatus} onCitation={goToCitation} onRetry={() => retry.mutate({ fileId: file.id })} retrying={retry.isPending} /></div>
      </div>

      <div className="min-h-0 flex-1 md:hidden">
        <div className={cn("h-full", mobileTab !== "document" && "hidden")}><PdfRenderer url={file.url} fileName={file.name} page={page} onPageChange={setPage} /></div>
        <div className={cn("h-full", mobileTab !== "chat" && "hidden")}><ChatWrapper fileId={file.id} fileName={file.name} status={currentStatus} onCitation={goToCitation} onRetry={() => retry.mutate({ fileId: file.id })} retrying={retry.isPending} /></div>
      </div>
    </div>
  );
}
