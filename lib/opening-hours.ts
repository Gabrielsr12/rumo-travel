/* Small, strict parser for the most common subset of the OSM `opening_hours` syntax.
   Anything it doesn't fully understand returns null — the UI then shows the raw text
   and skips hour-based alerts instead of guessing. */

export type Interval = [number, number]; // minutes from midnight; end may exceed 1440
export type WeekSchedule = Interval[][]; // index 0 = Sunday … 6 = Saturday

const DAY_INDEX: Record<string, number> = { Su: 0, Mo: 1, Tu: 2, We: 3, Th: 4, Fr: 5, Sa: 6 };
const DAY_ORDER = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function parseDays(token: string): number[] | null {
  const out = new Set<number>();
  for (const part of token.split(",")) {
    const p = part.trim();
    if (!p) continue;
    const range = /^([A-Z][a-z])-([A-Z][a-z])$/.exec(p);
    if (range) {
      const a = DAY_ORDER.indexOf(range[1]);
      const b = DAY_ORDER.indexOf(range[2]);
      if (a < 0 || b < 0) return null;
      for (let i = a; ; i = (i + 1) % 7) {
        out.add(DAY_INDEX[DAY_ORDER[i]]);
        if (i === b) break;
      }
      continue;
    }
    if (p in DAY_INDEX) {
      out.add(DAY_INDEX[p]);
      continue;
    }
    return null;
  }
  return [...out];
}

function parseTime(t: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 24 || min > 59) return null;
  return h * 60 + min;
}

function parseTimes(token: string): Interval[] | null {
  const out: Interval[] = [];
  for (const part of token.split(",")) {
    const m = /^(\d{1,2}:\d{2})-(\d{1,2}:\d{2})\+?$/.exec(part.trim());
    if (!m) return null;
    const a = parseTime(m[1]);
    let b = parseTime(m[2]);
    if (a == null || b == null) return null;
    if (b <= a) b += 1440; // crosses midnight
    out.push([a, b]);
  }
  return out;
}

export function parseOpeningHours(raw?: string): WeekSchedule | null {
  if (!raw) return null;
  const text = raw.trim();
  if (text === "24/7") return Array.from({ length: 7 }, () => [[0, 1440] as Interval]);

  const week: (Interval[] | null)[] = Array.from({ length: 7 }, () => null);
  let touched = false;
  for (const ruleRaw of text.split(";")) {
    const rule = ruleRaw.trim();
    if (!rule) continue;
    // Public-holiday rules can't be evaluated without a holiday calendar → ignore them.
    if (/^PH\b/.test(rule)) continue;
    const parts = rule.split(/\s+/);
    let days: number[] = [0, 1, 2, 3, 4, 5, 6];
    let rest = parts;
    if (/^[A-Z][a-z]/.test(parts[0])) {
      const d = parseDays(parts[0].replace(/,PH$/, ""));
      if (!d) return null;
      days = d;
      rest = parts.slice(1);
    }
    const value = rest.join(" ");
    if (value === "off" || value === "closed") {
      for (const d of days) week[d] = [];
    } else {
      const times = parseTimes(value.replace(/\s+/g, ""));
      if (!times) return null;
      for (const d of days) week[d] = times;
    }
    touched = true;
  }
  if (!touched) return null;
  return week.map((d) => d ?? []);
}

export type VisitCheck =
  | { kind: "ok" }
  | { kind: "unknown" }
  | { kind: "closed_day" }
  | { kind: "before_open"; opensAt: number }
  | { kind: "after_close"; closesAt: number }
  | { kind: "arrive_after_close"; closesAt: number };

/** Can a visit from `start` to `end` (minutes) on `weekday` fit in the opening hours? */
export function checkVisit(schedule: WeekSchedule | null, weekday: number, start: number, end: number): VisitCheck {
  if (!schedule) return { kind: "unknown" };
  const intervals = schedule[weekday];
  // Overnight intervals from the previous day also count (e.g. bar open until 02:00).
  const prev = schedule[(weekday + 6) % 7]
    .filter(([, b]) => b > 1440)
    .map(([, b]) => [0, b - 1440] as Interval);
  const all = [...prev, ...intervals].sort((a, b) => a[0] - b[0]);
  if (!all.length) return { kind: "closed_day" };
  for (const [a, b] of all) {
    if (start >= a && end <= b) return { kind: "ok" };
    if (start >= a && start < b && end > b) return { kind: "after_close", closesAt: b };
  }
  const nextOpen = all.find(([a]) => a > start);
  if (nextOpen) return { kind: "before_open", opensAt: nextOpen[0] };
  return { kind: "arrive_after_close", closesAt: all[all.length - 1][1] };
}

export function describeDay(schedule: WeekSchedule | null, weekday: number): string | null {
  if (!schedule) return null;
  const iv = schedule[weekday];
  if (!iv.length) return "Fechado";
  const f = (m: number) => {
    const t = m % 1440;
    return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
  };
  return iv.map(([a, b]) => `${f(a)}–${b === 1440 ? "24:00" : f(b)}`).join(", ");
}
