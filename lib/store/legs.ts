"use client";

import { create } from "zustand";
import { coordKey } from "../geo";
import { routingService, transitService } from "../services/api";
import type { LatLng, LegState, Station, TransportMode } from "../types";

export function legKey(from: LatLng, to: LatLng, mode: TransportMode) {
  return `${mode}|${coordKey(from)}|${coordKey(to)}`;
}

export type StationsState = { status: "loading" } | { status: "ok"; stations: Station[] } | { status: "error"; message: string };

interface LegsState {
  legs: Record<string, LegState>;
  stations: Record<string, StationsState>;
  ensureLeg: (from: LatLng, to: LatLng, mode: TransportMode) => void;
  retryLeg: (from: LatLng, to: LatLng, mode: TransportMode) => void;
  ensureStations: (at: LatLng) => void;
}

/* Small request queue so a 10-stop day doesn't fire 40 requests at once
   (public OSRM/Overpass servers have fair-use limits). */
const MAX_CONCURRENT = 3;
let active = 0;
const queue: (() => Promise<void>)[] = [];
function schedule(task: () => Promise<void>) {
  queue.push(task);
  pump();
}
function pump() {
  while (active < MAX_CONCURRENT && queue.length) {
    const task = queue.shift()!;
    active++;
    task().finally(() => {
      active--;
      pump();
    });
  }
}

export const useLegs = create<LegsState>()((set, get) => ({
  legs: {},
  stations: {},

  ensureLeg(from, to, mode) {
    const key = legKey(from, to, mode);
    const existing = get().legs[key];
    if (existing && existing.status !== "error") return;
    if (existing?.status === "error") return; // errors are retried explicitly via retryLeg
    get().retryLeg(from, to, mode);
  },

  retryLeg(from, to, mode) {
    const key = legKey(from, to, mode);
    if (get().legs[key]?.status === "loading") return;
    set((s) => ({ legs: { ...s.legs, [key]: { status: "loading" } } }));
    if (coordKey(from) === coordKey(to)) {
      set((s) => ({
        legs: { ...s.legs, [key]: { status: "ok", route: { mode, distanceM: 0, durationS: 0, geometry: [[from.lat, from.lng]], provider: "osrm" } } },
      }));
      return;
    }
    schedule(async () => {
      let next: LegState;
      try {
        const res = await routingService.route(from, to, mode);
        next = res.status === "ok" ? { status: "ok", route: res.route } : { status: "unavailable", reason: res.reason };
      } catch (e) {
        next = { status: "error", message: (e as Error).message || "Falha ao calcular rota" };
      }
      set((s) => ({ legs: { ...s.legs, [key]: next } }));
    });
  },

  ensureStations(at) {
    const key = coordKey(at);
    const cur = get().stations[key];
    if (cur && cur.status !== "error") return;
    set((s) => ({ stations: { ...s.stations, [key]: { status: "loading" } } }));
    schedule(async () => {
      let next: StationsState;
      try {
        next = { status: "ok", stations: await transitService.nearbyStations(at) };
      } catch (e) {
        next = { status: "error", message: (e as Error).message };
      }
      set((s) => ({ stations: { ...s.stations, [key]: next } }));
    });
  },
}));
