import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { PricingSection } from "@/components/PricingSection";
import { FAQ } from "@/components/site/faq";
import { Footer } from "@/components/site/footer";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Free: 10 PDFs, 4 MB uploads, 5 pages each. Pro: 50 PDFs, 16 MB uploads, unlimited pages.",
};

export default function PricingPage() {
  return (
    <main className="min-h-screen">
      <Navbar />
      <div className="pt-28 md:pt-32" />
      <PricingSection compact />
      <FAQ />
      <Footer />
    </main>
  );
}
