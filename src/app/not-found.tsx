import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-6 text-center">
      <div className="max-w-md">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
          404 · Page not found
        </p>
        <h1 className="mt-4 text-4xl font-medium tracking-[-0.04em]">
          That page isn’t in the library.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          The link may be outdated or the document may have been removed.
        </p>
        <div className="mt-7 flex items-center justify-center gap-3">
          <Button asChild>
            <Link href="/">
              <ArrowLeft className="size-4" />
              Back home
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/dashboard">Open workspace</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
