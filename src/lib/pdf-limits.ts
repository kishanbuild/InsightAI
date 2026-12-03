import { PLANS } from "../config/stripe";

export function isPageLimitExceeded(actualPages: number, pagesPerPdfLimit: number): boolean {
  if (pagesPerPdfLimit < 0) return false; // -1 represents unlimited pages
  return actualPages > pagesPerPdfLimit;
}

export function getPlanLimits(isSubscribed: boolean) {
  const plan = isSubscribed
    ? PLANS.find((p) => p.slug === "pro") || PLANS[1]
    : PLANS.find((p) => p.slug === "free") || PLANS[0];

  return {
    planName: plan.name,
    pagesPerPdf: plan.pagesPerPdf,
    quota: plan.quota,
    maxFileSizeMb: plan.maxFileSize,
  };
}
