"use client";

import { useCallback, useEffect, useMemo } from "react";
import { computeSchedule, modeOf, type LegLookup } from "../planner/schedule";
import { computeTripStats } from "../planner/stats";
import { legKey, useLegs } from "../store/legs";
import type { Day, Trip } from "../types";

/** Lookup function over the leg cache. Re-created when the cache changes. */
export function useLegLookup(): LegLookup {
  const legs = useLegs((s) => s.legs);
  return useCallback((from, to, mode) => legs[legKey(from, to, mode)], [legs]);
}

/** Make sure every leg in the given days is requested (once). */
export function useEnsureLegs(days: Day[], defaultMode: Trip["defaultMode"]) {
  const ensureLeg = useLegs((s) => s.ensureLeg);
  const signature = days
    .map((d) => d.items.map((a) => `${a.place.lat},${a.place.lng},${modeOf(a, defaultMode)}`).join(";"))
    .join("|");
  useEffect(() => {
    for (const d of days) {
      for (let i = 1; i < d.items.length; i++) {
        ensureLeg(d.items[i - 1].place, d.items[i].place, modeOf(d.items[i], defaultMode));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, ensureLeg]);
}

export function useDaySchedule(day: Day | undefined, trip: Trip | undefined) {
  const lookup = useLegLookup();
  useEnsureLegs(day ? [day] : [], trip?.defaultMode ?? "walk");
  return useMemo(() => (day && trip ? computeSchedule(day, trip.defaultMode, lookup) : null), [day, trip, lookup]);
}

export function useTripStats(trip: Trip | undefined) {
  const lookup = useLegLookup();
  useEnsureLegs(trip?.days ?? [], trip?.defaultMode ?? "walk");
  return useMemo(() => (trip ? computeTripStats(trip, lookup) : null), [trip, lookup]);
}
