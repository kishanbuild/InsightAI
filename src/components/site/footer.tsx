import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/site/logo";

const LINKS = [
  { title: "Read", items: [{ label: "Upload a PDF", href: "/dashboard" }, { label: "Live playground", href: "/#playground" }, { label: "How retrieval works", href: "/#architecture" }] },
  { title: "Account", items: [{ label: "Your library", href: "/dashboard" }, { label: "Billing", href: "/dashboard/billing" }, { label: "Free vs. Pro", href: "/pricing" }] },
  { title: "Details", items: [{ label: "Citation model", href: "/#capabilities" }, { label: "URL security", href: "/#capabilities" }, { label: "Questions", href: "/#faq" }] },
];

export function Footer() {
  return (
    <footer className="border-t border-border bg-muted/25">
      <div className="container-page py-16 md:py-20">
        <div className="border-b border-border pb-16">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">Bring the document</p>
          <div className="mt-5 flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <h2 className="text-balance max-w-3xl text-[clamp(2.5rem,5vw,4.75rem)] font-medium leading-[1] tracking-[-0.05em]">Keep the answer.<br /><span className="font-display italic">Check the source.</span></h2>
            <Link href="/dashboard" className="pressable focus-ring inline-flex w-fit items-center gap-2 rounded-[10px] bg-foreground px-5 py-3 text-sm font-medium text-background shadow-[var(--shadow-button)]">
              Upload your first PDF <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>
        <div className="grid gap-10 py-12 md:grid-cols-[1.4fr_repeat(3,0.7fr)]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-[1.7] text-muted-foreground">A citation-grounded reader for papers, contracts, technical manuals, and anything else worth checking twice.</p>
            <div className="mt-5 inline-flex items-center gap-2 font-mono text-[9px] text-muted-foreground"><span className="size-1.5 rounded-full bg-success" /> All systems operational</div>
            <div className="mt-4 flex items-center gap-4">
              <a
                href="https://github.com/kishanbuild/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[10px] text-muted-foreground transition-colors hover:text-foreground"
              >
                GitHub <ArrowUpRight className="size-3" />
              </a>
              <a
                href="https://x.com/kishanbuild"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[10px] text-muted-foreground transition-colors hover:text-foreground"
              >
                X <ArrowUpRight className="size-3" />
              </a>
            </div>
          </div>
          {LINKS.map((column) => (
            <div key={column.title}>
              <p className="mb-4 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">{column.title}</p>
              <ul className="space-y-3">{column.items.map((item) => <li key={item.label}><Link href={item.href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">{item.label}</Link></li>)}</ul>
            </div>
          ))}
        </div>
        <div className="flex flex-col justify-between gap-3 border-t border-border pt-6 font-mono text-[9px] text-muted-foreground sm:flex-row">
          <span>© {new Date().getFullYear()} InsightAI · MIT License</span>
          <span>Next.js · PostgreSQL · Pinecone · OpenAI</span>
        </div>
      </div>
    </footer>
  );
}
