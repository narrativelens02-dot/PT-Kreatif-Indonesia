// Role-Based Access Control
// ADMIN | MANAGER | MEMBER | HRD

export const ROLES = ["ADMIN", "MANAGER", "MEMBER", "HRD"] as const;
export type Role = (typeof ROLES)[number];

export const TASK_STATUSES = ["TODO", "IN_PROGRESS", "DONE"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const REVIEW_STATUSES = ["PENDING", "APPROVED", "REVISION"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}
export function isTaskStatus(value: unknown): value is TaskStatus {
  return typeof value === "string" && (TASK_STATUSES as readonly string[]).includes(value);
}
export function isTaskPriority(value: unknown): value is TaskPriority {
  return typeof value === "string" && (TASK_PRIORITIES as readonly string[]).includes(value);
}
export function isReviewStatus(value: unknown): value is ReviewStatus {
  return typeof value === "string" && (REVIEW_STATUSES as readonly string[]).includes(value);
}

// Matrix izin per role
const PERMISSIONS: Record<Role, string[]> = {
  ADMIN: [
    "project:create", "project:update", "project:delete",
    "task:create",    "task:update",    "task:delete",
    "user:manage",
    "kpi:view:all",   "kpi:finalize",
    "report:view",
  ],
  MANAGER: [
    "project:create", "project:update",
    "task:create",    "task:update",    "task:delete",
    "review:create",  "review:update",
    "kpi:calculate",  "kpi:view:all",
    "report:view",
  ],
  HRD: [
    "user:manage",
    "kpi:view:all",
    "report:view",
    "kpi:finalize",
  ],
  MEMBER: [
    "submission:create",
    "submission:view:own",
    "kpi:view:own",
  ],
};

export function can(role: Role, permission: string): boolean {
  return PERMISSIONS[role]?.includes(permission) ?? false;
}

// ─── KPI Calculation ──────────────────────────────────────────────────────────
export interface KpiBreakdown {
  quality:       number;
  timeliness:    number;
  completeness:  number;
  collaboration: number;
  initiative:    number;
  tasksDone:     number;
  tasksLate:     number;
}

/**
 * Rumus KPI:
 *   raw     = quality*0.30 + timeliness*0.25 + completeness*0.20
 *             + collaboration*0.15 + initiative*0.10
 *   bonus   = +5 jika tasksDone > 0 && tasksLate === 0 (semua tepat waktu)
 *             +3 jika tasksDone > 0 (ada yang selesai)
 *   final   = MIN(raw + bonus, 100)
 */
export function calculateKpi(breakdown: KpiBreakdown): {
  rawScore: number;
  bonus: number;
  finalScore: number;
} {
  const raw =
    breakdown.quality       * 0.30 +
    breakdown.timeliness    * 0.25 +
    breakdown.completeness  * 0.20 +
    breakdown.collaboration * 0.15 +
    breakdown.initiative    * 0.10;

  let bonus = 0;
  if (breakdown.tasksDone > 0) {
    bonus += 3;
    if (breakdown.tasksLate === 0) bonus += 2; // total +5 jika semua tepat waktu
  }

  const finalScore = Math.min(Math.round((raw + bonus) * 10) / 10, 100);
  return { rawScore: Math.round(raw * 10) / 10, bonus, finalScore };
}

// ─── Week helpers ─────────────────────────────────────────────────────────────
/** Kembalikan string "YYYY-WW" (ISO week) untuk tanggal yang diberikan */
export function toWeekYear(date: Date = new Date()): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7)); // ISO: Kamis menentukan minggu
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getFullYear()}-${String(week).padStart(2, "0")}`;
}
