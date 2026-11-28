"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { buildSampleTrip } from "../data/sample-trip";
import type { ItineraryTemplate } from "../data/itineraries";
import { makeActivity, makeDays, makeTrip } from "../trip-factory";
import type { Activity, Budget, Expense, Place, Trip, TransportMode } from "../types";
import { uid } from "../utils";

/** A container is a day id or the literal "inbox" (lugares sem dia definido). */
export type ContainerId = string | "inbox";

type NewTripInput = Parameters<typeof makeTrip>[0];

interface TripsState {
  trips: Record<string, Trip>;
  order: string[];
  seeded: boolean;
  hydrated: boolean;

  seedIfEmpty: () => void;
  restoreSample: () => string;
  createTrip: (input: NewTripInput) => string;
  deleteTrip: (id: string) => void;
  updateTrip: (id: string, patch: Partial<Pick<Trip, "name" | "defaultMode" | "destination">>) => void;
  setDates: (id: string, startDate: string, endDate: string) => void;

  addActivity: (tripId: string, to: ContainerId, place: Place, opts?: Partial<Omit<Activity, "id" | "place">>) => string;
  addTemplate: (tripId: string, template: ItineraryTemplate, startDayIndex: number | "inbox") => number;
  removeActivity: (tripId: string, activityId: string) => void;
  updateActivity: (tripId: string, activityId: string, patch: Partial<Omit<Activity, "id">>) => void;
  moveActivity: (tripId: string, activityId: string, to: ContainerId, toIndex?: number) => void;
  reorder: (tripId: string, container: ContainerId, orderedIds: string[]) => void;
  applyPlan: (tripId: string, dayId: string, orderedIds: string[], modes?: Record<string, TransportMode>) => void;
  setDayStart: (tripId: string, dayId: string, time: string) => void;

  setBudget: (tripId: string, patch: Partial<Omit<Budget, "expenses">>) => void;
  addExpense: (tripId: string, e: Omit<Expense, "id">) => void;
  updateExpense: (tripId: string, id: string, patch: Partial<Omit<Expense, "id">>) => void;
  removeExpense: (tripId: string, id: string) => void;
}

function listOf(trip: Trip, c: ContainerId): Activity[] | undefined {
  if (c === "inbox") return trip.inbox;
  return trip.days.find((d) => d.id === c)?.items;
}

function findActivity(trip: Trip, activityId: string): { list: Activity[]; index: number } | null {
  for (const list of [trip.inbox, ...trip.days.map((d) => d.items)]) {
    const index = list.findIndex((a) => a.id === activityId);
    if (index >= 0) return { list, index };
  }
  return null;
}

