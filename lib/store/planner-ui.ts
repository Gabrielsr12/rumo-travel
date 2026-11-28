"use client";

import { create } from "zustand";
import type { MapFocus } from "@/components/map/types";
import type { PlanSuggestion } from "../planner/suggest";
import type { CategoryId, GeocodeResult, LatLng, Place } from "../types";

export type PlannerTab = "roteiro" | "dia" | "descobrir";
export type SheetSnap = "peek" | "half" | "full";

interface PlannerUI {
  dayId: string | "all" | "inbox";
  tab: PlannerTab;
  selectedActivityId: string | null;
  category: CategoryId | null;
  poi: { status: "idle" | "loading" | "ok" | "error"; places: Place[]; error?: string; around?: LatLng };
  search: GeocodeResult[];
  selectedPoiId: string | null;
  preview: PlanSuggestion | null;
  focus: MapFocus | null;
  view: { center: LatLng; radiusM: number } | null;
  sheet: SheetSnap;
  fitNonce: number;

  set: (patch: Partial<Omit<PlannerUI, "set" | "reset">>) => void;
  reset: () => void;
  refit: () => void;
}

const initial = {
  dayId: "all" as const,
  tab: "roteiro" as PlannerTab,
  selectedActivityId: null,
  category: null,
  poi: { status: "idle" as const, places: [] },
  search: [],
  selectedPoiId: null,
  preview: null,
  focus: null,
  view: null,
  sheet: "half" as SheetSnap,
  fitNonce: 0,
};

export const usePlannerUI = create<PlannerUI>()((set) => ({
  ...initial,
  set: (patch) => set(patch),
  reset: () => set(initial),
  refit: () => set((s) => ({ fitNonce: s.fitNonce + 1 })),
}));
