import { CATEGORIES } from "./categories";
import { addDays, daysBetween } from "./time";
import type { Activity, Day, Destination, Place, Trip, TransportMode } from "./types";
import { uid } from "./utils";

export const MAX_TRIP_DAYS = 30;

export function makeActivity(place: Place, opts: Partial<Omit<Activity, "id" | "place">> = {}): Activity {
  return {
    ...opts,
    id: uid("act"),
    place: { ...place },
    durationMin: opts.durationMin ?? CATEGORIES[place.category].defaultDuration,
  };
}

export function makeDays(startDate: string, endDate: string, existing: Day[] = []): Day[] {
  const n = Math.min(MAX_TRIP_DAYS, Math.max(1, daysBetween(startDate, endDate) + 1));
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(startDate, i);
    return existing.find((d) => d.date === date) ?? { id: uid("day"), date, startTime: "09:00", items: [] };
  });
}

export function makeTrip(input: {
  name: string;
  destination: Destination;
  startDate: string;
  endDate: string;
  defaultMode?: TransportMode;
  currency?: string;
}): Trip {
  const now = Date.now();
  return {
    id: uid("trip"),
    name: input.name,
    destination: input.destination,
    startDate: input.startDate,
    endDate: input.endDate,
    days: makeDays(input.startDate, input.endDate),
    inbox: [],
    defaultMode: input.defaultMode ?? "walk",
    budget: { limit: 0, currency: input.currency ?? currencyFor(input.destination.countryCode), expenses: [] },
    createdAt: now,
    updatedAt: now,
  };
}

const EURO = ["fr", "de", "it", "es", "pt", "nl", "be", "at", "ie", "fi", "gr", "lu", "sk", "si", "ee", "lv", "lt", "mt", "cy", "hr"];

export function currencyFor(cc?: string) {
  if (!cc) return "BRL";
  const c = cc.toLowerCase();
  if (EURO.includes(c)) return "EUR";
  const map: Record<string, string> = { br: "BRL", us: "USD", gb: "GBP", jp: "JPY", ar: "ARS", cl: "CLP", mx: "MXN", ca: "CAD", ch: "CHF", au: "AUD", uy: "UYU", co: "COP", pe: "PEN" };
  return map[c] ?? "USD";
}
