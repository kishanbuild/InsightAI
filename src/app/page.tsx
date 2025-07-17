"use client";

import { ArrowRight, BrainCircuit, ChevronRight, MessageCircleQuestion, Brain, Globe, GlobeLock, Sparkles } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { GradientText } from "@/components/ui/gradient-text";
import { buttonVariants } from "@/components/ui/button";
import { BentoCard, BentoGrid } from "@/components/ui/bento-grid";
import { Footer } from "@/components/ui/large-name-footer";
import { TestimonialsSection } from "@/components/testimonials";
import Navbar from "@/components/Navbar";
import { PricingComponent } from "@/components/shared/PricingComponent";
import { SignUpButton,useUser, UserButton } from '@clerk/nextjs';
import { Button } from '@/components/ui/button'



const features = [
  {
    Icon: MessageCircleQuestion,
    name: "Chat with Any PDF",
    description:
      "Upload academic papers, textbooks, or notes and ask questions in plain English. No more skimming — just ask and get clear answers.",
    href: "/",
    cta: "Learn more",
    background: <Image src="/file-upload-preview.jpeg" alt="Feature background" className="absolute -right-20 -top-20 opacity-60" width={200} height={200} />,
    className: "lg:row-start-1 lg:row-end-4 lg:col-start-2 lg:col-end-3",
  },
  {
    Icon: Brain,
    name: "Instant Summaries",
    description:
      "Get concise, accurate summaries of long chapters, research papers, or articles. Perfect for revision or literature review.",
    href: "/",
    cta: "Learn more",
    background: <Image src="/file-upload-preview.jpeg" alt="Feature background" className="absolute -right-20 -top-20 opacity-60" width={200} height={200} />,
    className: "lg:col-start-1 lg:col-end-2 lg:row-start-1 lg:row-end-3",
  },
  {
    Icon: Globe,
    name: "100+ Language Support",
    description:
      "Study or research in your preferred language. Ask questions and get answers in English, Hindi, Spanish, French — and many more.",
    href: "/",
    cta: "Learn more",
    background: <Image src="/file-upload-preview.jpeg" alt="Feature background" className="absolute -right-20 -top-20 opacity-60" width={200} height={200} />,
    className: "lg:col-start-1 lg:col-end-2 lg:row-start-3 lg:row-end-4",
  },
  {
    Icon: BrainCircuit,
    name: "Citation-Ready Answers",
    description:
      "Every answer comes with page references and document context — perfect for academic writing and referencing.",
    href: "/",
    cta: "Learn more",
    background: <Image src="/file-upload-preview.jpeg" alt="Feature background" className="absolute -right-20 -top-20 opacity-60" width={200} height={200} />,
    className: "lg:col-start-3 lg:col-end-3 lg:row-start-1 lg:row-end-2",
  },
  {
    Icon: GlobeLock,
    name: "Private & Secure",
    description:
      "Your uploaded PDFs are safe. We use industry-grade encryption, and nothing is stored without your permission.",
    href: "/",
    cta: "Learn more",
    background: <Image src="/file-upload-preview.jpeg" alt="Feature background" className="absolute -right-20 -top-20 opacity-60" width={200} height={200} />,
    className: "lg:col-start-3 lg:col-end-3 lg:row-start-2 lg:row-end-3",
  },
  {
    Icon: Sparkles,
    name: "Concept Breakdown",
    description:
      "Struggling with complex theories? Ask the AI to explain concepts in simpler terms — just like a tutor would.",
    href: "/",
    cta: "Learn more",
    background: <Image src="/file-upload-preview.jpeg" alt="Feature background" className="absolute -right-20 -top-20 opacity-60" width={200} height={200} />,
    className: "lg:col-start-3 lg:col-end-3 lg:row-start-3 lg:row-end-4",
  }
];


