import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import type { NextFetchEvent, NextRequest } from "next/server";

const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();
const secretKey = process.env.CLERK_SECRET_KEY?.trim();

const hasValidClerkKeys = Boolean(
  publishableKey &&
    secretKey &&
    !publishableKey.includes("your_clerk_publishable_key") &&
    !secretKey.includes("your_clerk_secret_key"),
);

const isProduction =
  process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);

const clerkHandler = clerkMiddleware();

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  if (!hasValidClerkKeys) {
    if (isProduction) {
      const path = request.nextUrl.pathname;
      if (path.startsWith("/api/") || path.startsWith("/trpc/")) {
        // Keep public health checks and signature-verified webhooks reachable.
        if (path === "/api/health" || path === "/api/webhook/stripe") {
          return NextResponse.next();
        }
        return NextResponse.json(
          { error: "Authentication service is not configured." },
          { status: 503 },
        );
      }
    }
    return NextResponse.next();
  }
  return clerkHandler(request, event);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/dashboard(.*)",
    "/profile(.*)",
  ],
};
