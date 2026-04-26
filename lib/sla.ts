import type { ComplaintCategory } from "@/lib/types";

export type SLAStatus = "on-track" | "due-soon" | "overdue";

/** Default SLA hours per complaint category */
export const DEFAULT_SLA_HOURS: Record<ComplaintCategory, number> = {
  water: 4,
  electricity: 4,
  food: 2,
  cleaning: 8,
  maintenance: 24,
  security: 1,
  laundry: 12,
  other: 48,
};

/**
 * Returns the SLA status for a complaint.
 * @param category   Complaint category
 * @param createdAt  Date the complaint was created
 * @param slaHoursOverride  Optional override from sla_config table
 */
export function getSLAStatus(
  category: ComplaintCategory,
  createdAt: Date,
  slaHoursOverride?: number
): SLAStatus {
  const totalHours = slaHoursOverride ?? DEFAULT_SLA_HOURS[category] ?? 48;
  const elapsedMs = Date.now() - createdAt.getTime();
  const elapsedHours = elapsedMs / (1000 * 60 * 60);
  const pct = elapsedHours / totalHours;

  if (pct >= 1) return "overdue";
  if (pct >= 0.75) return "due-soon";
  return "on-track";
}

/**
 * Returns hours remaining or elapsed (negative if overdue).
 */
export function getSLAHoursRemaining(
  category: ComplaintCategory,
  createdAt: Date,
  slaHoursOverride?: number
): number {
  const totalHours = slaHoursOverride ?? DEFAULT_SLA_HOURS[category] ?? 48;
  const elapsedMs = Date.now() - createdAt.getTime();
  const elapsedHours = elapsedMs / (1000 * 60 * 60);
  return totalHours - elapsedHours;
}
