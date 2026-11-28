/* Builds "Organizar melhor roteiro" and "Encontrar melhor caminho" suggestions from real
   distance matrices (OSRM/Mapbox). When a matrix can't be fetched, ordering falls back to
   straight-line distance and the suggestion is explicitly marked as such. */

import { haversine } from "../geo";
import { checkVisit } from "../opening-hours";
import { routingService } from "../services/api";
import { toMin, weekday } from "../time";
import type { Day, MatrixResult, RoutePreference, TransportMode } from "../types";
import { optimizeOrder, pathCost } from "./optimize";
import { modeOf, schedFor } from "./schedule";

export interface Metrics {
  travelS: number | null;
  distanceM: number | null;
  issues: number;
  /** legs whose time isn't in the matrix (e.g. transit) */
  pendingLegs: number;
}

export interface PlanSuggestion {
  kind: "order" | "path";
  preference?: RoutePreference;
  order: string[];
  modes: Record<string, TransportMode>;
  before: Metrics;
  after: Metrics;
  basis: "route" | "straight-line";
  changedOrder: boolean;
  changedModes: number;
  notes: string[];
}

type Mat = { dur: (i: number, j: number) => number | null; dist: (i: number, j: number) => number | null };

function fromMatrix(m: MatrixResult): Mat {
  return { dur: (i, j) => m.durations[i]?.[j] ?? null, dist: (i, j) => m.distances[i]?.[j] ?? null };
}

/** Simulate a day for a given order + per-leg durations and count hour / fixed-time problems. */
function countIssues(day: Day, order: number[], legSeconds: (i: number, j: number) => number | null) {
  const dow = weekday(day.date);
  let t = toMin(day.startTime) || 540;
  let issues = 0;
  order.forEach((idx, k) => {
    const a = day.items[idx];
    if (k > 0) t += Math.round((legSeconds(order[k - 1], idx) ?? 0) / 60);
    const fixed = a.fixedStart ? toMin(a.fixedStart) : NaN;
    if (isFinite(fixed)) {
      if (t > fixed) issues++;
      t = Math.max(t, fixed);
    }
    const check = checkVisit(schedFor(a.place.openingHours), dow, t, t + a.durationMin);
    if (check.kind !== "ok" && check.kind !== "unknown") issues++;
    t += a.durationMin;
  });
  return issues;
}

function shouldFixEnd(day: Day) {
  const first = day.items[0];
  const last = day.items[day.items.length - 1];
  if (!last || day.items.length < 3) return false;
  if (last.fixedStart) return true;
  if (["airport", "hotel"].includes(last.place.category)) return true;
  return first?.place.id === last.place.id;
}

function sum(order: number[], f: (i: number, j: number) => number | null) {
  let total = 0;
  for (let k = 1; k < order.length; k++) {
    const v = f(order[k - 1], order[k]);
    if (v == null) return null;
    total += v;
  }
  return total;
}

const straight = (day: Day) => (i: number, j: number) => haversine(day.items[i].place, day.items[j].place);

async function getMatrix(day: Day, mode: TransportMode): Promise<Mat | null> {
  if (mode === "transit") return null;
  try {
    return fromMatrix(await routingService.matrix(day.items.map((a) => a.place), mode));
  } catch {
    return null;
  }
}

/* ── Organizar melhor roteiro ─────────────────────────────── */

export async function suggestOrder(day: Day, defaultMode: TransportMode): Promise<PlanSuggestion | null> {
  const n = day.items.length;
  if (n < 3) return null;
  const counts = new Map<TransportMode, number>();
  day.items.slice(1).forEach((a) => counts.set(modeOf(a, defaultMode), (counts.get(modeOf(a, defaultMode)) ?? 0) + 1));
  const mainMode = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? defaultMode;
  const matrixMode: TransportMode = mainMode === "transit" ? "car" : mainMode;
  const mat = await getMatrix(day, matrixMode);
  const notes: string[] = [];
  const basis: PlanSuggestion["basis"] = mat ? "route" : "straight-line";
  if (!mat) notes.push("Não foi possível obter a matriz de rotas; a ordem foi calculada pela distância em linha reta.");
  if (mainMode === "transit") notes.push("Transporte público não tem matriz de tempos disponível; a ordem usa tempos de carro como aproximação de proximidade.");

  const legS = mat ? (i: number, j: number) => mat.dur(i, j) : () => null;
  const cost = mat ? (i: number, j: number) => mat.dur(i, j) ?? 1e7 : straight(day);
  const penaltyUnit = mat ? 7200 : 50000;
  const fixedEnd = shouldFixEnd(day);
  const order = optimizeOrder({ n, cost, fixedEnd, penalty: (o) => countIssues(day, o, legS) * penaltyUnit });
  const identity = day.items.map((_, i) => i);

  const metric = (o: number[]): Metrics => ({
    travelS: mat ? sum(o, mat.dur) : null,
    distanceM: mat ? sum(o, mat.dist) : null,
    issues: countIssues(day, o, legS),
    pendingLegs: 0,
  });
  const before = metric(identity);
  const after = metric(order);
  const changedOrder = order.some((v, i) => v !== i);
  if (!mat) {
    before.distanceM = null;
    after.distanceM = null;
    notes.push(`Linha reta: ${Math.round(pathCost(identity, cost) / 100) / 10} km → ${Math.round(pathCost(order, cost) / 100) / 10} km (não é distância de rota).`);
  }
  if (fixedEnd) notes.push("O primeiro e o último local foram mantidos no lugar.");
  else notes.push("O primeiro local foi mantido como ponto de partida.");

  return { kind: "order", order: order.map((i) => day.items[i].id), modes: {}, before, after, basis, changedOrder, changedModes: 0, notes };
}

