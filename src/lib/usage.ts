import "server-only";

import { db } from "@/db";
import { files } from "@/db/schema";
import { count, eq } from "drizzle-orm";
import { getUserSubscriptionPlan, type SubscriptionPlan } from "@/config/stripe";
import { PLAN_LIMITS } from "@/lib/pdf-limits";

export interface UsageSummary {
  plan: SubscriptionPlan;
  used: number;
  quota: number;
  remaining: number;
  percent: number;
}

export async function getUserUsage(userId: string): Promise<UsageSummary> {
  const [plan, [{ value }]] = await Promise.all([
    getUserSubscriptionPlan(userId),
    db
      .select({ value: count() })
      .from(files)
      .where(eq(files.userId, userId)),
  ]);

  const used = Number(value ?? 0);
  const quota = PLAN_LIMITS[plan.plan].pdfs;
  return {
    plan,
    used,
    quota,
    remaining: Math.max(0, quota - used),
    percent: Math.min(100, Math.round((used / quota) * 100)),
  };
}

export async function assertCanUpload(userId: string) {
  const usage = await getUserUsage(userId);
  if (usage.used >= usage.quota) {
    const error = new Error(
      `Document quota reached. ${usage.plan.isPro ? "Pro" : "Free"} includes ${usage.quota} PDFs.`,
    );
    error.name = "QuotaExceededError";
    throw error;
  }
  return usage;
}