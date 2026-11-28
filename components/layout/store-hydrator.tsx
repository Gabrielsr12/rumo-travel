"use client";

import { useEffect } from "react";
import { useTrips } from "@/lib/store/trips";

/** Rehydrates persisted trips on the client only (avoids SSR/localStorage mismatches). */
export function StoreHydrator() {
  useEffect(() => {
    void useTrips.persist.rehydrate();
  }, []);
  return null;
}

export function useHydrated() {
  return useTrips((s) => s.hydrated);
}
