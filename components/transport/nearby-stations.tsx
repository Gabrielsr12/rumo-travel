"use client";

import { TrainFront } from "lucide-react";
import { useEffect } from "react";
import { coordKey, haversine } from "@/lib/geo";
import { legKey, useLegs } from "@/lib/store/legs";
import type { LatLng, Station } from "@/lib/types";
import { cn, formatDistance, formatDuration } from "@/lib/utils";

const KIND: Record<Station["kind"], string> = {
  subway: "Metrô",
  train: "Trem",
  tram: "Bonde/VLT",
  light_rail: "VLT",
  bus_station: "Rodoviária",
  station: "Estação",
};

export function useNearbyStations(at: LatLng | null, enabled = true) {
  const ensure = useLegs((s) => s.ensureStations);
  const key = at ? coordKey(at) : "";
  const state = useLegs((s) => (key ? s.stations[key] : undefined));
  useEffect(() => {
    if (at && enabled) ensure(at);
  }, [key, enabled]); // eslint-disable-line react-hooks/exhaustive-deps
  const sorted =
    state?.status === "ok" && at
      ? [...state.stations].map((s) => ({ ...s, distanceM: haversine(at, s) })).sort((a, b) => a.distanceM - b.distanceM)
      : [];
  return { state, stations: sorted };
}

/** Real stations around a place (OpenStreetMap). Distances are straight-line and labelled as such. */
export function NearbyStations({ at, max = 3, className }: { at: LatLng; max?: number; className?: string }) {
  const { state, stations } = useNearbyStations(at);
  if (!state || state.status === "loading") {
    return <p className={cn("text-xs text-muted", className)}>Buscando estações próximas…</p>;
  }
  if (state.status === "error") return <p className={cn("text-xs text-muted", className)}>Não foi possível consultar estações próximas.</p>;
  if (!stations.length) return <p className={cn("text-xs text-muted", className)}>Nenhuma estação de metrô/trem num raio de 700 m.</p>;
  return (
    <ul className={cn("space-y-1.5", className)}>
      {stations.slice(0, max).map((s) => (
        <li key={s.id} className="flex items-center gap-2 text-[13px]">
          <span className="grid size-6 shrink-0 place-items-center rounded-md bg-sea/10 text-sea">
            <TrainFront className="size-3.5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{s.name}</span>
            <span className="block truncate text-[11.5px] text-muted">
              {KIND[s.kind]}
              {s.lines ? ` · linhas ${s.lines}` : ""}
              {s.operator ? ` · ${s.operator}` : ""}
            </span>
          </span>
          <StationWalk from={at} station={s} fallbackM={s.distanceM} />
        </li>
      ))}
    </ul>
  );
}

/** Walking time to a station from a real walking route (not estimated). */
function StationWalk({ from, station, fallbackM }: { from: LatLng; station: Station; fallbackM: number }) {
  const ensureLeg = useLegs((s) => s.ensureLeg);
  const leg = useLegs((s) => s.legs[legKey(from, station, "walk")]);
  useEffect(() => {
    ensureLeg(from, station, "walk");
  }, [from.lat, from.lng, station.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (leg?.status === "ok") {
    return (
      <span className="shrink-0 text-right text-[11.5px] font-semibold text-ink">
        {formatDistance(leg.route.distanceM)}
        <span className="block text-[10px] font-normal text-muted">{formatDuration(leg.route.durationS)} a pé</span>
      </span>
    );
  }
  return (
    <span className="shrink-0 text-right text-[11.5px] text-muted">
      {formatDistance(fallbackM)}
      <span className="block text-[10px]">{leg?.status === "loading" || !leg ? "calculando…" : "em linha reta"}</span>
    </span>
  );
}
