"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight, Check, CreditCard, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc/client";
import { layoutSpring } from "@/lib/motion";
import { cn, formatDate } from "@/lib/utils";

export default function BillingPage() {
  const [interval, setInterval] = useState<"monthly" | "yearly">("monthly");
  const info = trpc.billing.info.useQuery();
  const navigateToStripe = (url: string) => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === "https:") {
        window.location.href = parsed.toString();
        return;
      }
    } catch {
      // ignore invalid URL
    }
    toast.error("Invalid billing redirect URL");
  };
  const checkout = trpc.billing.createCheckoutSession.useMutation({
    onSuccess: ({ url }) => navigateToStripe(url),
    onError: (error) => toast.error("Checkout isn’t available", { description: error.message }),
  });
  const portal = trpc.billing.createCustomerPortal.useMutation({
    onSuccess: ({ url }) => navigateToStripe(url),
    onError: (error) => toast.error("Billing portal isn’t available", { description: error.message }),
  });

  const data = info.data;
  const isPro = data?.subscription.isPro ?? false;

  return (
    <div className="max-w-4xl">
      <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-accent">Plan & billing</p>
      <h1 className="mt-2 text-[32px] font-medium tracking-[-0.045em]">Know what you’re paying for.</h1>
      <p className="mt-2 text-sm text-muted-foreground">Usage, renewal, and the exact ceilings on your current plan.</p>

      {info.isLoading ? (
        <div className="mt-8 grid gap-5 md:grid-cols-2"><Skeleton className="h-64" /><Skeleton className="h-64" /></div>
      ) : (
        <>
          <div className="mt-8 grid gap-5 md:grid-cols-[1.15fr_0.85fr]">
            <section className="rounded-[14px] bg-paper p-6 shadow-[var(--shadow-card)]">
              <div className="flex items-start justify-between">
                <div><p className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Current plan</p><h2 className="mt-2 text-3xl font-medium tracking-[-0.04em]">{isPro ? "Pro" : "Free"}</h2></div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider text-success"><span className="size-1.5 rounded-full bg-success" />{data?.subscription.isSubscribed ? "Active" : "Active · free"}</span>
              </div>
              <div className="mt-7">
                <div className="flex items-end justify-between"><span className="text-sm text-muted-foreground">Document library</span><span className="font-mono text-xs tabular-nums">{data?.usage.used ?? 0} / {data?.usage.quota ?? 10}</span></div>
                <div className="mt-3 h-1 overflow-hidden rounded-full bg-muted"><motion.div animate={{ width: `${data?.usage.percent ?? 0}%` }} transition={layoutSpring} className="h-full rounded-full bg-accent" /></div>
                <p className="mt-2 text-[11px] text-muted-foreground">{data?.usage.remaining ?? 10} document slots remaining.</p>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5">
                <div><p className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Upload ceiling</p><p className="mt-1.5 text-sm font-medium">{isPro ? "16 MB" : "4 MB"}</p></div>
                <div><p className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Pages per PDF</p><p className="mt-1.5 text-sm font-medium">{isPro ? "Unlimited" : "5 pages"}</p></div>
                <div><p className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Current period ends</p><p className="mt-1.5 text-sm font-medium">{isPro ? formatDate(data?.subscription.currentPeriodEnd) : "No renewal"}</p></div>
                <div><p className="font-mono text-[9px] uppercase tracking-wider text-muted-foreground">Next charge</p><p className="mt-1.5 text-sm font-medium">{isPro ? (data?.subscription.stripePriceId?.includes("year") ? "$96" : "See Stripe") : "$0"}</p></div>
              </div>
            </section>

            <section className="flex flex-col rounded-[14px] border border-accent-border bg-paper p-6 shadow-[var(--shadow-card)]">
              <p className="font-mono text-[9px] uppercase tracking-wider text-accent">{isPro ? "Subscription controls" : "Need more room?"}</p>
              <h2 className="mt-2 text-xl font-medium tracking-[-0.03em]">{isPro ? "Manage it in one place." : "Read past page five."}</h2>
              <p className="mt-3 text-sm leading-[1.7] text-muted-foreground">{isPro ? "Change cards, download invoices, or cancel through Stripe’s customer portal." : "Pro keeps 50 PDFs on the shelf, accepts 16 MB files, and removes the page limit entirely."}</p>
              {!isPro && (
                <div className="mt-5 inline-flex w-fit rounded-full border border-border bg-muted p-1">
                  {(["monthly", "yearly"] as const).map((option) => <button key={option} type="button" onClick={() => setInterval(option)} className={cn("relative rounded-full px-3 py-1.5 text-[11px] capitalize", interval === option ? "text-foreground" : "text-muted-foreground")}>{interval === option && <motion.span layoutId="billing-page-interval" transition={layoutSpring} className="absolute inset-0 rounded-full bg-paper shadow-sm" />}<span className="relative">{option}</span></button>)}
                </div>
              )}
              <div className="mt-auto pt-6">
                {isPro ? (
                  <Button className="w-full" disabled={portal.isPending} onClick={() => portal.mutate()}>{portal.isPending ? <Loader2 className="animate-spin" /> : <CreditCard />}Open customer portal <ArrowUpRight /></Button>
                ) : (
                  <Button className="w-full" disabled={checkout.isPending} onClick={() => checkout.mutate({ interval })}>{checkout.isPending ? <Loader2 className="animate-spin" /> : <Check />}Upgrade · {interval === "yearly" ? "$96 / year" : "$12 / month"}</Button>
                )}
                {data && !data.billingEnabled && <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Demo mode: add Stripe keys and price IDs to enable live checkout. Your library and usage tracking still work.</p>}
              </div>
            </section>
          </div>

          <section className="mt-5 rounded-[14px] border border-border p-6">
            <h2 className="text-sm font-medium">Nothing changes about the answers.</h2>
            <p className="mt-2 max-w-2xl text-sm leading-[1.7] text-muted-foreground">Free and Pro use the same isolated namespaces, overlapping chunks, streaming model, and page-level citations. Upgrading changes capacity—not answer quality.</p>
            <Link href="/pricing" className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline">Compare every limit <ArrowUpRight className="size-3" /></Link>
          </section>
        </>
      )}
    </div>
  );
}
