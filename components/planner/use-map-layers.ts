"use client";

import { useMemo } from "react";
import type { MapMarker, MapRoute } from "@/components/map/types";
import { useNearbyStations } from "@/components/transport/nearby-stations";
import { CATEGORIES } from "@/lib/categories";
import { dayColor } from "@/lib/day-colors";
import type { DaySchedule } from "@/lib/planner/schedule";
import { usePlannerUI } from "@/lib/store/planner-ui";
import { MODES } from "@/lib/transport";
import type { Trip } from "@/lib/types";
import { geocodeToPlace } from "../places/place-search";

export function useMapLayers(trip: Trip, schedules: DaySchedule[]) {
  const ui = usePlannerUI();
  const selected = useMemo(() => {
    if (!ui.selectedActivityId) return null;
    return [...trip.inbox, ...trip.days.flatMap((d) => d.items)].find((a) => a.id === ui.selectedActivityId) ?? null;
  }, [trip, ui.selectedActivityId]);
  const { stations } = useNearbyStations(selected?.place ?? null, !!selected);

  return useMemo(() => {
    const markers: MapMarker[] = [];
    const routes: MapRoute[] = [];
    const showAll = ui.dayId === "all";
    const preview = ui.preview;

    trip.days.forEach((day, di) => {
      if (!showAll && ui.dayId !== day.id) return;
      const sched = schedules[di];
      const color = dayColor(di);
      const previewing = preview && ui.dayId === day.id;
      day.items.forEach((a, i) => {
        const label = previewing ? String(preview.order.indexOf(a.id) + 1) : String(i + 1);
        markers.push({
          id: `stop:${a.id}`,
          lat: a.place.lat,
          lng: a.place.lng,
          title: a.title || a.place.name,
          variant: "stop",
          label,
          color,
          selected: ui.selectedActivityId === a.id,
        });
        if (i === 0 || previewing) return;
        const leg = sched?.items[i]?.leg;
        const prev = day.items[i - 1].place;
        const st = leg?.state;
        if (st?.status === "ok" && st.route.geometry.length > 1) {
          routes.push({
            id: `leg:${a.id}:${leg!.mode}`,
            coords: st.route.geometry,
            color: showAll ? color : MODES[leg!.mode].color,
            dash: MODES[leg!.mode].dash,
          });
        } else {
          routes.push({ id: `est:${a.id}`, coords: [[prev.lat, prev.lng], [a.place.lat, a.place.lng]], color, estimated: true });
        }
      });
      if (previewing) {
        const byId = new Map(day.items.map((a) => [a.id, a.place]));
        const coords = preview.order.map((id) => byId.get(id)).filter(Boolean).map((p) => [p!.lat, p!.lng] as [number, number]);
        routes.push({ id: `preview:${day.id}`, coords, color: "#EC542D", dash: "8 8", preview: true, weight: 4 });
      }
    });

    if (showAll || ui.dayId === "inbox") {
      trip.inbox.forEach((a) =>
        markers.push({
          id: `stop:${a.id}`,
          lat: a.place.lat,
          lng: a.place.lng,
          title: `${a.title || a.place.name} (sem dia)`,
          variant: "poi",
          emoji: CATEGORIES[a.place.category].emoji,
          selected: ui.selectedActivityId === a.id,
        }),
      );
    }

    for (const p of ui.poi.places) {
      markers.push({ id: `poi:${p.id}`, lat: p.lat, lng: p.lng, title: p.name, variant: "poi", emoji: CATEGORIES[p.category].emoji, selected: ui.selectedPoiId === p.id });
    }
    for (const r of ui.search) {
      const p = geocodeToPlace(r);
      markers.push({ id: `search:${p.id}`, lat: r.lat, lng: r.lng, title: r.name, variant: "search", emoji: "🔎", selected: ui.selectedPoiId === p.id });
    }
    for (const s of stations.slice(0, 4)) {
      markers.push({ id: `station:${s.id}`, lat: s.lat, lng: s.lng, title: `${s.name}${s.lines ? ` · ${s.lines}` : ""}`, variant: "station", emoji: "🚇" });
    }
    return { markers, routes };
  }, [trip, schedules, ui.dayId, ui.preview, ui.selectedActivityId, ui.poi.places, ui.search, ui.selectedPoiId, stations]);
}
