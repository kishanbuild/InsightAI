import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 26 26"
      fill="none"
      className={cn("size-[22px]", className)}
      aria-hidden="true"
    >
      <rect x="0.75" y="0.75" width="24.5" height="24.5" rx="7"
        className="fill-foreground stroke-foreground/10" />
      <path
        d="M7 8.5h7M7 13h11.5M7 17.5h8.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        className="text-background"
      />
      <rect x="17.2" y="7.1" width="2.4" height="2.4" rx="0.8" className="fill-accent" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-[-0.025em]">InsightAI</span>
    </span>
  );
}
