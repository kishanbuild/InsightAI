"use client";

import React from "react";
import Link from "next/link";
import {
  ClerkProvider,
  SignInButton,
  SignUpButton,
  UserButton,
  useUser,
} from "@clerk/nextjs";

export function isClerkPublishableKeyValid(): boolean {
  const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();
  return Boolean(
    key &&
      (key.startsWith("pk_test_") || key.startsWith("pk_live_")) &&
      !key.includes("your_clerk_publishable_key") &&
      key.length > 20
  );
}

export function SafeClerkProvider({ children }: { children: React.ReactNode }) {
  if (!isClerkPublishableKeyValid()) {
    return <>{children}</>;
  }
  return <ClerkProvider>{children}</ClerkProvider>;
}

export function useSafeUser() {
  const hasClerk = isClerkPublishableKeyValid();
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return hasClerk ? useUser() : { isLoaded: true, isSignedIn: false, user: null };
}

export function SafeSignUpButton({
  children,
  fallbackHref = "/dashboard",
}: {
  children: React.ReactNode;
  fallbackHref?: string;
}) {
  if (!isClerkPublishableKeyValid()) {
    return <Link href={fallbackHref}>{children}</Link>;
  }
  return <SignUpButton mode="modal">{children}</SignUpButton>;
}

export function SafeSignInButton({
  children,
  fallbackHref = "/dashboard",
}: {
  children: React.ReactNode;
  fallbackHref?: string;
}) {
  if (!isClerkPublishableKeyValid()) {
    return <Link href={fallbackHref}>{children}</Link>;
  }
  return <SignInButton mode="modal">{children}</SignInButton>;
}

export function SafeUserButton() {
  if (!isClerkPublishableKeyValid()) {
    return null;
  }
  return <UserButton afterSignOutUrl="/" />;
}

