"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app] unhandled error", error.digest ?? error.message);
  }, [error]);

  return (
    <main className="grid min-h-screen place-items-center bg-background px-6 text-center">
      <div className="max-w-md">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
          Unexpected error
        </p>
        <h1 className="mt-4 text-4xl font-medium tracking-[-0.04em]">
          Something went wrong.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          We ran into an unexpected error while loading this page. Try again or return home.
        </p>
        <div className="mt-7 flex items-center justify-center gap-3">
          <Button onClick={reset}>
            <RotateCcw className="size-4" />
            Try again
          </Button>
          <Button asChild variant="secondary">
            <Link href="/">Go home</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
