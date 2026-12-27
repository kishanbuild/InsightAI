import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import { Providers } from "@/components/providers";
import { ClerkSafe } from "@/components/clerk-safe";
import { Toaster } from "sonner";
import "./globals.css";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://insightai.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "InsightAI — Ask the document. Keep the evidence.",
    template: "%s · InsightAI",
  },
  description:
    "Citation-grounded PDF intelligence. Interrogate dense papers, contracts, and manuals alongside an AI that cites the exact page—isolated per document and streamed in real time.",
  keywords: [
    "InsightAI",
    "PDF RAG",
    "AI PDF chat",
    "citation-grounded AI",
    "Pinecone",
    "OpenAI",
    "Next.js",
    "Drizzle ORM",
  ],
  authors: [{ name: "Kishan Patel", url: "https://github.com/kishanbuild/" }],
  creator: "kishanbuild",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: appUrl,
    siteName: "InsightAI",
    title: "InsightAI — Ask the document. Keep the evidence.",
    description:
      "InsightAI turns dense PDFs into cited, searchable conversations—so you can move from question to proof without losing the page.",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "InsightAI — Ask the document. Keep the evidence." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "InsightAI — Ask the document. Keep the evidence.",
    description:
      "Citation-grounded PDF intelligence with isolated Pinecone namespaces, real-time streaming, and split-pane viewing.",
    creator: "@kishanbuild",
    images: ["/og-image.png"],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf9f6" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${GeistSans.variable} ${GeistMono.variable} min-h-screen bg-background text-foreground antialiased`}>
        <ClerkSafe>
          <Providers>
            {children}
            <Toaster
              position="bottom-right"
              toastOptions={{
                className: "!bg-popover !text-popover-foreground !border-border !shadow-[var(--shadow-pop)] !rounded-xl !font-sans",
              }}
            />
          </Providers>
        </ClerkSafe>
      </body>
    </html>
  );
}
