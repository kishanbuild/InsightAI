"use client";

import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Loader2, ShieldCheck, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc/client";
import { cn, formatBytes } from "@/lib/utils";
import { useUploadThing } from "@/lib/uploadthing";

type Stage = "idle" | "uploading" | "indexing" | "done" | "error";

const STEPS = [
  { id: "upload", label: "Upload & validate" },
  { id: "extract", label: "Extract pages & chunk" },
  { id: "embed", label: "Embed & isolate namespace" },
];

async function celebrate(first: boolean) {
  const confetti = (await import("canvas-confetti")).default;
  const defaults = {
    spread: first ? 90 : 65,
    startVelocity: first ? 42 : 32,
    ticks: 220,
    zIndex: 100,
    disableForReducedMotion: true,
    colors: ["#e54d2e", "#f2a38f", "#277a50", "#141413", "#faf9f6"],
  };
  confetti({
    ...defaults,
    particleCount: first ? 130 : 70,
    origin: { y: 0.72 },
  });
  if (first) {
    setTimeout(() => {
      confetti({
        ...defaults,
        particleCount: 60,
        angle: 60,
        origin: { x: 0, y: 0.75 },
      });
      confetti({
        ...defaults,
        particleCount: 60,
        angle: 120,
        origin: { x: 1, y: 0.75 },
      });
    }, 180);
  }
}

