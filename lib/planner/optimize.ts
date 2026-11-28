/* Visit-order optimisation (small TSP with a fixed start and optional fixed end).
   - ≤ 8 free stops: exact search over all permutations.
   - larger: nearest-neighbour seed + 2-opt / or-opt improvement.
   The objective is travel cost plus an optional penalty (opening hours, fixed times). */

export interface OptimizeInput {
  n: number;
  cost: (i: number, j: number) => number;
  fixedEnd?: boolean;
  penalty?: (order: number[]) => number;
}

export function pathCost(order: number[], cost: OptimizeInput["cost"]) {
  let c = 0;
  for (let k = 1; k < order.length; k++) c += cost(order[k - 1], order[k]);
  return c;
}

function* permutations(arr: number[]): Generator<number[]> {
  const a = arr.slice();
  const n = a.length;
  const c = new Array(n).fill(0);
  yield a.slice();
  let i = 0;
  while (i < n) {
    if (c[i] < i) {
      const j = i % 2 === 0 ? 0 : c[i];
      [a[j], a[i]] = [a[i], a[j]];
      yield a.slice();
      c[i]++;
      i = 0;
    } else {
      c[i] = 0;
      i++;
    }
  }
}

export function optimizeOrder({ n, cost, fixedEnd = false, penalty }: OptimizeInput): number[] {
  const identity = Array.from({ length: n }, (_, i) => i);
  if (n <= 2 || (fixedEnd && n <= 3)) return identity;
  const score = (o: number[]) => pathCost(o, cost) + (penalty ? penalty(o) : 0);
  const end = fixedEnd ? n - 1 : -1;
  const free = identity.filter((i) => i !== 0 && i !== end);
  const wrap = (mid: number[]) => (fixedEnd ? [0, ...mid, end] : [0, ...mid]);

  let best = identity;
  let bestScore = score(identity);

  if (free.length <= 8) {
    for (const p of permutations(free)) {
      const o = wrap(p);
      const s = score(o);
      if (s < bestScore - 1e-9) {
        best = o;
        bestScore = s;
      }
    }
    return best;
  }

  // Nearest-neighbour seed
  const remaining = new Set(free);
  const seed = [0];
  while (remaining.size) {
    const last = seed[seed.length - 1];
    let pick = -1;
    let pc = Infinity;
    for (const r of remaining) {
      const c = cost(last, r);
      if (c < pc) {
        pc = c;
        pick = r;
      }
    }
    seed.push(pick);
    remaining.delete(pick);
  }
  if (fixedEnd) seed.push(end);
  let cur = seed;
  let curScore = score(cur);

  // 2-opt + or-opt (move one stop) until no improvement
  const lo = 1;
  const hi = cur.length - (fixedEnd ? 2 : 1);
  let improved = true;
  let guard = 0;
  while (improved && guard++ < 200) {
    improved = false;
    for (let i = lo; i < hi; i++) {
      for (let j = i + 1; j <= hi; j++) {
        const cand = [...cur.slice(0, i), ...cur.slice(i, j + 1).reverse(), ...cur.slice(j + 1)];
        const s = score(cand);
        if (s < curScore - 1e-9) {
          cur = cand;
          curScore = s;
          improved = true;
        }
      }
    }
    for (let i = lo; i <= hi; i++) {
      for (let j = lo; j <= hi; j++) {
        if (i === j) continue;
        const cand = cur.slice();
        const [x] = cand.splice(i, 1);
        cand.splice(j, 0, x);
        const s = score(cand);
        if (s < curScore - 1e-9) {
          cur = cand;
          curScore = s;
          improved = true;
        }
      }
    }
  }
  return curScore < bestScore ? cur : best;
}
