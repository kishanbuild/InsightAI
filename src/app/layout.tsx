import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import Providers from "../components/Providers";
import { cn } from "@/lib/utils";
import "react-loading-skeleton/dist/skeleton.css";
import { ThemeProvider } from 'next-themes';


const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: 'InsightAI - the SaaS for Research',
  description: 'Understand Any PDF Instantly – AI Study Assistant for Researchers',
  icons: '/favicon.ico'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <ClerkProvider>
        <Providers>
          <body
            className={cn(
              "min-h-screen font-sans antialiased grainy",
              geistSans.variable,
              geistMono.variable
            )}
          ><ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            {children}
            </ThemeProvider>
          </body>
        </Providers>
      </ClerkProvider>
    </html>
  );
}

