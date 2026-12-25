import type { Employee } from "./types";
import { parseDate } from "./format";

export const STATUSES = ["Active", "On Leave", "Inactive"] as const;

export type StatusTone = "good" | "warn" | "neutral" | "bad";

export function statusTone(status: string): StatusTone {
  const s = status.trim().toLowerCase();
  if (s === "active") return "good";
  if (s === "on leave" || s === "leave" || s === "probation") return "warn";
  if (s === "terminated" || s === "suspended") return "bad";
  return "neutral";
}

export const ID_PATTERN = /^EMP\d{10}$/;

/** Next free ID after the highest numeric ID in use. */
export function nextEmployeeId(employees: Employee[]) {
  let max = 0;
  for (const e of employees) {
    const n = Number(e.employeeID.slice(3));
    if (Number.isFinite(n) && n > max) max = n;
  }
  return "EMP" + String(max + 1).padStart(10, "0");
}

const SERIES = 8;

/**
 * Color follows the department, never its rank: slots are given out in
 * alphabetical order of every known department, so a filter never repaints.
 * Departments past the eighth fold into "Other" (slot index -1).
 */
export function departmentSlots(employees: Employee[]) {
  const names = [...new Set(employees.map((e) => e.department))].sort((a, b) => a.localeCompare(b));
  const map = new Map<string, number>();
  names.forEach((n, i) => map.set(n, i < SERIES ? i + 1 : -1));
  return map;
}

export function seriesVar(slot: number) {
  return slot > 0 ? `var(--series-${slot})` : "var(--ink-3)";
}

export function countBy<T>(items: T[], key: (item: T) => string) {
  const out = new Map<string, number>();
  for (const it of items) {
    const k = key(it);
    out.set(k, (out.get(k) ?? 0) + 1);
  }
  return [...out.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export interface MonthBucket {
  key: string;
  date: Date;
  hires: number;
  headcount: number;
}

/** Hires per month and cumulative headcount for the last `months` months. */
export function monthlySeries(employees: Employee[], months = 12): MonthBucket[] {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);
  const buckets: MonthBucket[] = [];
  for (let i = 0; i < months; i++) {
    const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
    buckets.push({ key: `${d.getFullYear()}-${d.getMonth()}`, date: d, hires: 0, headcount: 0 });
  }
  let before = 0;
  for (const e of employees) {
    const d = parseDate(e.createdAt);
    if (!d) continue;
    if (d < start) {
      before++;
      continue;
    }
    const idx = (d.getFullYear() - start.getFullYear()) * 12 + d.getMonth() - start.getMonth();
    if (idx >= 0 && idx < months) buckets[idx].hires++;
  }
  let running = before;
  for (const b of buckets) {
    running += b.hires;
    b.headcount = running;
  }
  return buckets;
}

export function hiredWithin(employees: Employee[], fromDaysAgo: number, toDaysAgo = 0) {
  const now = Date.now();
  const from = now - fromDaysAgo * 86400000;
  const to = now - toDaysAgo * 86400000;
  return employees.filter((e) => {
    const t = parseDate(e.createdAt)?.getTime() ?? 0;
    return t >= from && t < to;
  }).length;
}

export function matchesQuery(e: Employee, q: string) {
  if (!q) return true;
  const needle = q.trim().toLowerCase();
  return [e.name, e.email, e.employeeID, e.role, e.department].some((f) => f.toLowerCase().includes(needle));
}

function csvCell(v: unknown) {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function downloadCsv(employees: Employee[], filename = "employees.csv") {
  const cols: (keyof Employee)[] = ["employeeID", "name", "email", "department", "role", "status", "createdAt", "updatedAt"];
  const rows = [cols.join(","), ...employees.map((e) => cols.map((c) => csvCell(e[c])).join(","))];
  const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