export function UploadModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [fileName, setFileName] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const utils = trpc.useUtils();

  const config = trpc.subscription.uploadConfig.useQuery(undefined, {
    enabled: open,
    staleTime: 30_000,
  });

  const reset = useCallback(() => {
    setStage("idle");
    setProgress(0);
    setFileName(null);
    setErrorMessage(null);
  }, []);

  const complete = useCallback(async () => {
    setStage("done");
    setProgress(100);
    const count = Number(localStorage.getItem("insightai-upload-count") ?? 0);
    localStorage.setItem("insightai-upload-count", String(count + 1));
    await celebrate(count === 0);
    await Promise.all([
      utils.files.getUserFiles.invalidate(),
      utils.subscription.get.invalidate(),
    ]);
    toast.success("Document indexed", {
      description: "Your PDF is ready for page-grounded questions.",
    });
    setTimeout(() => {
      onOpenChange(false);
      setTimeout(reset, 250);
    }, 700);
  }, [onOpenChange, reset, utils]);

  const uploadthing = useUploadThing(
    config.data?.plan === "pro" ? "proPdfUploader" : "freePdfUploader",
    {
      onUploadBegin() {
        setStage("uploading");
      },
      onUploadProgress(value) {
        setProgress(value);
        if (value >= 100) setStage("indexing");
      },
      async onClientUploadComplete(results) {
        const result = results[0];
        if (!result?.serverData.indexed) {
          const message =
            result?.serverData.indexError ?? "Retry indexing from the library.";
          setErrorMessage(message);
          setStage("error");
          await Promise.all([
            utils.files.getUserFiles.invalidate(),
            utils.subscription.get.invalidate(),
          ]);
          toast.error("The PDF was uploaded but couldn’t be indexed", {
            description: message,
          });
          return;
        }
        await complete();
      },
      onUploadError(error) {
        setErrorMessage(error.message);
        setStage("error");
        toast.error("Upload failed", { description: error.message });
      },
    },
  );

  const startLocalUpload = useCallback(
    (file: File) => {
      setErrorMessage(null);
      setStage("uploading");
      setProgress(2);
      const form = new FormData();
      form.append("file", file);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/upload/local");
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          setProgress(Math.max(3, Math.round((event.loaded / event.total) * 88)));
        }
      };
      xhr.upload.onload = () => {
        setProgress(92);
        setStage("indexing");
      };
      xhr.onload = () => {
        let payload: {
          error?: string;
          file?: { uploadStatus?: "PROCESSING" | "SUCCESS" | "FAILED" };
        } = {};
        try {
          payload = JSON.parse(xhr.responseText);
        } catch {
          // ignore malformed error body
        }
        if (
          xhr.status >= 200 &&
          xhr.status < 300 &&
          payload.file?.uploadStatus === "SUCCESS"
        ) {
          void complete();
        } else if (
          xhr.status >= 200 &&
          xhr.status < 300 &&
          payload.file?.uploadStatus === "FAILED"
        ) {
          const message = payload.error ?? "Retry indexing from the library.";
          setErrorMessage(message);
          setStage("error");
          void Promise.all([
            utils.files.getUserFiles.invalidate(),
            utils.subscription.get.invalidate(),
          ]);
          toast.error("The PDF was uploaded but couldn’t be indexed", {
            description: message,
          });
        } else {
          const message = payload.error ?? `Server responded ${xhr.status}`;
          setErrorMessage(message);
          setStage("error");
          toast.error("Upload failed", {
            description: message,
          });
        }
      };
      xhr.onerror = () => {
        setErrorMessage("Network error while uploading the document.");
        setStage("error");
        toast.error("Upload failed", { description: "Network error" });
      };
      xhr.send(form);
    },
    [complete, utils.files.getUserFiles, utils.subscription.get],
  );

  const handleFiles = useCallback(
    async (fileList: FileList | File[] | null) => {
      const file = fileList?.[0];
      if (!file) return;
      if (
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
      ) {
        toast.error("Only PDF documents are supported");
        return;
      }
      const maxMB = config.data?.maxSizeMB ?? 4;
      if (file.size > maxMB * 1024 * 1024) {
        toast.error(`PDF exceeds your ${maxMB} MB plan limit`, {
          description: "Upgrade to Pro for 16 MB uploads.",
        });
        return;
      }
      if ((config.data?.remaining ?? 1) <= 0) {
        toast.error("Document quota reached", {
          description: "Delete a document or upgrade to Pro.",
        });
        return;
      }

      setFileName(file.name);
      setErrorMessage(null);
      setStage("uploading");
      setProgress(2);

      if (config.data?.provider === "uploadthing") {
        try {
          await uploadthing.startUpload([file]);
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Upload could not be started.";
          setErrorMessage(message);
          setStage("error");
          toast.error("Upload could not be started", { description: message });
        }
      } else {
        startLocalUpload(file);
      }
    },
    [config.data, startLocalUpload, uploadthing],
  );

  const busy = stage === "uploading" || stage === "indexing";
  const activeStep = stage === "uploading" ? 0 : stage === "indexing" ? 1 : 2;

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (busy) return;
        onOpenChange(value);
        if (!value) reset();
      }}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="tracking-[-0.03em]">Put a PDF on the shelf</DialogTitle>
          <DialogDescription>
            {config.data
              ? `${config.data.plan === "pro" ? "Pro" : "Free"} plan · up to ${config.data.maxSizeMB} MB · ${config.data.remaining} document slots remaining`
              : "Preparing your upload route…"}
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 pb-6">
          <AnimatePresence mode="wait">
            {stage === "idle" || stage === "error" ? (
              <motion.div
                key="dropzone"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.2 }}
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => inputRef.current?.click()}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") inputRef.current?.click();
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDragActive(false);
                    void handleFiles(event.dataTransfer.files);
                  }}
                  className={cn(
                    "focus-ring grid cursor-pointer place-items-center rounded-2xl border border-dashed px-6 py-12 text-center transition-colors",
                    dragActive
                      ? "border-accent bg-accent/8"
                      : "border-foreground/20 bg-muted/30 hover:border-foreground/35 hover:bg-muted/50",
                  )}
                >
                  <motion.div
                    animate={{ y: dragActive ? -7 : 0, rotate: dragActive ? -4 : 0 }}
                    transition={{ type: "spring", stiffness: 450, damping: 28 }}
                    className="relative h-14 w-11 rounded-[3px] border border-border bg-card shadow-[var(--shadow-card)]"
                  >
                    <span className="absolute right-0 top-0 size-3 border-b border-l border-border bg-muted" />
                    <UploadCloud className="absolute left-1/2 top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 text-accent" />
                  </motion.div>
                  <p className="mt-5 text-sm font-medium">
                    {dragActive ? "That’s the one. Let go." : <>Drop a PDF here, or <span className="text-accent">browse</span></>}
                  </p>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Text-based PDFs index best. Scans need OCR before upload.
                  </p>
                  <input
                    ref={inputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    onChange={(event) => void handleFiles(event.target.files)}
                  />
                </div>
                {stage === "error" && (
                  <p className="mt-3 text-center text-xs text-destructive">
                    {errorMessage ?? "Indexing failed. Check the document or retry from the library."}
                  </p>
                )}
                <div className="mt-4 flex items-center justify-center gap-1.5 font-mono text-[10px] text-muted-foreground">
                  <ShieldCheck className="size-3" /> HTTPS-only · allowlisted host · isolated namespace
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="progress"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="py-2"
              >
                <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/30 p-4">
                  <div className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-card">
                    {stage === "done" ? (
                      <Check className="size-4 text-success" />
                    ) : (
                      <Loader2 className="size-4 animate-spin text-accent" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{fileName}</p>
                    <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={stage}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -3 }}
                          transition={{ duration: 0.14 }}
                          className="block"
                        >
                          {stage === "done"
                            ? "Indexed · ready to query"
                            : stage === "indexing"
                              ? "Extracting pages, chunking, embedding…"
                              : `Uploading · ${progress}%`}
                        </motion.span>
                      </AnimatePresence>
                    </div>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {progress}%
                  </span>
                </div>

                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    className="h-full rounded-full bg-accent"
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
                  />
                </div>

                <div className="mt-5 space-y-2.5">
                  {STEPS.map((step, index) => {
                    const done = stage === "done" || index < activeStep;
                    const active = index === activeStep && stage !== "done";
                    return (
                      <div key={step.id} className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            "grid size-5 place-items-center rounded-full border transition-colors",
                            done
                              ? "border-success/35 bg-success/10 text-success"
                              : active
                                ? "border-accent/40 bg-accent/10 text-accent"
                                : "border-border text-muted-foreground",
                          )}
                        >
                          {done ? (
                            <Check className="size-3" />
                          ) : active ? (
                            <Loader2 className="size-3 animate-spin" />
                          ) : (
                            <span className="size-1 rounded-full bg-current" />
                          )}
                        </span>
                        <span
                          className={cn(
                            "text-[13px]",
                            done || active ? "text-foreground" : "text-muted-foreground",
                          )}
                        >
                          {step.label}
                        </span>
                        {index === 2 && active && (
                          <span className="font-mono text-[9px] text-accent">1536 dims</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {stage === "done" && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-5 flex items-center justify-between rounded-xl border border-success/25 bg-success/8 px-4 py-3"
                  >
                    <span className="text-sm font-medium text-success">
                      Ready for questions
                    </span>
                    <Button size="sm" variant="secondary" onClick={() => onOpenChange(false)}>
                      Open library
                    </Button>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {stage === "idle" && (
            <div className="mt-4 flex items-center justify-between text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <UploadCloud className="size-3" />
                {config.data?.provider === "uploadthing"
                  ? "UploadThing storage"
                  : "Local demo storage"}
              </span>
              <span className="font-mono">
                {formatBytes((config.data?.maxSizeMB ?? 4) * 1024 * 1024)} max
              </span>
            </div>
          )}
        </div>

        
      </DialogContent>
    </Dialog>
  );
}
