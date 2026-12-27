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

export const metadata: Metadata = {
  title: {
    default: "InsightAI — Ask any PDF. Verify every sentence.",
    template: "%s · InsightAI",
  },
  description:
    "Read papers, contracts, and manuals alongside an AI that cites the exact page. Isolated per document, streamed in real time.",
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
