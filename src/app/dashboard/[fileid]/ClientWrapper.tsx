"use client";

import dynamic from "next/dynamic";

const PdfRenderer = dynamic(() => import("@/components/PdfRenderer"));

export default function ClientWrapper({ fileUrl }: { fileUrl: string }) {
  return <PdfRenderer url={fileUrl} />;
}
