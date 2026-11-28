import { describe, expect, it } from "vitest";
import { buildSampleTrip } from "../data/sample-trip";
import { PARIS } from "../data/places";
import { haversine } from "../geo";
import { checkVisit, parseOpeningHours } from "../opening-hours";
import { makeActivity, makeDays } from "../trip-factory";
import type { Day, LegState, LatLng, TransportMode } from "../types";
import { computeAlerts } from "./alerts";
import { optimizeOrder, pathCost } from "./optimize";
import { computeSchedule } from "./schedule";
import { computeTripStats } from "./stats";

describe("opening hours", () => {
  it("parses ranges, off days and lists", () => {
    const s = parseOpeningHours("Mo,Th,Sa,Su 09:00-18:00; We,Fr 09:00-21:00; Tu off")!;
    expect(s[2]).toEqual([]); // Tuesday
    expect(s[3]).toEqual([[540, 1260]]); // Wednesday
    expect(s[0]).toEqual([[540, 1080]]); // Sunday
  });
  it("handles wrap-around day ranges and overrides", () => {
    const s = parseOpeningHours("Mo-Su 10:00-18:00; Mo off")!;
    expect(s[1]).toEqual([]);
    expect(s[6]).toEqual([[600, 1080]]);
    const w = parseOpeningHours("Fr-Mo 08:00-12:00")!;
    expect(w[5].length && w[6].length && w[0].length && w[1].length).toBeTruthy();
    expect(w[3]).toEqual([]);
  });
  it("returns null for syntax it does not understand", () => {
    expect(parseOpeningHours("Jan-Mar Mo-Fr 09:00-17:00")).toBeNull();
    expect(parseOpeningHours("sunrise-sunset")).toBeNull();
  });
  it("checks visits", () => {
    const s = parseOpeningHours("Mo-Su 09:00-18:00");
    expect(checkVisit(s, 1, 600, 700).kind).toBe("ok");
    expect(checkVisit(s, 1, 1020, 1110)).toEqual({ kind: "after_close", closesAt: 1080 });
    expect(checkVisit(s, 1, 1100, 1160)).toEqual({ kind: "arrive_after_close", closesAt: 1080 });
    expect(checkVisit(s, 1, 480, 600)).toEqual({ kind: "before_open", opensAt: 540 });
    expect(checkVisit(null, 1, 0, 10).kind).toBe("unknown");
    const night = parseOpeningHours("Mo-Su 18:00-02:00");
    expect(checkVisit(night, 2, 30, 90).kind).toBe("ok"); // 00:30 on Tuesday, open since Monday
  });
});

describe("optimizeOrder", () => {
  const pts: LatLng[] = [
    { lat: 0, lng: 0 },
    { lat: 0, lng: 3 },
    { lat: 0, lng: 1 },
    { lat: 0, lng: 2 },
  ];
  const cost = (i: number, j: number) => haversine(pts[i], pts[j]);

  it("finds the obvious line order with a fixed start", () => {
    expect(optimizeOrder({ n: 4, cost })).toEqual([0, 2, 3, 1]);
  });
  it("keeps the end fixed when asked", () => {
    const o = optimizeOrder({ n: 4, cost, fixedEnd: true });
    expect(o[0]).toBe(0);
    expect(o[3]).toBe(3);
  });
  it("respects penalties", () => {
    // Forbid visiting 1 before 3
    const o = optimizeOrder({ n: 4, cost, penalty: (ord) => (ord.indexOf(1) < ord.indexOf(3) ? 1e9 : 0) });
    expect(o.indexOf(3)).toBeLessThan(o.indexOf(1));
  });
  it("improves large instances with the heuristic and never gets worse", () => {
    const many: LatLng[] = Array.from({ length: 14 }, (_, i) => ({ lat: Math.sin(i * 7) * 0.05, lng: Math.cos(i * 3) * 0.05 }));
    const c = (i: number, j: number) => haversine(many[i], many[j]);
    const identity = many.map((_, i) => i);
    const o = optimizeOrder({ n: many.length, cost: c });
    expect(new Set(o).size).toBe(many.length);
    expect(o[0]).toBe(0);
    expect(pathCost(o, c)).toBeLessThanOrEqual(pathCost(identity, c));
  });
});

