"use client";

import { Suspense, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { sanitizeRedirectOrigin } from "@/lib/security";
import { trpc } from "../trpc/client";

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeTarget = sanitizeRedirectOrigin(searchParams?.get("origin"));

  const { data, error } = trpc.authCallback.useQuery(undefined, {
    retry: 3,
    retryDelay: 600,
  });

  useEffect(() => {
    if (data?.success) {
      router.replace(safeTarget);
    } else if (error?.data?.code === "UNAUTHORIZED") {
      router.replace("/pricing");
    }
  }, [data, error, safeTarget, router]);

  return (
    <div className="w-full mt-24 flex justify-center px-4">
      <div className="flex flex-col items-center gap-2 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-foreground" />
        <h3 className="font-semibold text-xl text-foreground">
          Setting up your account...
        </h3>
        <p className="text-muted-foreground text-sm">
          You will be redirected automatically.
        </p>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="w-full mt-24 flex justify-center">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-foreground" />
            <h3 className="font-semibold text-xl text-foreground">Loading...</h3>
          </div>
        </div>
      }
    >
      <AuthCallbackContent />
    </Suspense>
  );
}