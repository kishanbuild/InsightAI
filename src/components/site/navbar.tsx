"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowUpRight, Menu } from "lucide-react";
import { Logo } from "@/components/site/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { ClerkAuthButtons } from "@/components/clerk-auth-buttons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc/client";
import { fluid, snappy } from "@/lib/motion";
import { cn } from "@/lib/utils";

const links = [
  { href: "/#capabilities", label: "Capabilities" },
  { href: "/#architecture", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

function NavLink({ href, label, onClick }: { href: string; label: string; onClick?: () => void }) {
  const [hovered, setHovered] = useState(false);
  return (
    <Link
      href={href}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="pressable focus-ring relative rounded-lg px-3 py-1.5 text-[13px] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
    >
      {hovered && (
        <motion.span
          layoutId="nav-hover-pill"
          className="absolute inset-0 -z-10 rounded-lg bg-muted"
          transition={snappy}
        />
      )}
      {label}
    </Link>
  );
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const session = trpc.session.current.useQuery(undefined, {
    staleTime: 60_000,
    retry: false,
  });
  const signedIn = Boolean(session.data?.session);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 md:px-4 md:pt-4">
      <motion.nav
        initial={false}
        animate={{ maxWidth: scrolled ? 790 : 1184 }}
        transition={fluid}
        className={cn(
          "pointer-events-auto flex w-full items-center justify-between gap-3 rounded-2xl border px-2.5 py-2 transition-[background-color,box-shadow,border-color] duration-200 ease-[var(--ease-out-strong)]",
          scrolled
            ? "border-border bg-background/85 shadow-[var(--shadow-card)] backdrop-blur-xl"
            : "border-transparent bg-transparent",
        )}
      >
        <Link href="/" className="focus-ring rounded-xl px-1.5 py-1">
          <Logo />
        </Link>

        <div className="hidden items-center md:flex">
          {links.map((link) => (
            <NavLink key={link.href} {...link} />
          ))}
        </div>

        <div className="flex items-center gap-1">
          <ThemeToggle />
          <div className="ml-1 hidden items-center gap-2 md:flex">
            {process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? (
              <ClerkAuthButtons signedIn={signedIn} />
            ) : (
              <Button asChild size="sm" variant="secondary">
                <Link href="/dashboard">
                  Dashboard
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </Button>
            )}
            <Button asChild size="sm">
              <Link href="/dashboard">Upload a PDF</Link>
            </Button>
          </div>

          <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
            <DialogTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                className="md:hidden"
                aria-label="Open menu"
              >
                <Menu className="size-4" />
              </Button>
            </DialogTrigger>
            <DialogContent className="top-20 translate-y-0 sm:max-w-sm">
              <div className="flex flex-col gap-1 p-3">
                {links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                ))}
                <div className="mt-2 grid gap-2 border-t border-border pt-3">
                  <Button asChild variant="secondary">
                    <Link href="/dashboard">Dashboard</Link>
                  </Button>
                  <Button asChild>
                    <Link href="/dashboard">Upload a PDF</Link>
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </motion.nav>
    </header>
  );
}