const testimonials = [
  {
    author: {
      name: "Geoffrey Hinton",
      handle: "@geoffreyhinton",
      avatar: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Geoffrey_Hinton_2014.jpg/440px-Geoffrey_Hinton_2014.jpg"
    },
    text: "This tool represents the next step in human-AI interaction — enabling deeper understanding through conversation, not just search.",
    href: "https://twitter.com/geoffreyhinton"
  },
  {
    author: {
      name: "Sam Altman",
      handle: "@sama",
      avatar: "https://pbs.twimg.com/profile_images/1641276115399124993/4rRHu8rE_400x400.jpg"
    },
    text: "This is the kind of AI product that scales knowledge — putting the power of LLMs directly in users’ hands for real academic impact.",
    href: "https://twitter.com/sama"
  },
  {
    author: {
      name: "Yann LeCun",
      handle: "@ylecun",
      avatar: "https://upload.wikimedia.org/wikipedia/commons/0/0b/Yann_LeCun%2C_2019.jpg"
    },
    text: "An impressive demonstration of how large language models can enhance comprehension of dense, academic material.",
    href: "https://twitter.com/ylecun"
  },
  {
    author: {
      name: "Dario Amodei",
      handle: "@darioamodei",
      avatar: "https://upload.wikimedia.org/wikipedia/commons/d/d1/Dario_Amodei_2023.png"
    },
    text: "A strong example of alignment in practice — helpful, safe, and grounded in real-world utility.",
    href: "https://twitter.com/darioamodei"
  },
  {
    author: {
      name: "Yoshua Bengio",
      handle: "@yoshuabengio",
      avatar: "https://upload.wikimedia.org/wikipedia/commons/8/83/Yoshua_Bengio_-_2016.jpg"
    },
    text: "I believe tools like this will democratize access to research — turning static papers into interactive learning experiences.",
    href: "https://twitter.com/yoshuabengio"
  },
  {
    author: {
      name: "Arthur Mensch",
      handle: "@arthurmensch",
      avatar: "https://pbs.twimg.com/profile_images/1732842083231797248/DXTF38YV_400x400.jpg"
    },
    text: "Making technical papers and knowledge accessible through chat is a huge step toward true AI augmentation.",
    href: "https://twitter.com/arthurmensch"
  }, {
    author: {
      name: "Andrew Ng",
      handle: "@AndrewYNg",
      avatar: "https://upload.wikimedia.org/wikipedia/commons/5/5b/Andrew_Ng.jpg"
    },
    text: "This is exactly the kind of AI application I love — practical, educational, and massively impactful for students and researchers alike.",
    href: "https://twitter.com/AndrewYNg"
  },
  {
    author: {
      name: "Aravind Srinivas",
      handle: "@AravSrinivas",
      avatar: "https://pbs.twimg.com/profile_images/1778583932792635392/xqUG6w_q_400x400.jpg"
    },
    text: "Love seeing this. Clean interface, high-quality answers, and built for exactly the right use case: learning faster.",
    href: "https://twitter.com/AravSrinivas"
  },
  {
    author: {
      name: "Andrej Karpathy",
      handle: "@karpathy",
      avatar: "https://pbs.twimg.com/profile_images/1498744774981707777/yUtHjaJr_400x400.jpg"
    },
    text: "Super cool app. Feels like you’re chatting with the paper’s author. Great for breaking down complex concepts fast.",
    href: "https://twitter.com/karpathy"
  },
  {
    author: {
      name: "Alexandr Wang",
      handle: "@alexandr_wang",
      avatar: "https://pbs.twimg.com/profile_images/1614774484712108033/9cUk4n5l_400x400.jpg"
    },
    text: "This app is what AI should be about — giving users superpowers to extract knowledge from unstructured data.",
    href: "https://twitter.com/alexandr_wang"
  }
]