export const useTrips = create<TripsState>()(
  persist(
    (set, get) => {
      /** Copy-on-write update of one trip. */
      const mutate = (id: string, fn: (t: Trip) => void) =>
        set((s) => {
          const current = s.trips[id];
          if (!current) return s;
          const t = structuredClone(current);
          fn(t);
          t.updatedAt = Date.now();
          return { trips: { ...s.trips, [id]: t } };
        });

      return {
        trips: {},
        order: [],
        seeded: false,
        hydrated: false,

        seedIfEmpty() {
          const s = get();
          if (s.seeded) return;
          if (s.order.length === 0) {
            const t = buildSampleTrip();
            set({ trips: { [t.id]: t }, order: [t.id], seeded: true });
          } else set({ seeded: true });
        },

        restoreSample() {
          const t = buildSampleTrip();
          set((s) => ({ trips: { ...s.trips, [t.id]: t }, order: [t.id, ...s.order] }));
          return t.id;
        },

        createTrip(input) {
          const t = makeTrip(input);
          set((s) => ({ trips: { ...s.trips, [t.id]: t }, order: [t.id, ...s.order] }));
          return t.id;
        },

        deleteTrip(id) {
          set((s) => {
            const { [id]: _removed, ...rest } = s.trips;
            return { trips: rest, order: s.order.filter((x) => x !== id) };
          });
        },

        updateTrip(id, patch) {
          mutate(id, (t) => Object.assign(t, patch));
        },

        setDates(id, startDate, endDate) {
          mutate(id, (t) => {
            const next = makeDays(startDate, endDate, t.days);
            const kept = new Set(next.map((d) => d.id));
            // Activities from days that no longer exist go back to the inbox — never silently dropped.
            for (const d of t.days) if (!kept.has(d.id)) t.inbox.push(...d.items);
            t.days = next;
            t.startDate = startDate;
            t.endDate = endDate;
          });
        },

        addActivity(tripId, to, place, opts) {
          const a = makeActivity(place, opts);
          mutate(tripId, (t) => {
            (listOf(t, to) ?? t.inbox).push(a);
          });
          return a.id;
        },

        addTemplate(tripId, template, startDayIndex) {
          let count = 0;
          mutate(tripId, (t) => {
            template.days.forEach((day, i) => {
              const target = startDayIndex === "inbox" ? t.inbox : t.days[startDayIndex + i]?.items ?? t.inbox;
              for (const p of day.places) {
                target.push(makeActivity(p));
                count++;
              }
            });
          });
          return count;
        },

        removeActivity(tripId, activityId) {
          mutate(tripId, (t) => {
            const f = findActivity(t, activityId);
            if (f) f.list.splice(f.index, 1);
          });
        },

        updateActivity(tripId, activityId, patch) {
          mutate(tripId, (t) => {
            const f = findActivity(t, activityId);
            if (f) f.list[f.index] = { ...f.list[f.index], ...patch };
          });
        },

        moveActivity(tripId, activityId, to, toIndex) {
          mutate(tripId, (t) => {
            const f = findActivity(t, activityId);
            const target = listOf(t, to);
            if (!f || !target) return;
            const [a] = f.list.splice(f.index, 1);
            const i = toIndex == null ? target.length : Math.max(0, Math.min(toIndex, target.length));
            target.splice(i, 0, a);
          });
        },

        reorder(tripId, container, orderedIds) {
          mutate(tripId, (t) => {
            const list = listOf(t, container);
            if (!list) return;
            const byId = new Map(list.map((a) => [a.id, a]));
            const next = orderedIds.map((id) => byId.get(id)).filter((a): a is Activity => !!a);
            if (next.length !== list.length) return; // ids mismatch — ignore rather than lose items
            list.splice(0, list.length, ...next);
          });
        },

        applyPlan(tripId, dayId, orderedIds, modes) {
          mutate(tripId, (t) => {
            const day = t.days.find((d) => d.id === dayId);
            if (!day) return;
            const byId = new Map(day.items.map((a) => [a.id, a]));
            const next = orderedIds.map((id) => byId.get(id)).filter((a): a is Activity => !!a);
            if (next.length !== day.items.length) return;
            day.items = next.map((a) => (modes?.[a.id] ? { ...a, travelMode: modes[a.id] } : a));
          });
        },

        setDayStart(tripId, dayId, time) {
          mutate(tripId, (t) => {
            const d = t.days.find((x) => x.id === dayId);
            if (d) d.startTime = time;
          });
        },

        setBudget(tripId, patch) {
          mutate(tripId, (t) => Object.assign(t.budget, patch));
        },
        addExpense(tripId, e) {
          mutate(tripId, (t) => {
            t.budget.expenses.push({ ...e, id: uid("exp") });
          });
        },
        updateExpense(tripId, id, patch) {
          mutate(tripId, (t) => {
            const i = t.budget.expenses.findIndex((x) => x.id === id);
            if (i >= 0) t.budget.expenses[i] = { ...t.budget.expenses[i], ...patch };
          });
        },
        removeExpense(tripId, id) {
          mutate(tripId, (t) => {
            t.budget.expenses = t.budget.expenses.filter((x) => x.id !== id);
          });
        },
      };
    },
    {
      name: "rumo-trips-v1",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({ trips: s.trips, order: s.order, seeded: s.seeded }),
      onRehydrateStorage: () => () => {
        useTrips.setState({ hydrated: true });
        useTrips.getState().seedIfEmpty();
      },
    },
  ),
);

export function useTrip(id: string | undefined) {
  return useTrips((s) => (id ? s.trips[id] : undefined));
}

/** All activities of a trip, flattened, with their container. */
export function allActivities(trip: Trip) {
  return [
    ...trip.days.flatMap((d, i) => d.items.map((a) => ({ activity: a, dayId: d.id, dayIndex: i }))),
    ...trip.inbox.map((a) => ({ activity: a, dayId: "inbox" as const, dayIndex: -1 })),
  ];
}