const fakeLegs =
  (minutesPerKm: number, missing = false) =>
  (from: LatLng, to: LatLng, mode: TransportMode): LegState => {
    if (missing) return { status: "unavailable", reason: "x" };
    const d = haversine(from, to) * 1.3;
    return { status: "ok", route: { mode, distanceM: d, durationS: (d / 1000) * minutesPerKm * 60, geometry: [], provider: "osrm" } };
  };

describe("schedule & alerts", () => {
  const baseDay = (): Day => ({ ...makeDays("2027-06-14", "2027-06-14")[0], startTime: "09:00" }); // Monday

  it("chains arrival, fixed start and duration", () => {
    const day = baseDay();
    day.items = [makeActivity(PARIS.hotel, { durationMin: 30 }), makeActivity(PARIS.louvre, { durationMin: 120, fixedStart: "11:00" })];
    const s = computeSchedule(day, "walk", fakeLegs(12));
    expect(s.items[0].start).toBe(540);
    expect(s.items[1].arrival).toBeGreaterThan(570);
    expect(s.items[1].start).toBe(660);
    expect(s.items[1].waitMin).toBeGreaterThan(0);
    expect(s.items[1].end).toBe(780);
  });

  it("never invents travel time when no route exists", () => {
    const day = baseDay();
    day.items = [makeActivity(PARIS.hotel, { durationMin: 30 }), makeActivity(PARIS.eiffel, { durationMin: 60 })];
    const s = computeSchedule(day, "transit", fakeLegs(12, true));
    expect(s.items[1].leg?.travelMin).toBeNull();
    expect(s.items[1].leg?.distanceM).toBeNull();
    expect(s.unknownLegs).toBe(1);
    const alerts = computeAlerts(day, s);
    expect(alerts.some((a) => a.title.includes("sem dados de rota"))).toBe(true);
  });

  it("flags a museum closed on the visit day (Carnavalet on Monday)", () => {
    const day = baseDay();
    day.items = [makeActivity(PARIS.hotel), makeActivity(PARIS.carnavalet)];
    const alerts = computeAlerts(day, computeSchedule(day, "walk", fakeLegs(12)));
    expect(alerts[0].level).toBe("danger");
    expect(alerts[0].title).toContain("não abre neste dia");
  });

  it("flags arriving after closing time", () => {
    const day = baseDay();
    day.startTime = "17:30";
    day.items = [makeActivity(PARIS.hotel, { durationMin: 40 }), makeActivity(PARIS.rodin, { durationMin: 60 })];
    day.date = "2027-06-15"; // Tuesday: Rodin open until 18:30
    const alerts = computeAlerts(day, computeSchedule(day, "walk", fakeLegs(12)));
    expect(alerts.some((a) => a.title.includes("fecha às 18:30"))).toBe(true);
  });

  it("flags lateness versus fixed start", () => {
    const day = baseDay();
    day.items = [makeActivity(PARIS.cdg, { durationMin: 60 }), makeActivity(PARIS.eiffel, { fixedStart: "09:30" })];
    const alerts = computeAlerts(day, computeSchedule(day, "car", fakeLegs(2)));
    expect(alerts.some((a) => a.title.startsWith("Atraso"))).toBe(true);
  });
});

describe("sample trip", () => {
  it("is consistent and produces stats", () => {
    const trip = buildSampleTrip();
    expect(trip.days).toHaveLength(4);
    expect(trip.days[0].date).toBe("2027-06-12");
    const stats = computeTripStats(trip, fakeLegs(12));
    expect(stats.days).toBe(4);
    expect(stats.places).toBeGreaterThanOrEqual(8);
    expect(stats.places).toBeLessThanOrEqual(25);
    expect(stats.totalDistanceM).toBeGreaterThan(0);
  });
  it("day 1 has a better order available", () => {
    const trip = buildSampleTrip();
    const day = trip.days[0];
    const c = (i: number, j: number) => haversine(day.items[i].place, day.items[j].place);
    const identity = day.items.map((_, i) => i);
    const o = optimizeOrder({ n: day.items.length, cost: c });
    expect(pathCost(o, c)).toBeLessThan(pathCost(identity, c));
  });
});
