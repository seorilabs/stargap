import type { BoardSize, StarsPerUnit } from "./types";

export interface SolveResult {
  solutions: number[][];
  exhausted: boolean;
  nodes: number;
}

export function getNeighbors8(index: number, size: number): number[] {
  const row = Math.floor(index / size);
  const col = index % size;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
        out.push(nr * size + nc);
      }
    }
  }
  return out;
}

export function getNeighbors4(index: number, size: number): number[] {
  const row = Math.floor(index / size);
  const col = index % size;
  const out: number[] = [];
  if (row > 0) out.push((row - 1) * size + col);
  if (row + 1 < size) out.push((row + 1) * size + col);
  if (col > 0) out.push(row * size + (col - 1));
  if (col + 1 < size) out.push(row * size + (col + 1));
  return out;
}

export function areCellsAdjacent(a: number, b: number, size: number): boolean {
  if (a === b) return false;
  const ra = Math.floor(a / size);
  const ca = a % size;
  const rb = Math.floor(b / size);
  const cb = b % size;
  return Math.abs(ra - rb) <= 1 && Math.abs(ca - cb) <= 1;
}

/**
 * Validates that regions cover 0..size-1 and every region is a single 4-connected component.
 */
export function isValidRegionMap(size: number, regions: readonly number[]): boolean {
  const total = size * size;
  if (regions.length !== total) return false;
  const cellsByRegion: number[][] = Array.from({ length: size }, () => []);
  for (let i = 0; i < total; i += 1) {
    const r = regions[i];
    if (r === undefined || !Number.isInteger(r) || r < 0 || r >= size) return false;
    cellsByRegion[r]!.push(i);
  }
  const visited = new Uint8Array(total);
  for (let r = 0; r < size; r += 1) {
    const cells = cellsByRegion[r]!;
    if (cells.length === 0) return false;
    const first = cells[0]!;
    const queue = [first];
    visited[first] = 1;
    let count = 0;
    while (queue.length > 0) {
      const cur = queue.pop()!;
      count += 1;
      for (const nxt of getNeighbors4(cur, size)) {
        if (!visited[nxt] && regions[nxt] === r) {
          visited[nxt] = 1;
          queue.push(nxt);
        }
      }
    }
    if (count !== cells.length) return false;
  }
  return true;
}

/**
 * Fast constraint-propagation + MRV backtracking solver for Star Battle.
 * Stops once `maxSolutions` solutions are found or `maxNodes` search nodes are expanded.
 */
