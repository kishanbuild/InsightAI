"use client";

import { Expand, Loader2 } from "lucide-react";
import { useState, Suspense } from "react";
import { Document, Page } from "react-pdf";
import { useResizeDetector } from "react-resize-detector";
import SimpleBar from "simplebar-react";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogTrigger } from "./ui/dialog";
import { useToast } from "./ui/use-toast";

interface PdfFullscreenProps {
  fileBlob: Blob | null;
}

const PdfFullscreen = ({ fileBlob }: PdfFullscreenProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [numPages, setNumPages] = useState<number>(0);

  const { toast } = useToast();

  const { width, ref } = useResizeDetector();

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(v) => {
        setIsOpen(v);
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          className="gap-1.5"
          aria-label="Fullscreen"
        >
          <Expand className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-7xl w-full">
        <SimpleBar
          autoHide={false}
          className="max-h-[calc(100vh-10rem)] mt-6"
        >
          <div ref={ref}>
            <Suspense
              fallback={
                <div className="flex justify-center">
                  <Loader2 className="my-24 h-6 w-6 animate-spin" />
                </div>
              }
            >
              <Document
                file={fileBlob}
                onLoadError={() => {
                  toast({
                    title: "Error loading PDF",
                    description: "Please try again later",
                    variant: "destructive",
                  });
                }}
                onLoadSuccess={({ numPages }) => setNumPages(numPages)}
                className="max-h-full"
              >
                {Array.from({ length: numPages }, (_, i) => (
                  <Page
                    key={`page_${i + 1}`}
                    width={width ?? 1}
                    pageNumber={i + 1}
                  />
                ))}
              </Document>
            </Suspense>
          </div>
        </SimpleBar>
      </DialogContent>
    </Dialog>
  );
};

export default PdfFullscreen;
