"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Maximize2, Minimize2, RotateCw, ZoomIn, ZoomOut } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const PdfDocument = dynamic(() => import("react-pdf").then((module) => module.Document), { ssr: false });
const PdfPage = dynamic(() => import("react-pdf").then((module) => module.Page), { ssr: false });

interface PdfRendererProps {
  url: string;
  fileName: string;
  page: number;
  onPageChange: (page: number) => void;
}

export function PdfRenderer({ url, fileName, page, onPageChange }: PdfRendererProps) {
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewerWidth, setViewerWidth] = useState(720);
  const [fullscreen, setFullscreen] = useState(false);
  const viewerRef = useRef<HTMLDivElement>(null);
  const pageInputRef = useRef<HTMLInputElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void import("react-pdf").then(({ pdfjs }) => {
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url,
      ).toString();
    });
  }, []);

  useEffect(() => {
    const node = viewerRef.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setViewerWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const onFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => document.removeEventListener("fullscreenchange", onFullscreen);
  }, []);

  const commitPage = () => {
    const next = Number(pageInputRef.current?.value ?? page);
    if (Number.isFinite(next) && next > 0) {
      onPageChange(Math.max(1, Math.min(numPages || next, Math.round(next))));
    } else if (pageInputRef.current) {
      pageInputRef.current.value = String(page);
    }
  };

  return (
    <div ref={shellRef} className="flex h-full min-h-0 flex-col bg-muted/35">
      <div className="relative z-10 flex h-12 shrink-0 items-center justify-between border-b border-border bg-paper px-3">
        <div className="flex items-center gap-0.5">
          <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onPageChange(Math.max(1, page - 1))} className="pressable focus-ring grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"><ChevronLeft className="size-4" /></button>
          <div className="flex items-center gap-1.5 px-1 font-mono text-[10px] text-muted-foreground">
            <input
              key={page}
              ref={pageInputRef}
              aria-label="Page number"
              defaultValue={page}
              onChange={(event) => { event.currentTarget.value = event.currentTarget.value.replace(/\D/g, ""); }}
              onBlur={commitPage}
              onKeyDown={(event) => { if (event.key === "Enter") { commitPage(); event.currentTarget.blur(); } }}
              className="focus-ring h-7 w-8 rounded-md border border-border bg-muted/50 text-center tabular-nums text-foreground"
            />
            <span>/ {numPages || "—"}</span>
          </div>
          <button type="button" aria-label="Next page" disabled={numPages > 0 && page >= numPages} onClick={() => onPageChange(Math.min(numPages || page + 1, page + 1))} className="pressable focus-ring grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"><ChevronRight className="size-4" /></button>
        </div>
        <div className="flex items-center gap-0.5">
          <button type="button" aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(0.5, +(value - 0.25).toFixed(2)))} className="pressable focus-ring grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"><ZoomOut className="size-4" /></button>
          <button type="button" onClick={() => setZoom(1)} className="pressable focus-ring w-11 rounded-md py-1 font-mono text-[9px] tabular-nums text-muted-foreground hover:bg-muted hover:text-foreground" title="Reset zoom">{Math.round(zoom * 100)}%</button>
          <button type="button" aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(2.5, +(value + 0.25).toFixed(2)))} className="pressable focus-ring grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"><ZoomIn className="size-4" /></button>
          <span className="mx-1 h-4 w-px bg-border" />
          <button type="button" aria-label="Rotate 90 degrees" onClick={() => setRotation((value) => (value + 90) % 360)} className="pressable focus-ring grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"><RotateCw className="size-4" /></button>
          <button
            type="button"
            aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void shellRef.current?.requestFullscreen(); }}
            className="pressable focus-ring hidden size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground sm:grid"
          >{fullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}</button>
        </div>
      </div>

      <div ref={viewerRef} className="relative min-h-0 flex-1 overflow-auto p-4 sm:p-7">
        <div className="mx-auto w-fit min-w-full pb-8">
          {loading && !error && (
            <div className="mx-auto w-[min(720px,calc(100vw-64px))]">
              <Skeleton className="aspect-[0.72] w-full rounded-[3px]" />
              <div className="mt-3 flex items-center justify-center gap-2 font-mono text-[9px] text-muted-foreground"><Loader2 className="size-3 animate-spin" />Opening {fileName}</div>
            </div>
          )}
          {error ? (
            <div className="grid min-h-[400px] place-items-center text-center"><div><p className="text-sm font-medium">The page preview couldn’t open.</p><p className="mt-2 max-w-xs text-xs leading-relaxed text-muted-foreground">{error} Your indexed text and chat are still available.</p></div></div>
          ) : (
            <PdfDocument
              file={url}
              onLoadSuccess={({ numPages: count }) => { setNumPages(count); setLoading(false); if (page > count) onPageChange(count); }}
              onLoadError={(loadError) => { setLoading(false); setError(loadError.message); }}
              loading={null}
              className={cn("pdf-page mx-auto w-fit transition-opacity", loading ? "pointer-events-none absolute opacity-0" : "opacity-100")}
            >
              <PdfPage
                pageNumber={Math.min(page, numPages || page)}
                width={Math.max(260, Math.min(760, viewerWidth - 56))}
                scale={zoom}
                rotate={rotation}
                renderAnnotationLayer={false}
                renderTextLayer={false}
                loading={null}
                className="shadow-[0_3px_18px_rgba(0,0,0,0.12)]"
              />
            </PdfDocument>
          )}
        </div>
      </div>
      <div className="flex h-7 shrink-0 items-center justify-between border-t border-border bg-paper px-3 font-mono text-[8px] uppercase tracking-wider text-muted-foreground">
        <span>PDF / page {page}</span><span>{rotation}° · {Math.round(zoom * 100)}%</span>
      </div>
    </div>
  );
}
