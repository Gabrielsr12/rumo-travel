import { checkVisit, parseOpeningHours, type VisitCheck, type WeekSchedule } from "../opening-hours";
import { toMin, weekday } from "../time";
import type { Activity, Day, LatLng, LegState, TransportMode } from "../types";

export type LegLookup = (from: LatLng, to: LatLng, mode: TransportMode) => LegState | undefined;

export interface ScheduledLeg {
  mode: TransportMode;
  state: LegState | undefined;
  /** null when no real route data is available — never estimated. */
  travelMin: number | null;
  distanceM: number | null;
  departure: number;
  arrival: number;
}

export interface ScheduledItem {
  activity: Activity;
  index: number;
  leg: ScheduledLeg | null;
  arrival: number;
  start: number;
  end: number;
  /** free time before start (waiting for a fixed start time) */
  waitMin: number;
  /** minutes late versus a fixed start time */
  lateBy: number;
  hours: VisitCheck;
}

export interface DaySchedule {
  items: ScheduledItem[];
  dayStart: number;
  dayEnd: number;
  unknownLegs: number;
  loadingLegs: number;
  travelMin: number;
  distanceM: number;
}

const hoursCache = new Map<string, WeekSchedule | null>();
export function schedFor(raw?: string) {
  if (!raw) return null;
  if (!hoursCache.has(raw)) hoursCache.set(raw, parseOpeningHours(raw));
  return hoursCache.get(raw) ?? null;
}

export function modeOf(a: Activity, defaultMode: TransportMode): TransportMode {
  return a.travelMode ?? defaultMode;
}

export function computeSchedule(day: Day, defaultMode: TransportMode, getLeg: LegLookup): DaySchedule {
  const dow = weekday(day.date);
  const dayStart = isFinite(toMin(day.startTime)) ? toMin(day.startTime) : 540;
  const items: ScheduledItem[] = [];
  let cursor = dayStart;
  let unknownLegs = 0;
  let loadingLegs = 0;
  let travelMin = 0;
  let distanceM = 0;

  day.items.forEach((a, i) => {
    let leg: ScheduledLeg | null = null;
    let arrival = cursor;
    if (i > 0) {
      const prev = day.items[i - 1].place;
      const mode = modeOf(a, defaultMode);
      const state = getLeg(prev, a.place, mode);
      const ok = state?.status === "ok" ? state.route : null;
      const t = ok ? Math.round(ok.durationS / 60) : null;
      if (!ok) {
        if (!state || state.status === "loading") loadingLegs++;
        else unknownLegs++;
      } else {
        travelMin += t ?? 0;
        distanceM += ok.distanceM;
      }
      arrival = cursor + (t ?? 0);
      leg = { mode, state, travelMin: t, distanceM: ok ? ok.distanceM : null, departure: cursor, arrival };
    }
    const fixed = a.fixedStart ? toMin(a.fixedStart) : NaN;
    const hasFixed = isFinite(fixed);
    const start = hasFixed ? Math.max(arrival, fixed) : i === 0 ? Math.max(arrival, dayStart) : arrival;
    const end = start + Math.max(0, a.durationMin);
    items.push({
      activity: a,
      index: i,
      leg,
      arrival,
      start,
      end,
      waitMin: hasFixed ? Math.max(0, fixed - arrival) : 0,
      lateBy: hasFixed ? Math.max(0, arrival - fixed) : 0,
      hours: checkVisit(schedFor(a.place.openingHours), dow, start, end),
    });
    cursor = end;
  });

  return { items, dayStart, dayEnd: cursor, unknownLegs, loadingLegs, travelMin, distanceM };
}
