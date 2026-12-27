import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/landing/Hero";
import { CapabilitiesBento } from "@/components/landing/CapabilitiesBento";
import { WorkflowStepper } from "@/components/landing/WorkflowStepper";
import { PricingSection } from "@/components/PricingSection";
import { FAQ } from "@/components/site/faq";
import { Footer } from "@/components/site/footer";

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-x-clip">
      <Navbar />
      <Hero />
      <CapabilitiesBento />
      <WorkflowStepper />
      <PricingSection />
      <FAQ />
      <Footer />
    </main>
  );
}
