"use client";

import dynamic from "next/dynamic";
import type { MapViewProps } from "./types";

/* Leaflet touches `window`, so it's loaded client-side only. */
const LeafletMap = dynamic(() => import("./leaflet-map").then((m) => m.LeafletMap), {
  ssr: false,
  loading: () => <MapLoading />,
});

export function MapLoading() {
  return (
    <div className="grid h-full w-full place-items-center bg-[#eef0ec]">
      <div className="flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm font-semibold text-muted shadow-float">
        <span className="size-2 animate-pulse rounded-full bg-accent" /> Carregando mapa…
      </div>
    </div>
  );
}

export function MapView(props: MapViewProps) {
  return <LeafletMap {...props} />;
}
