/** Minutes since midnight ↔ "HH:MM". Times past midnight are allowed (e.g. 1500 → "01:00 (+1)"). */
export function toMin(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return NaN;
  return Number(m[1]) * 60 + Number(m[2]);
}

export function fromMin(min: number): string {
  const total = Math.round(min);
  const day = Math.floor(total / 1440);
  const t = ((total % 1440) + 1440) % 1440;
  const s = `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
  return day > 0 ? `${s} (+${day})` : s;
}

export function isValidTime(v: string) {
  const n = toMin(v);
  return isFinite(n) && n >= 0 && n < 1440;
}

/** Parse "YYYY-MM-DD" as a local date (no timezone shifts). */
export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDays(iso: string, n: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseISODate(b).getTime() - parseISODate(a).getTime()) / 86400000);
}

/** 0 = Sunday … 6 = Saturday */
export function weekday(iso: string) {
  return parseISODate(iso).getDay();
}

const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
export function weekdayName(iso: string) {
  return WEEKDAYS[weekday(iso)];
}

export function formatDayLabel(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric", month: "short" })
    .format(parseISODate(iso))
    .replace(/\./g, "");
}

export function formatDateRange(start: string, end: string) {
  const a = parseISODate(start);
  const b = parseISODate(end);
  const sameMonth = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
  const fmtDay = new Intl.DateTimeFormat("pt-BR", { day: "numeric" });
  const fmtFull = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" });
  const fmtDM = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" });
  if (start === end) return fmtFull.format(a);
  if (sameMonth) return `${fmtDay.format(a)} — ${fmtFull.format(b)}`;
  return `${fmtDM.format(a)} — ${fmtFull.format(b)}`;
}
