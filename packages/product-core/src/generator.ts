import { DAILY_PUZZLE_BANK, type WeekdaySlotKey } from "./dailyBank";
import { getNeighbors4, hasUniqueSolution, solveStarBattle } from "./solver";
import {
  DIFFICULTY_SPECS,
  type BoardSize,
  type CompactPuzzleSeed,
  type DifficultyId,
  type StarBattlePuzzle,
  type StarsPerUnit,
} from "./types";

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

function mapCoord(row: number, col: number, size: number, symmetry: number): [number, number] {
  let r = row;
  let c = col;
  const rot = symmetry & 3;
  for (let k = 0; k < rot; k += 1) {
    const nr = c;
    const nc = size - 1 - r;
    r = nr;
    c = nc;
  }
  if ((symmetry & 4) !== 0) {
    c = size - 1 - c;
  }
  return [r, c];
}

export function decodeRegions(encoded: string): number[] {
  const out = new Array<number>(encoded.length);
  for (let i = 0; i < encoded.length; i += 1) {
    out[i] = encoded.charCodeAt(i) - 48;
  }
  return out;
}

export function canonicalizeRegions(regions: readonly number[]): number[] {
  const map = new Map<number, number>();
  let next = 0;
  return regions.map((r) => {
    let mapped = map.get(r);
    if (mapped === undefined) {
      mapped = next++;
      map.set(r, mapped);
    }
    return mapped;
  });
}

export function applyDihedralSymmetry(
  size: BoardSize,
  regions: readonly number[],
  solution: readonly number[],
  symmetry: number,
): { regions: number[]; solution: number[] } {
  const sym = ((symmetry % 8) + 8) % 8;
  if (sym === 0) {
    return {
      regions: canonicalizeRegions(regions),
      solution: [...solution].sort((a, b) => a - b),
    };
  }
  const total = size * size;
  const nextRegions = new Array<number>(total).fill(0);
  for (let i = 0; i < total; i += 1) {
    const r = Math.floor(i / size);
    const c = i % size;
    const [nr, nc] = mapCoord(r, c, size, sym);
    nextRegions[nr * size + nc] = regions[i] ?? 0;
  }
  const nextSolution = solution
    .map((idx) => {
      const r = Math.floor(idx / size);
      const c = idx % size;
      const [nr, nc] = mapCoord(r, c, size, sym);
      return nr * size + nc;
    })
    .sort((a, b) => a - b);

  return {
    regions: canonicalizeRegions(nextRegions),
    solution: nextSolution,
  };
}

