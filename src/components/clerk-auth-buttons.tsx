"use client";

import { SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function ClerkAuthButtons({
  signedIn,
}: {
  signedIn: boolean;
}) {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <Button asChild size="sm">
        <Link href="/dashboard">Open dashboard</Link>
      </Button>
    );
  }

  if (signedIn) {
    return (
      <div className="flex items-center gap-3">
        <Button asChild size="sm" variant="secondary">
          <Link href="/dashboard">Dashboard</Link>
        </Button>
        <UserButton />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <SignInButton mode="modal">
        <Button variant="ghost" size="sm">
          Sign in
        </Button>
      </SignInButton>
      <SignUpButton mode="modal">
        <Button size="sm">Get started</Button>
      </SignUpButton>
    </div>
  );
}
