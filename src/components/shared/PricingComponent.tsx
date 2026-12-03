"use client";

import { trpc } from "@/app/trpc/client";
import { SafeSignInButton, useSafeUser } from "@/components/auth/ClerkSafe";
import { Button, buttonVariants } from "@/components/ui/button";
import { GradientText } from "@/components/ui/gradient-text";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { PLANS } from "@/config/stripe";
import { useMediaQuery } from "@/hook/use-meida-query";
import { cn } from "@/lib/utils";
import NumberFlow from "@number-flow/react";
import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import { ArrowRight, Check, Loader2, Star } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

interface PricingComponentProps {
  showHeader?: boolean;
  title?: string;
  description?: string;
  className?: string;
}

export function PricingComponent({
  showHeader = true,
  title = "Built for Students, Researchers & Teams",
  description = "Whether you're working solo or leading a lab — start free and upgrade when you need unlimited PDF pages and higher quotas.",
  className = "",
}: PricingComponentProps) {
  const { isSignedIn } = useSafeUser();
  const [isMonthly, setIsMonthly] = useState(true);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const switchRef = useRef<HTMLButtonElement>(null);
  const { toast } = useToast();

  const { mutate: createStripeSession, status } =
    trpc.createStripeSession.useMutation({
      onSuccess: ({ url }) => {
        if (url) window.location.href = url;
      },
      onError: (err) => {
        toast({
          title: "Checkout unavailable",
          description: err.message || "Unable to open Stripe billing right now.",
          variant: "destructive",
        });
      },
    });

  const handleToggle = (checked: boolean) => {
    setIsMonthly(!checked);
    if (checked && switchRef.current) {
      const rect = switchRef.current.getBoundingClientRect();
      confetti({
        particleCount: 45,
        spread: 60,
        origin: {
          x: (rect.left + rect.width / 2) / window.innerWidth,
          y: (rect.top + rect.height / 2) / window.innerHeight,
        },
      });
    }
  };

  const pricingItems = [
    {
      name: "Free",
      price: "0",
      yearlyPrice: "0",
      period: "month",
      buttonText: isSignedIn ? "Open Dashboard" : "Get Started Free",
      href: isSignedIn ? "/dashboard" : null,
      isPopular: false,
      description: "Get started with essential PDF chat & summaries.",
      features: PLANS.find((p) => p.slug === "free")?.features || [],
    },
    {
      name: "Pro",
      price: String(
        ((PLANS.find((p) => p.slug === "pro")?.price.amount as number) || 1900) /
          100
      ),
      yearlyPrice: "15",
      period: "month",
      buttonText: isSignedIn ? "Upgrade to Pro" : "Get Started",
      href: null,
      isPopular: true,
      description: "Unlimited pages per PDF and higher document capacity.",
      features: PLANS.find((p) => p.slug === "pro")?.features || [],
    },
    {
      name: "Enterprise",
      price: "Custom",
      yearlyPrice: "Custom",
      period: "month",
      buttonText: "Contact Sales",
      href: "mailto:hi@thekishan.dev",
      isPopular: false,
      description: "Tailored limits and dedicated support for research teams.",
      features: PLANS.find((p) => p.slug === "enterprise")?.features || [],
    },
  ];

  return (
    <div className={cn("py-20 bg-background", className)}>
      <div className="mx-auto max-w-7xl px-6">
        {showHeader && (
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-4xl font-bold tracking-tight sm:text-5xl text-foreground">
              {title}
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              {description}
            </p>
          </div>
        )}

        <div className="flex justify-center items-center mb-10 gap-3">
          <Label className="inline-flex items-center cursor-pointer">
            <Switch
              ref={switchRef}
              checked={!isMonthly}
              onCheckedChange={handleToggle}
              aria-label="Toggle annual billing"
            />
          </Label>
          <span className="font-semibold text-sm sm:text-base text-foreground">
            Annual billing{" "}
            <span className="text-primary">(Save $48/year)</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {pricingItems.map((plan, index) => (
            <motion.div
              key={plan.name}
              initial={{ y: 30, opacity: 0 }}
              whileInView={isDesktop ? { y: 0, opacity: 1 } : { y: 0, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: index * 0.08 }}
              className={cn(
                "rounded-2xl text-center flex flex-col relative transition-transform hover:scale-[1.01]",
                plan.isPopular
                  ? "p-[2px] shadow-lg"
                  : "border border-border bg-card p-6"
              )}
            >
              {plan.isPopular && (
                <GradientText
                  asBackground
                  className="absolute inset-0 rounded-2xl"
                />
              )}
              {plan.isPopular && (
                <div className="absolute top-0 right-0 bg-background/85 backdrop-blur-sm py-0.5 px-2.5 rounded-bl-xl rounded-tr-xl flex items-center z-20 border-b border-l border-border">
                  <Star className="text-amber-500 h-3.5 w-3.5 fill-current" />
                  <span className="ml-1 text-foreground text-xs font-semibold">
                    Popular
                  </span>
                </div>
              )}

              <div
                className={cn(
                  "flex-1 flex flex-col relative z-10",
                  plan.isPopular ? "bg-card rounded-2xl p-6" : ""
                )}
              >
                <p className="text-base font-semibold text-muted-foreground">
                  {plan.name}
                </p>
                <div className="mt-5 flex items-center justify-center gap-x-2">
                  <span className="text-5xl font-bold tracking-tight text-foreground">
                    {plan.price === "Custom" ? (
                      plan.price
                    ) : (
                      <NumberFlow
                        value={
                          isMonthly
                            ? Number(plan.price)
                            : Number(plan.yearlyPrice)
                        }
                        format={{
                          style: "currency",
                          currency: "USD",
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 0,
                        }}
                        formatter={(value: number) => `$${value}`}
                        transformTiming={{ duration: 400, easing: "ease-out" }}
                        willChange
                        className="tabular-nums"
                      />
                    )}
                  </span>
                  {plan.price !== "Custom" && (
                    <span className="text-sm font-semibold text-muted-foreground">
                      / {plan.period}
                    </span>
                  )}
                </div>
                <p className="text-xs leading-5 text-muted-foreground mt-1">
                  {plan.price === "Custom"
                    ? "tailored volume agreement"
                    : isMonthly
                    ? "billed monthly"
                    : plan.name === "Pro"
                    ? "billed annually ($180/year)"
                    : "always free"}
                </p>

                <ul className="mt-6 gap-2.5 flex flex-col flex-1 text-sm text-foreground">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                      <span className="text-left">{feature}</span>
                    </li>
                  ))}
                </ul>

                <hr className="w-full my-5 border-border" />

                {plan.name === "Pro" && isSignedIn ? (
                  <button
                    type="button"
                    onClick={() =>
                      createStripeSession({ isYearly: !isMonthly })
                    }
                    disabled={status === "pending"}
                    className={buttonVariants({
                      size: "lg",
                      className:
                        "w-full rounded-full bg-gradient-to-r from-[#7182ff] via-[#54e7a3] to-[#3cff52] text-zinc-950 font-semibold hover:opacity-90 cursor-pointer",
                    })}
                  >
                    {status === "pending" && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    {plan.buttonText}
                  </button>
                ) : plan.name === "Pro" && !isSignedIn ? (
                  <SafeSignInButton>
                    <button
                      type="button"
                      className={buttonVariants({
                        size: "lg",
                        className:
                          "w-full rounded-full bg-gradient-to-r from-[#7182ff] via-[#54e7a3] to-[#3cff52] text-zinc-950 font-semibold hover:opacity-90 cursor-pointer",
                      })}
                    >
                      <span>{plan.buttonText}</span>
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </button>
                  </SafeSignInButton>
                ) : plan.href ? (
                  <Link
                    href={plan.href}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "lg" }),
                      "w-full rounded-full font-semibold"
                    )}
                  >
                    <span>{plan.buttonText}</span>
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                ) : (
                  <SafeSignInButton>
                    <Button
                      variant="outline"
                      size="lg"
                      className="w-full rounded-full font-semibold"
                    >
                      <span>{plan.buttonText}</span>
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </SafeSignInButton>
                )}

                <p className="mt-4 text-xs text-muted-foreground">
                  {plan.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
