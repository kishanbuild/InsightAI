"use client";

import Hero from "@/components/Hero";
import Navbar from "@/components/Navbar";
import { PricingComponent } from "@/components/shared/PricingComponent";
import { Footer } from "@/components/ui/large-name-footer";

export default function PricingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Hero className="mb-12 mt-28 max-w-5xl text-center">
          <div className="mx-auto mb-10 sm:max-w-lg">
            <h1 className="text-5xl font-bold sm:text-6xl text-foreground">
              Pricing
            </h1>
            <p className="mt-5 text-muted-foreground sm:text-lg">
              Whether you&apos;re working solo or leading a lab — start free and scale cleanly when you need unlimited pages.
            </p>
          </div>

          <PricingComponent showHeader={false} className="py-0" />
        </Hero>
      </main>
      <Footer />
    </div>
  );
}
