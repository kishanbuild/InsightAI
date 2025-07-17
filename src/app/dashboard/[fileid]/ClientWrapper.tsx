"use client";

import dynamic from "next/dynamic";
import { useState, useEffect } from "react";

const PdfRenderer = dynamic(() => import("@/components/PdfRenderer"), {
  ssr: false,
});

export default function ClientWrapper({ fileUrl }: { fileUrl: string }) {
  const [pdfUrl, setPdfUrl] = useState<string>(fileUrl);

  useEffect(() => {
    if (!fileUrl.startsWith('http')) {
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
      setPdfUrl(`${baseUrl}${fileUrl}`);
    }
  }, [fileUrl]);

  return <PdfRenderer url={pdfUrl} />;
}
