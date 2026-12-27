const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
const dateFmt = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const monthFmt = new Intl.DateTimeFormat(undefined, { month: "short" });
const monthYearFmt = new Intl.DateTimeFormat(undefined, { month: "short", year: "numeric" });

/** The API sends naive UTC datetimes (no "Z"); treat them as UTC. */
export function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const hasZone = /[zZ]|[+-]\d{2}:?\d{2}$/.test(value);
  const d = new Date(hasZone ? value : value + "Z");
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(value?: string | null) {
  const d = parseDate(value);
  return d ? dateFmt.format(d) : "—";
}

export function formatDateTime(value?: string | null) {
  const d = parseDate(value);
  return d ? dateTimeFmt.format(d) : "—";
}

export function formatMonth(d: Date, withYear = false) {
  return (withYear ? monthYearFmt : monthFmt).format(d);
}

export function timeAgo(value?: string | null | Date) {
  const d = value instanceof Date ? value : parseDate(value);
  if (!d) return "—";
  const seconds = (d.getTime() - Date.now()) / 1000;
  const abs = Math.abs(seconds);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, s] of units) {
    if (abs >= s) return rtf.format(Math.round(seconds / s), unit);
  }
  return "just now";
}

export function compact(n: number) {
  return Intl.NumberFormat(undefined, { notation: n >= 10000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(n);
}

export function percent(part: number, whole: number) {
  if (!whole) return "0%";
  return `${Math.round((part / whole) * 100)}%`;
}

export function countdown(ms: number) {
  if (ms <= 0) return "0:00";
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
