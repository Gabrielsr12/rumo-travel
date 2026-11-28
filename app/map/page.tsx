"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useHydrated } from "@/components/layout/store-hydrator";
import { MapLoading } from "@/components/map/map-view";
import { useTrips } from "@/lib/store/trips";

/** /map → opens the most recently edited trip in map mode. */
export default function MapRedirect() {
  const router = useRouter();
  const hydrated = useHydrated();
  const trips = useTrips((s) => s.trips);
  useEffect(() => {
    if (!hydrated) return;
    const latest = Object.values(trips).sort((a, b) => b.updatedAt - a.updatedAt)[0];
    router.replace(latest ? `/trips/${latest.id}/plan` : "/trips/new");
  }, [hydrated, trips, router]);
  return (
    <div className="h-dvh">
      <MapLoading />
    </div>
  );
}
