"use client";

import {
  ArrowRight,
  Brain,
  BrainCircuit,
  ChevronRight,
  Globe,
  GlobeLock,
  MessageCircleQuestion,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { SafeSignUpButton, useSafeUser } from "@/components/auth/ClerkSafe";
import Navbar from "@/components/Navbar";
import { PricingComponent } from "@/components/shared/PricingComponent";
import { TestimonialsSection } from "@/components/testimonials";
import { BentoCard, BentoGrid } from "@/components/ui/bento-grid";
import { buttonVariants } from "@/components/ui/button";
import { GradientText } from "@/components/ui/gradient-text";
import { Footer } from "@/components/ui/large-name-footer";

const features = [
  {
    Icon: MessageCircleQuestion,
    name: "Chat with Any PDF",
    description:
      "Upload academic papers, textbooks, or notes and ask questions in plain English. Get cited, contextual answers in seconds.",
    href: "/dashboard",
    cta: "Open Dashboard",
    background: (
      <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-indigo-500/15 blur-2xl" />
    ),
    className: "",
  },
  {
    Icon: Brain,
    name: "Instant Summaries",
    description:
      "Distill dense chapters, technical papers, and reports into concise summaries via Pinecone semantic retrieval.",
    href: "/dashboard",
    cta: "Try Summaries",
    background: (
      <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-emerald-500/15 blur-2xl" />
    ),
    className: "",
  },
  {
    Icon: Globe,
    name: "100+ Language Support",
    description:
      "Ask questions in your preferred language and get answers synthesized directly from your uploaded document.",
    href: "/dashboard",
    cta: "Start Chatting",
    background: (
      <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-sky-500/15 blur-2xl" />
    ),
    className: "",
  },
  {
    Icon: BrainCircuit,
    name: "Page-Cited RAG Answers",
    description:
      "Vector similarity search retrieves relevant document chunks alongside page numbers so every claim stays grounded.",
    href: "/dashboard",
    cta: "Explore RAG",
    background: (
      <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-violet-500/15 blur-2xl" />
    ),
    className: "",
  },
  {
    Icon: GlobeLock,
    name: "Private & Scoped Storage",
    description:
      "Documents are isolated per authenticated Clerk user ID across PostgreSQL records and Pinecone namespaces.",
    href: "/dashboard",
    cta: "View Security",
    background: (
      <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-amber-500/15 blur-2xl" />
    ),
    className: "",
  },
  {
    Icon: Sparkles,
    name: "Streaming AI Tutoring",
    description:
      "Real-time GPT-4o-mini token streaming breaks down complex formulas and arguments as they generate.",
    href: "/pricing",
    cta: "See Plans",
    background: (
      <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-emerald-400/15 blur-2xl" />
    ),
    className: "",
  },
];

const testimonials = [
  {
    author: {
      name: "Dr. Elena Vance",
      handle: "@elenavance_ml",
      avatar: "",
    },
    text: "Uploading dense ArXiv preprints and querying citations inline beside the PDF cut my literature review time in half.",
  },
  {
    author: {
      name: "Rohan Mehta",
      handle: "@rohan_research",
      avatar: "",
    },
    text: "Clean split-screen reader with real streaming answers grounded in exact document sections. Super crisp workflow.",
  },
  {
    author: {
      name: "Claire Lin",
      handle: "@clairelin_eng",
      avatar: "",
    },
    text: "Instead of skimming 40-page technical specs, I can extract architectural constraints and edge cases in seconds.",
  },
  {
    author: {
      name: "Marcus Brooks",
      handle: "@mbrooks_ai",
      avatar: "",
    },
    text: "Isolated Pinecone namespaces per PDF and instant page jumping inside the viewer make this a joy to study with.",
  },
  {
    author: {
      name: "Ananya Rao",
      handle: "@ananyarao_cs",
      avatar: "",
    },
    text: "Finally a PDF assistant that actually says when context is missing instead of hallucinating answers.",
  },
];

export default function Home() {
  const { isSignedIn } = useSafeUser();

  return (
    <>
      <Navbar />

      <div className="pt-16 flex flex-col items-center justify-center text-center px-4">
        <Link
          href="/dashboard"
          className="mx-auto mt-8 mb-5 hover:bg-background bg-muted group flex w-fit items-center gap-4 rounded-full border border-border p-1 pl-4 shadow-md transition-all duration-300"
        >
          <span className="text-foreground text-sm">
            AI-Powered PDF Intelligence
          </span>
          <span className="block h-4 w-0.5 border-l border-border" />
          <div className="bg-background group-hover:bg-muted size-6 overflow-hidden rounded-full duration-500">
            <div className="flex w-12 -translate-x-1/2 duration-500 ease-in-out group-hover:translate-x-0">
              <span className="flex size-6">
                <ArrowRight className="m-auto size-3" />
              </span>
              <span className="flex size-6">
                <ArrowRight className="m-auto size-3" />
              </span>
            </div>
          </div>
        </Link>

        <h1 className="text-[2.75rem] sm:text-5xl md:text-6xl lg:text-7xl font-semibold tracking-tight text-foreground max-w-4xl mx-auto mt-6 leading-tight mb-6">
          <span className="block">Understand</span>
          <GradientText className="block text-transparent bg-clip-text bg-gradient-to-r from-[#7182ff] via-[#54e7a3] to-[#3cff52] text-[2.75rem] sm:text-5xl md:text-6xl lg:text-7xl font-semibold leading-tight">
            Anything
          </GradientText>
          <span className="block">in Seconds.</span>
        </h1>

        <p className="mt-3 max-w-2xl text-muted-foreground sm:text-lg font-normal leading-relaxed">
          Upload any research paper, textbook, or report and chat directly with its contents using semantic Pinecone retrieval and real-time OpenAI streaming.
        </p>

        <div className="mt-8">
          {!isSignedIn ? (
            <SafeSignUpButton>
              <button
                type="button"
                className={buttonVariants({
                  size: "lg",
                  className:
                    "px-8 py-6 text-lg font-semibold rounded-full bg-gradient-to-r from-[#7182ff] via-[#54e7a3] to-[#3cff52] text-zinc-950 shadow-md transition-all duration-300 hover:scale-[1.03] hover:shadow-xl cursor-pointer",
                })}
              >
                <span className="flex items-center">
                  Try It Free
                  <ArrowRight className="ml-2 h-5 w-5" />
                </span>
              </button>
            </SafeSignUpButton>
          ) : (
            <Link
              href="/dashboard"
              className={buttonVariants({
                size: "lg",
                className:
                  "px-8 py-6 text-lg font-semibold rounded-full bg-gradient-to-r from-[#7182ff] via-[#54e7a3] to-[#3cff52] text-zinc-950 shadow-md transition-all duration-300 hover:scale-[1.03] hover:shadow-xl",
              })}
            >
              <span className="flex items-center">
                Dashboard
                <ArrowRight className="ml-2 h-5 w-5" />
              </span>
            </Link>
          )}
        </div>
      </div>

      <div className="relative isolate">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80"
        >
          <div
            style={{
              clipPath:
                "polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)",
            }}
            className="relative left-[calc(50%-13rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-[#FF80B5] to-[#9089FC] opacity-25 sm:left-[calc(50%-36rem)] sm:w-[72.1875rem]"
          />
        </div>
        <div className="mx-auto max-w-6xl px-6 lg:px-8">
          <div className="mt-10 flow-root sm:mt-12">
            <div className="-m-2 rounded-xl bg-muted/20 p-2 ring-1 ring-border lg:-m-4 lg:rounded-2xl lg:p-4">
              <Image
                src="/thumbnail.jpeg"
                width={1693}
                height={868}
                quality={100}
                alt="InsightAI document viewer and chat interface preview"
                className="rounded-lg bg-card p-2 sm:p-4 shadow-2xl ring-1 ring-border"
              />
            </div>
          </div>
        </div>
      </div>

      <section className="bg-background pb-16 pt-16 md:pb-24">
        <div className="group relative m-auto max-w-5xl px-6">
          <div className="mx-auto mt-8 grid max-w-2xl grid-cols-4 gap-x-12 gap-y-8 sm:gap-x-16 sm:gap-y-12 items-center">
            <Image className="mx-auto h-5 w-fit opacity-80" src="/logos/mit.svg" alt="MIT logo" width={100} height={40} />
            <Image className="mx-auto h-6 w-fit opacity-80" src="/logos/deepmind.svg" alt="Google DeepMind logo" width={100} height={40} />
            <Image className="mx-auto h-6 w-fit dark:invert opacity-80" src="/logos/openai.svg" alt="OpenAI logo" width={100} height={40} />
            <Image className="mx-auto h-5 w-fit opacity-80" src="/logos/meta.svg" alt="Meta logo" width={100} height={40} />
            <Image className="mx-auto h-7 w-fit opacity-80" src="/logos/stanford.svg" alt="Stanford University logo" width={100} height={40} />
            <Image className="mx-auto h-8 w-fit opacity-80" src="/logos/microsoft.svg" alt="Microsoft logo" width={100} height={40} />
            <Image className="mx-auto h-8 w-fit opacity-80" src="/logos/nvidia.svg" alt="Nvidia logo" width={100} height={40} />
            <Image className="mx-auto h-7 w-fit dark:invert opacity-80" src="/logos/harvard.svg" alt="Harvard University logo" width={100} height={40} />
          </div>
        </div>
      </section>

      <section id="features" className="scroll-mt-24 px-4">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-4xl sm:text-5xl font-bold text-foreground tracking-tight">
            <span className="block">Your</span>
            <GradientText>AI-Powered</GradientText>
            <span className="block">Study &amp; Research Assistant.</span>
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Whether you&apos;re breaking down dense theories or skimming research papers, InsightAI accelerates synthesis without leaving the document.
          </p>
        </div>

        <div className="mx-auto mb-20 mt-10 max-w-5xl sm:mt-12">
          <BentoGrid>
            {features.map((feature) => (
              <BentoCard key={feature.name} {...feature} />
            ))}
          </BentoGrid>
        </div>
      </section>

      <section id="steps" className="mt-16 mb-24 px-6 lg:px-8 scroll-mt-24">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-4xl sm:text-5xl font-bold text-foreground tracking-tight">
            Get Started in <GradientText>3 Simple Steps</GradientText>
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Upload your PDFs and start chatting. Fast, citation-grounded, and isolated per account.
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto">
          {[
            {
              step: "Step 1",
              title: "Create your free account",
              description: (
                <>
                  Start free or scale up with{" "}
                  <Link href="/pricing" className="text-primary underline underline-offset-4">
                    Pro billing
                  </Link>
                  .
                </>
              ),
            },
            {
              step: "Step 2",
              title: "Upload your PDF",
              description: "PDFs are parsed cleanly and indexed into isolated Pinecone vector namespaces.",
            },
            {
              step: "Step 3",
              title: "Ask & stream answers",
              description: "Query concepts, equations, or sections with real-time Markdown responses.",
            },
          ].map(({ step, title, description }) => (
            <div
              key={step}
              className="relative rounded-2xl border border-border bg-muted/30 p-6 backdrop-blur-xl transition-shadow hover:shadow-lg"
            >
              <div className="mb-2 text-sm font-semibold text-primary">{step}</div>
              <h3 className="text-xl font-semibold text-foreground">{title}</h3>
              <p className="mt-2 text-muted-foreground text-sm leading-relaxed">{description}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 max-w-6xl mx-auto">
          <div className="-m-2 rounded-xl bg-muted/20 p-2 ring-1 ring-border lg:-m-4 lg:rounded-2xl lg:p-4">
            <Image
              src="/file-upload-preview.jpeg"
              width={1693}
              height={868}
              quality={100}
              alt="InsightAI PDF upload dropzone preview"
              className="rounded-lg bg-card p-2 sm:p-4 shadow-2xl ring-1 ring-border"
            />
          </div>
        </div>
      </section>

      <PricingComponent />

      <section className="mt-24 mb-16 px-4">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-4xl sm:text-5xl font-bold text-foreground tracking-tight">
            Ready to get started?
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Upload your first research paper and turn static pages into an interactive knowledge base.
          </p>
          <div className="mt-8">
            <Link
              href="/dashboard"
              className={buttonVariants({
                size: "lg",
                className:
                  "px-8 py-6 text-lg font-semibold rounded-full bg-gradient-to-r from-[#7182ff] via-[#54e7a3] to-[#3cff52] text-zinc-950 shadow-md transition-all duration-300 hover:scale-[1.03] hover:shadow-xl",
              })}
            >
              <span className="flex items-center">
                Open Workspace
                <ChevronRight className="ml-2 h-5 w-5" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      <TestimonialsSection
        title="Built for Students & Researchers"
        description="Designed for fast literature review, technical specs analysis, and interactive exam preparation."
        testimonials={testimonials}
      />

      <Footer />
    </>
  );
}
