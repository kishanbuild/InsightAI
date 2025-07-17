"use client";

import Hero from "@/components/Hero";
import { PricingComponent } from "@/components/shared/PricingComponent";

export default function PricingPage() {
  return (
    <Hero className="mb-8 mt-24 max-w-5xl text-center">
      <div className="mx-auto mb-10 sm:max-w-lg">
        <h1 className="text-6xl font-bold sm:text-7xl text-gray-900 dark:text-gray-100">Pricing</h1>
        <p className="mt-5 text-gray-600 dark:text-gray-400 sm:text-lg">
          Whether you&apos;re working solo or leading a lab &mdash; our pricing scales with your needs. Flexible plans, transparent terms, and priority support when you need it.
        </p>
      </div>

      <PricingComponent 
        showHeader={false}
        className="py-0"
      />
    </Hero>
  );
}