export function solveStarBattle(
  size: BoardSize | number,
  starsPerUnit: StarsPerUnit,
  regions: readonly number[],
  maxSolutions = 2,
  maxNodes = 60_000,
): SolveResult {
  const total = size * size;
  const targetStars = size * starsPerUnit;
  const neighbors8: number[][] = Array.from({ length: total }, (_, i) => getNeighbors8(i, size));

  const unitCount = size * 3;
  const unitCells: number[][] = Array.from({ length: unitCount }, () => []);
  const cellUnits: [number, number, number][] = [];

  for (let i = 0; i < total; i += 1) {
    const r = Math.floor(i / size);
    const c = i % size;
    const reg = regions[i] ?? 0;
    const uRow = r;
    const uCol = size + c;
    const uReg = size * 2 + reg;
    unitCells[uRow]!.push(i);
    unitCells[uCol]!.push(i);
    unitCells[uReg]!.push(i);
    cellUnits.push([uRow, uCol, uReg]);
  }

  const state = new Int8Array(total);
  const unitStars = new Int16Array(unitCount);
  const unitOpen = new Int16Array(unitCount);
  for (let u = 0; u < unitCount; u += 1) {
    unitOpen[u] = unitCells[u]!.length;
  }

  const trail: number[] = [];
  const solutions: number[][] = [];
  let nodes = 0;
  let aborted = false;

  function assign(cell: number, val: 1 | -1): boolean {
    const prev = state[cell]!;
    if (prev === val) return true;
    if (prev !== 0) return false;

    state[cell] = val;
    trail.push(cell);
    const [uRow, uCol, uReg] = cellUnits[cell]!;
    unitOpen[uRow] = unitOpen[uRow]! - 1;
    unitOpen[uCol] = unitOpen[uCol]! - 1;
    unitOpen[uReg] = unitOpen[uReg]! - 1;
    if (val === 1) {
      unitStars[uRow] = unitStars[uRow]! + 1;
      unitStars[uCol] = unitStars[uCol]! + 1;
      unitStars[uReg] = unitStars[uReg]! + 1;
      if (
        unitStars[uRow]! > starsPerUnit ||
        unitStars[uCol]! > starsPerUnit ||
        unitStars[uReg]! > starsPerUnit
      ) {
        return false;
      }
    }
    if (
      unitStars[uRow]! + unitOpen[uRow]! < starsPerUnit ||
      unitStars[uCol]! + unitOpen[uCol]! < starsPerUnit ||
      unitStars[uReg]! + unitOpen[uReg]! < starsPerUnit
    ) {
      return false;
    }
    return true;
  }

  function undoTo(mark: number): void {
    while (trail.length > mark) {
      const cell = trail.pop()!;
      const prev = state[cell]!;
      state[cell] = 0;
      const [uRow, uCol, uReg] = cellUnits[cell]!;
      unitOpen[uRow] = unitOpen[uRow]! + 1;
      unitOpen[uCol] = unitOpen[uCol]! + 1;
      unitOpen[uReg] = unitOpen[uReg]! + 1;
      if (prev === 1) {
        unitStars[uRow] = unitStars[uRow]! - 1;
        unitStars[uCol] = unitStars[uCol]! - 1;
        unitStars[uReg] = unitStars[uReg]! - 1;
      }
    }
  }

  function propagate(startTrailIdx: number): boolean {
    let cursor = startTrailIdx;
    let changed = true;

    while (changed) {
      changed = false;

      while (cursor < trail.length) {
        const cell = trail[cursor++]!;
        if (state[cell] === 1) {
          const nbs = neighbors8[cell]!;
          for (let i = 0; i < nbs.length; i += 1) {
            const nb = nbs[i]!;
            if (state[nb] === 1) return false;
            if (state[nb] === 0) {
              if (!assign(nb, -1)) return false;
              changed = true;
            }
          }
        }
      }

      for (let u = 0; u < unitCount; u += 1) {
        const s = unitStars[u]!;
        const o = unitOpen[u]!;
        if (s > starsPerUnit || s + o < starsPerUnit) return false;
        if (o === 0) continue;

        const cells = unitCells[u]!;
        if (s === starsPerUnit) {
          for (let i = 0; i < cells.length; i += 1) {
            const c = cells[i]!;
            if (state[c] === 0) {
              if (!assign(c, -1)) return false;
              changed = true;
            }
          }
        } else if (s + o === starsPerUnit) {
          for (let i = 0; i < cells.length; i += 1) {
            const c = cells[i]!;
            if (state[c] === 0) {
              if (!assign(c, 1)) return false;
              changed = true;
            }
          }
        }
      }

      if (!changed) {
        for (let u = size * 2; u < unitCount; u += 1) {
          const rem = starsPerUnit - unitStars[u]!;
          const open = unitOpen[u]!;
          if (rem === 1 && open >= 2 && open <= 4) {
            const cells = unitCells[u]!;
            const openList: number[] = [];
            for (let i = 0; i < cells.length; i += 1) {
              const c = cells[i]!;
              if (state[c] === 0) openList.push(c);
            }
            const first = openList[0];
            if (first === undefined) continue;
            const firstNbs = neighbors8[first]!;
            for (let i = 0; i < firstNbs.length; i += 1) {
              const cand = firstNbs[i]!;
              if (state[cand] !== 0) continue;
              let adjAll = true;
              for (let j = 1; j < openList.length; j += 1) {
                if (!areCellsAdjacent(cand, openList[j]!, size)) {
                  adjAll = false;
                  break;
                }
              }
              if (adjAll) {
                if (!assign(cand, -1)) return false;
                changed = true;
              }
            }
          }
        }
      }
    }
    return true;
  }

  function search(): void {
    if (solutions.length >= maxSolutions || aborted) return;
    nodes += 1;
    if (nodes > maxNodes) {
      aborted = true;
      return;
    }

    let placedTotal = 0;
    for (let u = 0; u < size; u += 1) {
      placedTotal += unitStars[u]!;
    }
    if (placedTotal === targetStars) {
      const sol: number[] = [];
      for (let i = 0; i < total; i += 1) {
        if (state[i] === 1) sol.push(i);
      }
      if (sol.length === targetStars) {
        solutions.push(sol);
      }
      return;
    }

    let bestUnit = -1;
    let bestOpen = 1_000;
    for (let u = 0; u < unitCount; u += 1) {
      const rem = starsPerUnit - unitStars[u]!;
      if (rem > 0) {
        const o = unitOpen[u]!;
        if (o < rem) return;
        if (o < bestOpen) {
          bestOpen = o;
          bestUnit = u;
        }
      }
    }

    if (bestUnit === -1) return;

    const cells = unitCells[bestUnit]!;
    let branchCell = -1;
    for (let i = 0; i < cells.length; i += 1) {
      const c = cells[i]!;
      if (state[c] === 0) {
        branchCell = c;
        break;
      }
    }
    if (branchCell === -1) return;

    const mark1 = trail.length;
    if (assign(branchCell, 1) && propagate(mark1)) {
      search();
    }
    undoTo(mark1);

    if (solutions.length >= maxSolutions || aborted) return;

    const mark2 = trail.length;
    if (assign(branchCell, -1) && propagate(mark2)) {
      search();
    }
    undoTo(mark2);
  }

  if (propagate(0)) {
    search();
  }

  return {
    solutions,
    exhausted: !aborted,
    nodes,
  };
}

export function hasUniqueSolution(
  size: BoardSize | number,
  starsPerUnit: StarsPerUnit,
  regions: readonly number[],
  maxNodes = 60_000,
): { unique: boolean; solution: number[] | null; nodes: number } {
  const res = solveStarBattle(size, starsPerUnit, regions, 2, maxNodes);
  const firstSol = res.solutions[0] ?? null;
  const unique = res.exhausted && res.solutions.length === 1 && firstSol !== null;
  return {
    unique,
    solution: unique ? firstSol : null,
    nodes: res.nodes,
  };
}