export default function Home() {
  const { isSignedIn } = useUser()
  return (
    <>
      <Navbar />

      <div className="pt-20 flex flex-col items-center justify-center text-center">
        <div className="mx-auto mt-20 mb-6 hover:bg-background dark:hover:border-t-border bg-muted group flex w-fit items-center gap-4 rounded-full border p-1 pl-4 shadow-md shadow-black/5 transition-all duration-300 dark:border-t-white/5 dark:shadow-zinc-950">
          <span className="text-foreground text-sm">AI-Powered Research Assistant</span>
          <span className="dark:border-background block h-4 w-0.5 border-l bg-white dark:bg-zinc-700"></span>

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
        </div>


        <h1 className="text-[2.75rem] sm:text-5xl md:text-6xl lg:text-7xl font-semibold tracking-tight text-black dark:text-white max-w-4xl mx-auto mt-10 leading-tight mb-6">
          <span className="block">Understand</span>
          <GradientText
            className="block text-transparent bg-clip-text bg-gradient-to-r from-[#7182ff] via-[#54e7a3] to-[#3cff52] text-[2.75rem] sm:text-5xl md:text-6xl lg:text-7xl font-semibold leading-tight"
          >
            Anything
          </GradientText>
          <span className="block">in Seconds.</span>
        </h1>
        <p className="mt-3 max-w-2xl text-gray-600 dark:text-gray-300 sm:text-lg font-normal leading-relaxed">
          Upload your PDF and ask anything — from complex research papers to textbooks.
          Our AI answers your questions, summarizes content, and helps you learn faster. It&apos;s fast, easy, and secure.
        </p>
        {!isSignedIn ? (
                  <>
                    <SignUpButton>
        <Link href="/dashboard">
          <GradientText
            asBackground
            className={buttonVariants({
              size: "lg",
              className: `
        mt-15 px-8 py-3 text-lg font-semibold rounded-3xl 
        text-white shadow-md transition-all duration-300 ease-in-out
        hover:scale-[1.03] hover:shadow-xl hover:brightness-110 active:scale-[0.98]
      `})}
          >
            <span className="flex items-center">
              Try It Free
              <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform duration-300" />
            </span>
          </GradientText>
        </Link>
        </SignUpButton>
                  </>
                ) : (
                  <>
                  <Link href="/dashboard">
          <GradientText
            asBackground
            className={buttonVariants({
              size: "lg",
              className: `
        mt-15 px-8 py-3 text-lg font-semibold rounded-3xl 
        text-white shadow-md transition-all duration-300 ease-in-out
        hover:scale-[1.03] hover:shadow-xl hover:brightness-110 active:scale-[0.98]
      `})}
          >
            <span className="flex items-center">
              Dashboard 
              <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform duration-300" />
            </span>
          </GradientText>
        </Link>
                  </>
                )}
      </div >


      <div>
        <div className="relative isolate">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80"
          >
            <div
              style={{
                clipPath:
                  'polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)',
              }}
              className="relative left-[calc(50%-13rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-[#FF80B5] to-[#9089FC] opacity-30 sm:left-[calc(50%-36rem)] sm:w-[72.1875rem]"
            />
          </div>
          <div className="mx-auto max-w-6xl px-6 lg:px-8">
            <div className="mt-16 flow-root sm:mt-24">
              <div className="-m-2 rounded-xl bg-muted/10 p-2 ring-1 ring-border lg:-m-4 lg:rounded-2xl lg:p-4">
                <Image
                  src="/thumbnail.jpeg"
                  width={1693}
                  height={868}
                  quality={100}
                  alt="product preview"
                  className="rounded-md bg-white p-2 sm:p-8 md:p-20 shadow-2xl ring-1 ring-border"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="bg-background pb-16 pt-16 md:pb-32">
        <div className="group relative m-auto max-w-5xl px-6">
          <div className="absolute inset-0 z-10 flex scale-95 items-center justify-center opacity-0 duration-500 group-hover:scale-100 group-hover:opacity-100">
            <Link
              href="/"
              className="block text-sm duration-150 hover:opacity-75">
              <span> Meet Our Customers</span>

              <ChevronRight className="ml-1 inline-block size-3" />
            </Link>
          </div>
          <div className="group-hover:blur-xs mx-auto mt-12 grid max-w-2xl grid-cols-4 gap-x-12 gap-y-8 transition-all duration-500 group-hover:opacity-50 sm:gap-x-16 sm:gap-y-14">
            <div className="flex">
              <Image
                className="mx-auto h-5 w-fit"
                src="https://upload.wikimedia.org/wikipedia/commons/0/0c/MIT_logo.svg"
                alt="MIT logo"
                width={100}
                height={40}
              />
            </div>

            <div className="flex">
              <Image
                className="mx-auto h-6 w-fit"
                src="https://upload.wikimedia.org/wikipedia/commons/6/6a/DeepMind_new_logo.svg"
                alt="Google DeepMind logo"
                width={100}
                height={40}
              />
            </div>
            <div className="flex">
              <Image
                className="mx-auto h-6 w-fit dark:invert"
                src="https://html.tailus.io/blocks/customers/openai.svg"
                alt="OpenAI logo"
                width={100}
                height={40}
              />
            </div>
            <div className="flex">
              <Image
                className="mx-auto h-5 w-fit"
                src="https://upload.wikimedia.org/wikipedia/commons/7/7b/Meta_Platforms_Inc._logo.svg"
                alt="Meta logo"
                width={100}
                height={40}
              />
            </div>
            <div className="flex">
              <Image
                className="mx-auto h-7 w-fit"
                src="https://upload.wikimedia.org/wikipedia/commons/6/68/Stanford_logo.png"
                alt="Stanford University logo"
                width={100}
                height={40}
              />
            </div>
            <div className="flex">
              <Image
                className="mx-auto h-8 w-fit"
                src="https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg"
                alt="Microsoft logo"
                width={100}
                height={40}
              />
            </div>
            <div className="flex">
              <Image
                className="mx-auto h-8 w-fit"
                src="https://upload.wikimedia.org/wikipedia/sco/2/21/Nvidia_logo.svg"
                alt="Nvidia logo"
                width={100}
                height={40}
              />
            </div>
            <div className="flex">
              <Image
                className="mx-auto h-7 w-fit dark:invert"
                src="https://upload.wikimedia.org/wikipedia/commons/7/70/Harvard_University_logo.svg"
                alt="Harvard University logo"
                width={100}
                height={40}
              />
            </div>
          </div>
        </div>
      </section>



      <div className="mx-auto max-w-3xl text-center">
      <h2 className="text-4xl sm:text-5xl font-bold text-foreground tracking-tight">
        <span className="block">Your</span>
          <GradientText>
            AI-Powered
          </GradientText>
          <span className="block">Study & Research Assistant.</span>
      </h2>
      <p className="mt-4 text-lg text-muted-foreground">
        Whether you&apos;re breaking down complex theories or skimming academic papers, our smart features help you learn 10x faster.
      </p>
      </div>


      <div className="mx-auto mb-32 mt-8 max-w-5xl sm:mt-16">
        <BentoGrid className="lg:grid-rows-3">
          {features.map((feature) => (
            <BentoCard key={feature.name} {...feature} />
          ))}
        </BentoGrid>
      </div>

      <section className="mt-32 sm:mt-56 mb-32 px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-4xl sm:text-5xl font-bold text-foreground tracking-tight">
            Get Started in <GradientText>3 Simple Steps</GradientText>
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Upload your PDFs and start chatting. It&apos;s fast, easy, and secure.
          </p>
        </div>

        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto">
          {[
            {
              step: "Step 1",
              title: "Create your free account",
              description: (
                <>
                  Get started instantly with a free plan, or explore more with our{" "}
                  <Link href="/pricing" className="text-primary underline underline-offset-4">
                    Pro plan
                  </Link>.
                </>
              ),
            },
            {
              step: "Step 2",
              title: "Upload your PDF file",
              description: "We'll process your document and prepare it for real-time chat.",
            },
            {
              step: "Step 3",
              title: "Ask anything, get instant answers",
              description: "Just like chatting with ChatGPT — but it's trained on your PDF.",
            },
          ].map(({ step, title, description }, index) => (
            <div
              key={index}
              className="relative rounded-2xl border border-border bg-muted/30 p-6 backdrop-blur-xl transition-shadow hover:shadow-xl"
            >
              <div className="mb-2 text-sm font-semibold text-primary">{step}</div>
              <h3 className="text-xl font-semibold text-foreground">{title}</h3>
              <p className="mt-2 text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>

        <div className="mt-20 max-w-6xl mx-auto">
          <div className="-m-2 rounded-xl bg-muted/10 p-2 ring-1 ring-border lg:-m-4 lg:rounded-2xl lg:p-4">
            <Image
              src="/file-upload-preview.jpeg"
              width={1693}
              height={868}
              quality={100}
              alt="Product preview"
              className="rounded-md bg-white p-2 sm:p-8 md:p-20 shadow-2xl ring-1 ring-border"
            />
          </div>
        </div>
      </section>

      {/* Pricing Section */}

      <PricingComponent />

      <section className="mt-32 mb-20">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-4xl sm:text-5xl font-bold text-foreground tracking-tight">
            Ready to get started?
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Join thousands of learners accelerating their understanding with AI.
          </p>
          <Link href="/dashboard">
            <GradientText
            asBackground
            className={buttonVariants({
              size: "lg",
              className: `
        mt-15 px-8 py-3 text-lg font-semibold rounded-3xl 
        text-white shadow-md transition-all duration-300 ease-in-out
        hover:scale-[1.03] hover:shadow-xl hover:brightness-110 active:scale-[0.98]
      `,
            })}
          >
            <span className="flex items-center">
              Try It Free
              <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform duration-300" />
            </span>
          </GradientText>
  </Link>
  </div>
</section>


      <TestimonialsSection
        title="Trusted by Researchers Worldwide"
        description="Join thousands of researchers & students who are already creating the future with our AI platform"
        testimonials={testimonials}
      />
      <div className="block">
        <Footer />
      </div>
    </>
  );
}
