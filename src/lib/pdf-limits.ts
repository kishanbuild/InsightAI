export const UNLIMITED_PAGES = -1;

export const PLAN_LIMITS = {
  free: {
    pdfs: 10,
    pagesPerPdf: 5,
    maxFileSizeMB: 4,
  },
  pro: {
    pdfs: 50,
    pagesPerPdf: UNLIMITED_PAGES,
    maxFileSizeMB: 16,
  },
} as const;

export type PlanName = keyof typeof PLAN_LIMITS;

/**
 * -1 is the unlimited sentinel used by Pro. Any negative value is treated as
 * unlimited to stay forwards compatible.
 */
export function isPageLimitExceeded(pageCount: number, limit: number): boolean {
  if (limit < 0) return false;
  return pageCount > limit;
}

export function getPlanLimits(plan: PlanName) {
  return PLAN_LIMITS[plan];
}

export function maxFileSizeBytes(plan: PlanName): number {
  return PLAN_LIMITS[plan].maxFileSizeMB * 1024 * 1024;
}