/* ── Encontrar melhor caminho ─────────────────────────────── */

export async function suggestPath(
  day: Day,
  defaultMode: TransportMode,
  preference: RoutePreference,
  transitAvailable: boolean,
): Promise<PlanSuggestion> {
  const n = day.items.length;
  const [walk, bike, car] = await Promise.all([getMatrix(day, "walk"), getMatrix(day, "bike"), getMatrix(day, "car")]);
  if (!walk || !car) throw new Error("Não foi possível obter tempos de rota para comparar os meios de transporte. Tente novamente em instantes.");
  const mats: Partial<Record<TransportMode, Mat>> = { walk, car, ...(bike ? { bike } : {}) };
  const notes: string[] = [];
  if (!bike) notes.push("Tempos de bicicleta indisponíveis no momento; bicicleta não foi considerada.");

  /** Decide the mode for a leg i→j and the cost used for ordering. */
  const choose = (i: number, j: number): { mode: TransportMode; cost: number } => {
    const wd = walk.dur(i, j) ?? Infinity;
    const cd = car.dur(i, j) ?? Infinity;
    const bd = bike?.dur(i, j) ?? Infinity;
    switch (preference) {
      case "fastest": {
        const opts: [TransportMode, number][] = [["walk", wd], ["car", cd], ["bike", bd]];
        const [mode, cost] = opts.sort((a, b) => a[1] - b[1])[0];
        return { mode, cost };
      }
      case "shortest": {
        const opts: [TransportMode, number][] = [
          ["walk", walk.dist(i, j) ?? Infinity],
          ["car", car.dist(i, j) ?? Infinity],
          ["bike", bike?.dist(i, j) ?? Infinity],
        ];
        // tie-break toward walking: equal distance, cheaper and simpler
        const [mode, cost] = opts.sort((a, b) => a[1] - b[1] || (a[0] === "walk" ? -1 : 1))[0];
        return { mode, cost };
      }
      case "cheapest": {
        if (wd <= 25 * 60) return { mode: "walk", cost: wd };
        if (transitAvailable) return { mode: "transit", cost: cd * 1.6 };
        if (isFinite(bd)) return { mode: "bike", cost: bd };
        return { mode: "walk", cost: wd };
      }
      case "comfort": {
        if (wd <= 12 * 60) return { mode: "walk", cost: wd };
        if (transitAvailable && cd > 15 * 60) return { mode: "transit", cost: cd * 1.6 };
        return { mode: "car", cost: cd };
      }
    }
  };

  const fixedEnd = shouldFixEnd(day);
  const legS = (i: number, j: number) => {
    const c = choose(i, j);
    return c.mode === "transit" ? null : mats[c.mode]?.dur(i, j) ?? null;
  };
  const order = optimizeOrder({
    n,
    cost: (i, j) => choose(i, j).cost,
    fixedEnd,
    penalty: (o) => countIssues(day, o, (i, j) => legS(i, j) ?? (car.dur(i, j) ?? 0) * 1.6) * 7200,
  });

  const modes: Record<string, TransportMode> = {};
  let travelS = 0;
  let distanceM = 0;
  let pending = 0;
  for (let k = 1; k < order.length; k++) {
    const c = choose(order[k - 1], order[k]);
    modes[day.items[order[k]].id] = c.mode;
    const m = mats[c.mode];
    if (!m) {
      pending++;
      continue;
    }
    travelS += m.dur(order[k - 1], order[k]) ?? 0;
    distanceM += m.dist(order[k - 1], order[k]) ?? 0;
  }

  // "before" using the modes currently set on each activity
  let bTravel = 0;
  let bDist = 0;
  let bPending = 0;
  for (let k = 1; k < n; k++) {
    const m = mats[modeOf(day.items[k], defaultMode)];
    if (!m) {
      bPending++;
      continue;
    }
    bTravel += m.dur(k - 1, k) ?? 0;
    bDist += m.dist(k - 1, k) ?? 0;
  }
  const identity = day.items.map((_, i) => i);
  const before: Metrics = {
    travelS: bTravel,
    distanceM: bDist,
    issues: countIssues(day, identity, (i, j) => mats[modeOf(day.items[j], defaultMode)]?.dur(i, j) ?? null),
    pendingLegs: bPending,
  };
  const after: Metrics = { travelS, distanceM, issues: countIssues(day, order, legS), pendingLegs: pending };
  if (pending) notes.push(`${pending} trecho(s) em transporte público: o tempo real é calculado ao aplicar (via provedor de transporte).`);
  if ((preference === "cheapest" || preference === "comfort") && !transitAvailable) {
    notes.push("Transporte público não está configurado; a sugestão usa apenas caminhada, bicicleta e carro.");
  }
  if (preference === "comfort") notes.push("Baldeações só podem ser comparadas com dados de transporte público por trecho.");

  const changedModes = day.items.slice(1).filter((a) => modes[a.id] && modes[a.id] !== modeOf(a, defaultMode)).length;
  return {
    kind: "path",
    preference,
    order: order.map((i) => day.items[i].id),
    modes,
    before,
    after,
    basis: "route",
    changedOrder: order.some((v, i) => v !== i),
    changedModes,
    notes,
  };
}
