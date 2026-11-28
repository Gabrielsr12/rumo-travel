import type { Trip, TransportMode } from "../types";
import { computeSchedule, modeOf, type DaySchedule, type LegLookup } from "./schedule";

export interface TripStats {
  places: number;
  scheduled: number;
  days: number;
  byMode: Record<TransportMode, { legs: number; distanceM: number; durationS: number; known: number }>;
  totalDistanceM: number;
  totalTravelMin: number;
  unknownLegs: number;
  loadingLegs: number;
  schedules: DaySchedule[];
}

export function computeTripStats(trip: Trip, getLeg: LegLookup): TripStats {
  const byMode: TripStats["byMode"] = {
    walk: { legs: 0, distanceM: 0, durationS: 0, known: 0 },
    transit: { legs: 0, distanceM: 0, durationS: 0, known: 0 },
    car: { legs: 0, distanceM: 0, durationS: 0, known: 0 },
    bike: { legs: 0, distanceM: 0, durationS: 0, known: 0 },
  };
  const schedules = trip.days.map((d) => computeSchedule(d, trip.defaultMode, getLeg));
  let unknownLegs = 0;
  let loadingLegs = 0;
  for (const s of schedules) {
    unknownLegs += s.unknownLegs;
    loadingLegs += s.loadingLegs;
    for (const it of s.items) {
      if (!it.leg) continue;
      const m = byMode[modeOf(it.activity, trip.defaultMode)];
      m.legs++;
      if (it.leg.state?.status === "ok") {
        // A leg between two identical places isn't a trip.
        if (it.leg.state.route.distanceM === 0) {
          m.legs--;
          continue;
        }
        m.known++;
        m.distanceM += it.leg.state.route.distanceM;
        m.durationS += it.leg.state.route.durationS;
      }
    }
  }
  const unique = new Set([...trip.days.flatMap((d) => d.items), ...trip.inbox].map((a) => a.place.id));
  return {
    places: unique.size,
    scheduled: trip.days.reduce((n, d) => n + d.items.length, 0),
    days: trip.days.length,
    byMode,
    totalDistanceM: Object.values(byMode).reduce((a, m) => a + m.distanceM, 0),
    totalTravelMin: Math.round(Object.values(byMode).reduce((a, m) => a + m.durationS, 0) / 60),
    unknownLegs,
    loadingLegs,
    schedules,
  };
}
