"use client";

import { buttonVariants } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useMediaQuery } from "@/hook/use-meida-query";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Check, Star, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState, useRef } from "react";
import confetti from "canvas-confetti";
import NumberFlow from "@number-flow/react";
import { PLANS } from "@/config/stripe";
import { useUser, SignInButton } from "@clerk/nextjs";
import { trpc } from "@/app/trpc/client";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { GradientText } from "@/components/ui/gradient-text";


interface PricingComponentProps {
    showHeader?: boolean;
    title?: string;
    description?: string;
    className?: string;
}

export function PricingComponent({
    showHeader = true,
    title = "Built for Students, Researchers & Teams",
    description = "Whether you&apos;re working solo or leading a lab — our pricing scales with your needs. Flexible plans, transparent terms, and priority support when you need it.",
    className = ""
}: PricingComponentProps) {
    const { isSignedIn } = useUser();
    const [isMonthly, setIsMonthly] = useState(true);
    const isDesktop = useMediaQuery("(min-width: 768px)");
    const switchRef = useRef<HTMLButtonElement>(null);

    const { mutate: createStripeSession, status } = trpc.createStripeSession.useMutation({
        onSuccess: ({ url }) => {
            if (url) window.location.href = url;
        },
    });

    const handleToggle = (checked: boolean) => {
        setIsMonthly(!checked);
        if (checked && switchRef.current) {
            const rect = switchRef.current.getBoundingClientRect();
            const x = rect.left + rect.width / 2;
            const y = rect.top + rect.height / 2;

            confetti({
                particleCount: 50,
                spread: 60,
                origin: {
                    x: x / window.innerWidth,
                    y: y / window.innerHeight,
                },
                colors: [
                    "hsl(var(--primary))",
                    "hsl(var(--accent))",
                    "hsl(var(--secondary))",
                    "hsl(var(--muted))",
                ],
                ticks: 200,
                gravity: 1.2,
                decay: 0.94,
                startVelocity: 30,
                shapes: ["circle"],
            });
        }
    };

    const pricingItems = [
        {
            name: "Free",
            price: "0",
            yearlyPrice: "0",
            period: "month",
            buttonText: isSignedIn ? "Current Plan" : "Get Started Free",
            href: isSignedIn ? "/dashboard" : null, // null means use SignInButton
            isPopular: false,
            description: "Basic plan with limited features.",
            features: PLANS.find((p) => p.slug === "free")?.features || [
                "5 pages per PDF",
                "4MB file size limit",
                "Mobile & tablet optimized",
                "Basic AI response quality",
            ],
        },
        {
            name: "Pro",
            price: (PLANS.find((p) => p.slug === "pro")?.price.amount as number / 100).toString() || "19",
            yearlyPrice: "15", // Show $15/month even for yearly (but total charge is $180/year)
            period: "month",
            buttonText: isSignedIn ? "Upgrade to Pro" : "Get Started",
            href: isSignedIn ? null : null, // Pro plan uses TRPC or SignInButton
            isPopular: true,
            description: "Advanced plan with more features and better AI.",
            features: PLANS.find((p) => p.slug === "pro")?.features || [
                "Unlimited pages per PDF",
                "16MB file size limit",
                "Mobile & tablet optimized",
                "Enhanced AI response quality",
                "Priority email support",
            ],
        },
        {
            name: "Enterprise",
            price: "Custom",
            yearlyPrice: "Custom",
            period: "month",
            buttonText: "Contact Sales",
            href: "kishan.patel.tech.dev@gmail.com",
            isPopular: false,
            description: "Tailored solutions for teams and organizations.",
            features: PLANS.find((p) => p.slug === "enterprise")?.features || [
                "Unlimited pages per PDF",
                "1GB+ file size support",
                "Team collaboration dashboard",
                "Custom AI tuning",
                "Dedicated onboarding & SLA support",
            ],
        },
    ];

    return (
        <div className={cn("py-20 bg-background", className)}>
            <div className="mx-auto max-w-7xl px-6">
                {showHeader && (
                    <div className="text-center space-y-4 mb-12">
                        <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">
                            {title}
                        </h2>
                        <p className="text-muted-foreground text-lg">
                            {description}
                        </p>
                    </div>
                )}

                <div className="flex justify-center mb-10">
                    <label className="relative inline-flex items-center cursor-pointer">
                        <Label>
                            <Switch
                                ref={switchRef as React.RefObject<HTMLButtonElement>}
                                checked={!isMonthly}
                                onCheckedChange={handleToggle}
                                className="relative"
                            />
                        </Label>
                    </label>
                    <span className="ml-2 font-semibold">
                        Annual billing <span className="text-primary">(Save $48/year)</span>
                    </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 max-w-6xl mx-auto">
                    {pricingItems.map((plan, index) => (
                        <motion.div
                            key={index}
                            initial={{ y: 50, opacity: 1 }}
                            whileInView={isDesktop ? { y: 0, opacity: 1 } : {}}
                            viewport={{ once: true }}
                            transition={{
                                duration: 1.2,
                                type: "spring",
                                stiffness: 100,
                                damping: 30,
                            }}
                            className={cn(
                                "rounded-2xl text-center flex flex-col relative transition-transform hover:scale-[1.02]",
                                plan.isPopular
                                    ? "p-[5px] shadow-lg"
                                    : "border border-border dark:border-gray-700 bg-background dark:bg-gray-900 p-6"
                            )}
                        >
                            {plan.isPopular && (
                                <GradientText
                                    asBackground
                                    className="absolute inset-0 rounded-2xl"
                                />
                            )}
                            {plan.isPopular && (
                                <div className="absolute top-0 right-0 bg-white/20 backdrop-blur-sm py-0.5 px-2 rounded-bl-xl rounded-tr-xl flex items-center z-20">
                                    <Star className="dark:text-white text-black h-4 w-4 fill-current" />
                                    <span className="dark:text-white ml-1 text-black font-sans font-semibold">
                                        Popular
                                    </span>
                                </div>
                            )}
                            <div className={cn(
                                "flex-1 flex flex-col relative z-10",
                                plan.isPopular ? "bg-background dark:bg-gray-900 rounded-2xl p-6" : ""
                            )}>
                                <p className="text-base font-semibold text-muted-foreground">{plan.name}</p>
                                <div className="mt-6 flex items-center justify-center gap-x-2">
                                    <span className="text-5xl font-bold tracking-tight text-foreground">
                                        {plan.price === "Custom" ? (
                                            plan.price
                                        ) : (
                                            <NumberFlow
                                                value={isMonthly ? Number(plan.price) : Number(plan.yearlyPrice)}
                                                format={{
                                                    style: "currency",
                                                    currency: "USD",
                                                    minimumFractionDigits: 0,
                                                    maximumFractionDigits: 0,
                                                }}
                                                formatter={(value: number) => `$${value}`}
                                                transformTiming={{ duration: 500, easing: "ease-out" }}
                                                willChange
                                                className="font-variant-numeric: tabular-nums"
                                            />
                                        )}
                                    </span>
                                    {plan.period !== "Next 3 months" && plan.price !== "Custom" && (
                                        <span className="text-sm font-semibold leading-6 tracking-wide text-muted-foreground">
                                            / {plan.period}
                                        </span>
                                    )}
                                </div>
                                <p className="text-xs leading-5 text-muted-foreground">
                                    {isMonthly ? "billed monthly" : plan.name === "Pro" ? "billed annually ($180/year)" : "billed annually"}
                                </p>
                                <ul className="mt-5 gap-2 flex flex-col">
                                    {plan.features.map((feature, idx) => (
                                        <li key={idx} className="flex items-start gap-2">
                                            <Check className="h-4 w-4 text-primary mt-1 flex-shrink-0" />
                                            <span className="text-left">{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                                <hr className="w-full my-4" />
                                {plan.name === "Pro" && isSignedIn ? (
                                    <button
                                        onClick={() => createStripeSession({ isYearly: !isMonthly })}
                                        disabled={status === "pending"}
                                        className="w-full"
                                    >
                                        <GradientText
                                            asBackground
                                            className={buttonVariants({
                                                size: "lg",
                                                className: `
                                                    w-full px-8 py-3 text-lg font-semibold rounded-3xl 
                                                    text-white shadow-md transition-all duration-300 ease-in-out
                                                    hover:scale-[1.03] hover:shadow-xl hover:brightness-110 active:scale-[0.98]
                                                    ${status === "pending" ? "opacity-70 cursor-not-allowed" : "cursor-pointer"}
                                                `,
                                            })}
                                        >
                                            <span className="flex items-center justify-center">
                                                {status === "pending" ? (
                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                ) : null}
                                                {plan.buttonText}
                                            </span>
                                        </GradientText>
                                    </button>
                                ) : plan.name === "Pro" && !isSignedIn ? (
                                    <SignInButton mode="modal">
                                        <GradientText
                                            asBackground
                                            className={buttonVariants({
                                                size: "lg",
                                                className: `
                                                    w-full px-8 py-3 text-lg font-semibold rounded-3xl 
                                                    text-white shadow-md transition-all duration-300 ease-in-out
                                                    hover:scale-[1.03] hover:shadow-xl hover:brightness-110 active:scale-[0.98]
                                                    cursor-pointer
                                                `,
                                            })}
                                        >
                                            <span className="flex items-center justify-center">
                                                {plan.buttonText}
                                                <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform duration-300" />
                                            </span>
                                        </GradientText>
                                    </SignInButton>
                                ) : plan.href ? (
                                    <Link
                                        href={plan.href}
                                        target={plan.href.startsWith('mailto:') ? "_blank" : undefined}
                                        className={cn(
                                            buttonVariants({ variant: "outline" }),
                                            "group relative w-full gap-2 overflow-hidden text-lg font-semibold tracking-tighter",
                                            "transform-gpu ring-offset-current transition-all duration-300 ease-out hover:ring-2 hover:ring-primary hover:ring-offset-1 hover:bg-primary hover:text-primary-foreground",
                                            plan.isPopular ? "bg-primary text-primary-foreground" : "bg-background text-foreground"
                                        )}
                                    >
                                        <span className="flex items-center justify-center">
                                            {plan.buttonText}
                                            <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform duration-300" />
                                        </span>
                                    </Link>
                                ) : (
                                    <SignInButton mode="modal">
                                        <Button
                                            className={cn(
                                                buttonVariants({ variant: "outline" }),
                                                "group relative w-full gap-2 overflow-hidden text-lg font-semibold tracking-tighter",
                                                "transform-gpu ring-offset-current transition-all duration-300 ease-out hover:ring-2 hover:ring-primary hover:ring-offset-1 hover:bg-primary hover:text-primary-foreground",
                                                plan.isPopular ? "bg-primary text-primary-foreground" : "bg-background text-foreground"
                                            )}
                                        >
                                            <span className="flex items-center justify-center">
                                                {plan.buttonText}
                                                <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform duration-300" />
                                            </span>
                                        </Button>
                                    </SignInButton>
                                )}
                                <p className="mt-6 text-xs leading-5 text-muted-foreground">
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

// Replace any with React.ComponentType<{ className?: string }> for Icon prop
export interface PricingItem {
  name: string;
  price: string;
  yearlyPrice: string;
  period: string;
  buttonText: string;
  features: string[];
  Icon: React.ComponentType<{ className?: string }>;
}
