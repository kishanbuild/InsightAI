"use client";

import dynamic from "next/dynamic";
import ChatWrapper from "@/components/chat/ChatWrapper";
import Navbar from "@/components/Navbar";

const PdfRenderer = dynamic(() => import("@/components/PdfRenderer"), {
  ssr: false,
  loading: () => (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      <span className="ml-2 text-sm text-muted-foreground">
        Loading PDF renderer...
      </span>
    </div>
  ),
});

export default function ClientPdfPage({
  file,
}: {
  file: { id: string; url: string };
}) {
  return (
    <div className="h-screen overflow-hidden flex flex-col bg-background">
      <div className="fixed top-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-md border-b border-border">
        <Navbar />
      </div>

      <div className="flex flex-col md:flex-row flex-1 w-full overflow-hidden pt-16">
        <div className="w-full md:w-1/2 h-1/2 md:h-full overflow-hidden border-b md:border-b-0 md:border-r border-border">
          <div className="h-full overflow-auto px-4 py-4">
            <PdfRenderer fileUrl={file.url} />
          </div>
        </div>

        <div className="w-full md:w-1/2 h-1/2 md:h-full overflow-hidden">
          <div className="h-full overflow-auto px-4 py-4">
            <ChatWrapper fileId={file.id} />
          </div>
        </div>
      </div>
    </div>
  );
}
