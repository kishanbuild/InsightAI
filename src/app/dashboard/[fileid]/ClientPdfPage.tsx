'use client';

import dynamic from "next/dynamic";
import ChatWrapper from '@/components/chat/ChatWrapper';

// Use the PDF renderer component
const PdfRenderer = dynamic(() => import('@/components/PdfRenderer'), { 
  ssr: false,
  loading: () => (
    <div className="flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      <span className="ml-2">Loading PDF renderer...</span>
    </div>
  )
});

export default function ClientPdfPage({ file }: { file: { id: string; url: string } }) {
  return (
    <div className="flex-1 justify-between flex flex-col h-[calc(100vh-3.5rem)]">
      <div className="mx-auto w-full max-w-8xl grow lg:flex xl:px-2">
        <div className="flex-1 xl:flex">
          <div className="px-4 py-6 sm:px-6 lg:pl-8 xl:flex-1 xl:pl-6">
            <PdfRenderer fileUrl={file.url} className="max-h-[calc(100vh-6rem)] overflow-auto" />
          </div>
        </div>
        <div className="shrink-0 flex-[0.75] border-t border-gray-200 lg:w-96 lg:border-l lg:border-t-0">
          <ChatWrapper fileId={file.id} />
        </div>
      </div>
    </div>
  );
}