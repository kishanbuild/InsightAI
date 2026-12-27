"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { CreditCard, Files, Plus } from "lucide-react";
import { Logo } from "@/components/site/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { UploadModal } from "@/components/dashboard/upload-modal";
import { trpc } from "@/lib/trpc/client";
import { layoutSpring } from "@/lib/motion";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Library", icon: Files },
  { href: "/dashboard/billing", label: "Plan & billing", icon: CreditCard },
];

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [uploadOpen, setUploadOpen] = useState(false);
  const usage = trpc.subscription.get.useQuery(undefined, { retry: false });
  const isWorkspace = /^\/dashboard\/(?!billing$)[^/]+/.test(pathname);

  if (isWorkspace) return <>{children}</>;

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[224px] flex-col border-r border-border bg-paper px-3 py-4 md:flex">
        <Link href="/" className="focus-ring mb-8 w-fit rounded-md px-2"><Logo /></Link>
        <Button className="mb-6 w-full justify-between px-3" onClick={() => setUploadOpen(true)}>
          <span className="inline-flex items-center gap-2"><Plus className="size-4" /> New document</span>
          <span className="font-mono text-[9px] font-normal opacity-55">PDF</span>
        </Button>
        <nav className="space-y-1" onMouseLeave={() => undefined}>
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link key={item.href} href={item.href} className={cn("focus-ring relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors", active ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
                {active && <motion.span layoutId="dashboard-nav" transition={layoutSpring} className="absolute inset-0 rounded-lg bg-muted" />}
                <item.icon className="relative size-4" /><span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto">
          <div className="border-t border-border px-2 pt-5">
            <div className="flex items-center justify-between text-xs"><span className="font-medium">{usage.data?.plan.isPro ? "Pro" : "Free"} library</span><span className="font-mono text-[10px] tabular-nums text-muted-foreground">{usage.data ? `${usage.data.used} / ${usage.data.quota}` : "—"}</span></div>
            <div className="mt-3 h-[3px] overflow-hidden rounded-full bg-muted"><motion.div animate={{ width: `${usage.data?.percent ?? 0}%` }} transition={layoutSpring} className="h-full rounded-full bg-accent" /></div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-muted-foreground">{usage.data?.plan.isPro ? "Unlimited pages per document." : `${usage.data?.remaining ?? 10} uploads left on this plan.`}</p>
            <Link href="/dashboard/billing" className="mt-3 inline-block text-[11px] font-medium text-accent hover:underline">{usage.data?.plan.isPro ? "Manage plan" : "See Pro limits"}</Link>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-border px-2 pt-3">
            <span className="font-mono text-[9px] text-muted-foreground">Appearance</span><ThemeToggle />
          </div>
        </div>
      </aside>

      <div className="md:pl-[224px]">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-xl md:hidden">
          <Link href="/"><Logo /></Link>
          <div className="flex items-center gap-1"><ThemeToggle /><Button size="sm" onClick={() => setUploadOpen(true)}><Plus /> Upload</Button></div>
        </header>
        <nav className="flex gap-4 border-b border-border px-4 py-3 md:hidden">
          {NAV.map((item) => <Link key={item.href} href={item.href} className={cn("text-xs", pathname === item.href ? "font-medium text-foreground" : "text-muted-foreground")}>{item.label}</Link>)}
        </nav>
        <main className="mx-auto w-full max-w-[1320px] px-4 py-8 sm:px-6 md:px-10 md:py-10">{children}</main>
      </div>
      <UploadModal open={uploadOpen} onOpenChange={setUploadOpen} />
    </div>
  );
}