const WEEKDAY_SLOTS: readonly WeekdaySlotKey[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export function parseDateKeyUtc(dateKey: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    return new Date(Date.UTC(2026, 0, 1));
  }
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

export function getDailyPuzzle(dateKey: string): StarBattlePuzzle {
  const dt = parseDateKeyUtc(dateKey);
  const weekday = dt.getUTCDay();
  const slotKey = WEEKDAY_SLOTS[weekday] ?? "mon";
  const pool = DAILY_PUZZLE_BANK[slotKey];

  const epochMs = Date.UTC(2026, 0, 1);
  const dayOffset = Math.floor((dt.getTime() - epochMs) / 86_400_000);
  const weekNumber = Math.floor(dayOffset / 7);
  const cycleLen = pool.length * 8;
  const normalizedWeek = ((weekNumber % cycleLen) + cycleLen) % cycleLen;
  const seedIdx = normalizedWeek % pool.length;
  const symmetry = Math.floor(normalizedWeek / pool.length) % 8;

  const seed = pool[seedIdx]!;
  const transformed = applyDihedralSymmetry(
    seed.size,
    decodeRegions(seed.regions),
    seed.solution,
    symmetry,
  );

  return {
    id: `daily-${dateKey}`,
    mode: "daily",
    dateKey,
    difficulty: seed.difficulty,
    size: seed.size,
    starsPerUnit: seed.starsPerUnit,
    regions: transformed.regions,
    solution: transformed.solution,
  };
}

function isRegionConnected(size: number, regions: readonly number[], targetReg: number): boolean {
  const total = size * size;
  let start = -1;
  let count = 0;
  for (let i = 0; i < total; i += 1) {
    if (regions[i] === targetReg) {
      if (start === -1) start = i;
      count += 1;
    }
  }
  if (count === 0) return false;
  const visited = new Uint8Array(total);
  const stack = [start];
  visited[start] = 1;
  let seen = 0;
  while (stack.length > 0) {
    const cur = stack.pop()!;
    seen += 1;
    for (const nb of getNeighbors4(cur, size)) {
      if (!visited[nb] && regions[nb] === targetReg) {
        visited[nb] = 1;
        stack.push(nb);
      }
    }
  }
  return seen === count;
}

function generateStarPlacement(
  size: number,
  k: StarsPerUnit,
  rng: () => number,
): number[] | null {
  const colCounts = new Int8Array(size);
  const placed: number[] = [];
  const prevRowCols: number[][] = Array.from({ length: size }, () => []);

  function bt(row: number, chosen: number[], minCol: number): boolean {
    if (row === size) return true;
    if (chosen.length === k) {
      prevRowCols[row] = [...chosen];
      return bt(row + 1, [], 0);
    }
    const cols: number[] = [];
    for (let c = minCol; c < size; c += 1) {
      if ((colCounts[c] ?? 0) >= k) continue;
      let ok = true;
      if (row > 0) {
        for (const pc of prevRowCols[row - 1]!) {
          if (Math.abs(pc - c) <= 1) {
            ok = false;
            break;
          }
        }
      }
      if (ok) cols.push(c);
    }
    shuffle(cols, rng);
    for (const c of cols) {
      colCounts[c] = (colCounts[c] ?? 0) + 1;
      chosen.push(c);
      placed.push(row * size + c);
      if (bt(row, chosen, c + 2)) return true;
      placed.pop();
      chosen.pop();
      colCounts[c] = (colCounts[c] ?? 0) - 1;
    }
    return false;
  }

  if (!bt(0, [], 0)) return null;
  return placed.sort((a, b) => a - b);
}

function buildOrganicRegions(
  size: number,
  k: StarsPerUnit,
  stars: readonly number[],
  rng: () => number,
): number[] | null {
  const total = size * size;
  const protoCount = stars.length;
  const proto = new Int16Array(total).fill(-1);
  const frontiers: number[][] = Array.from({ length: protoCount }, () => []);

  for (let i = 0; i < protoCount; i += 1) {
    const s = stars[i]!;
    proto[s] = i;
    frontiers[i]!.push(s);
  }
  let unassigned = total - protoCount;
  while (unassigned > 0) {
    const candidates: number[] = [];
    for (let i = 0; i < protoCount; i += 1) {
      if (frontiers[i]!.length > 0) candidates.push(i);
    }
    if (candidates.length === 0) break;
    const reg = candidates[Math.floor(rng() * candidates.length)]!;
    const regFrontier = frontiers[reg]!;
    const fIdx = Math.floor(rng() * regFrontier.length);
    const cell = regFrontier[fIdx]!;
    const nbs = getNeighbors4(cell, size).filter((n) => proto[n] === -1);
    if (nbs.length === 0) {
      regFrontier.splice(fIdx, 1);
      continue;
    }
    const pick = nbs[Math.floor(rng() * nbs.length)]!;
    proto[pick] = reg;
    unassigned -= 1;
    regFrontier.push(pick);
  }
  if (unassigned > 0) return null;
  if (k === 1) return Array.from(proto);

  const adj: Set<number>[] = Array.from({ length: protoCount }, () => new Set());
  for (let i = 0; i < total; i += 1) {
    const a = proto[i]!;
    for (const nb of getNeighbors4(i, size)) {
      const b = proto[nb]!;
      if (a !== b) {
        adj[a]!.add(b);
        adj[b]!.add(a);
      }
    }
  }
  const adjArr = adj.map((s) => Array.from(s));
  const matched = new Int16Array(protoCount).fill(-1);
  const pairs: [number, number][] = [];

  function matchBt(): boolean {
    let pick = -1;
    let bestDeg = 999;
    for (let i = 0; i < protoCount; i += 1) {
      if (matched[i] !== -1) continue;
      let deg = 0;
      for (const nb of adjArr[i]!) if (matched[nb] === -1) deg += 1;
      if (deg === 0) return false;
      if (deg < bestDeg) {
        bestDeg = deg;
        pick = i;
      }
    }
    if (pick === -1) return true;
    const opts = adjArr[pick]!.filter((nb) => matched[nb] === -1);
    shuffle(opts, rng);
    for (const nb of opts) {
      matched[pick] = nb;
      matched[nb] = pick;
      pairs.push([pick, nb]);
      if (matchBt()) return true;
      pairs.pop();
      matched[pick] = -1;
      matched[nb] = -1;
    }
    return false;
  }

  if (!matchBt()) return null;
  const mapProto = new Int16Array(protoCount);
  for (let r = 0; r < pairs.length; r += 1) {
    const pair = pairs[r]!;
    mapProto[pair[0]] = r;
    mapProto[pair[1]] = r;
  }
  return Array.from({ length: total }, (_, i) => mapProto[proto[i]!]!);
}

function solveForAlt(size: BoardSize, k: StarsPerUnit, regions: readonly number[]): number[][] | null {
  const res = solveStarBattle(size, k, regions, 2, 10_000);
  if (!res.exhausted) return null;
  return res.solutions;
}

function refineBoardToUnique(
  size: BoardSize,
  k: StarsPerUnit,
  targetStars: readonly number[],
  initialRegions: readonly number[],
  minRegSize: number,
  rng: () => number,
  maxSteps = 22,
): { regions: number[]; solution: number[] } | null {
  const regions = [...initialRegions];
  const starSet = new Set(targetStars);
  const regCounts = new Int16Array(size);
  for (const r of regions) regCounts[r] = (regCounts[r] ?? 0) + 1;

  for (let step = 0; step < maxSteps; step += 1) {
    const check = hasUniqueSolution(size, k, regions, 10_000);
    if (check.unique && check.solution) {
      for (let r = 0; r < size; r += 1) {
        if ((regCounts[r] ?? 0) < minRegSize) return null;
      }
      return { regions: canonicalizeRegions(regions), solution: check.solution };
    }
    const res = solveForAlt(size, k, regions);
    if (!res || res.length < 2) return null;
    const s0 = res[0]!;
    const s1 = res[1]!;
    const targetKey = targetStars.join(",");
    const alt = s0.join(",") === targetKey ? s1 : s0;
    const diff = alt.filter((c) => !starSet.has(c));
    shuffle(diff, rng);

    let moved = false;
    for (const cell of diff) {
      const oldReg = regions[cell]!;
      if ((regCounts[oldReg] ?? 0) <= minRegSize) continue;
      const nbRegs = Array.from(
        new Set(getNeighbors4(cell, size).map((n) => regions[n]!).filter((r) => r !== oldReg)),
      );
      shuffle(nbRegs, rng);
      for (const newReg of nbRegs) {
        regions[cell] = newReg;
        if (isRegionConnected(size, regions, oldReg)) {
          regCounts[oldReg] = regCounts[oldReg]! - 1;
          regCounts[newReg] = regCounts[newReg]! + 1;
          moved = true;
          break;
        }
        regions[cell] = oldReg;
      }
      if (moved) break;
    }
    if (!moved) return null;
  }
  return null;
}

function getFallbackPool(difficulty: DifficultyId): readonly CompactPuzzleSeed[] {
  switch (difficulty) {
    case "easy":
      return DAILY_PUZZLE_BANK.mon;
    case "medium":
      return DAILY_PUZZLE_BANK.wed;
    case "hard":
      return DAILY_PUZZLE_BANK.thu;
    case "expert":
      return DAILY_PUZZLE_BANK.sat;
  }
}

export function generatePracticePuzzle(
  difficulty: DifficultyId,
  practiceIndex: number,
  maxAttempts = 12,
): StarBattlePuzzle {
  const spec = DIFFICULTY_SPECS[difficulty];
  const minRegSize = spec.starsPerUnit === 1 ? (spec.size >= 8 ? 3 : 2) : spec.size >= 10 ? 5 : 4;
  const seedNum = (practiceIndex + 1) * 2654435761 + spec.size * 97 + spec.starsPerUnit * 31;
  const rng = mulberry32(seedNum);
  const startMs = Date.now();

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (Date.now() - startMs > 65) break;
    const stars = generateStarPlacement(spec.size, spec.starsPerUnit, rng);
    if (!stars) continue;
    const initReg = buildOrganicRegions(spec.size, spec.starsPerUnit, stars, rng);
    if (!initReg) continue;
    const refined = refineBoardToUnique(
      spec.size,
      spec.starsPerUnit,
      stars,
      initReg,
      minRegSize,
      rng,
      18,
    );
    if (refined) {
      return {
        id: `practice-${difficulty}-${practiceIndex + 1}`,
        mode: "practice",
        difficulty,
        size: spec.size,
        starsPerUnit: spec.starsPerUnit,
        regions: refined.regions,
        solution: refined.solution,
      };
    }
  }

  const pool = getFallbackPool(difficulty);
  const cycle = pool.length * 8;
  const normalized = ((practiceIndex % cycle) + cycle) % cycle;
  const chosen = pool[normalized % pool.length]!;
  const sym = Math.floor(normalized / pool.length) % 8;
  const transformed = applyDihedralSymmetry(
    chosen.size,
    decodeRegions(chosen.regions),
    chosen.solution,
    sym,
  );

  return {
    id: `practice-${difficulty}-${practiceIndex + 1}`,
    mode: "practice",
    difficulty,
    size: chosen.size,
    starsPerUnit: chosen.starsPerUnit,
    regions: transformed.regions,
    solution: transformed.solution,
  };
}
