import { areCellsAdjacent, getNeighbors8 } from "./solver";
import type {
  BoardConflict,
  BoardEvaluation,
  CellMark,
  PuzzleSessionState,
  StarBattlePuzzle,
  UserSettings,
} from "./types";

const MAX_UNDO_STEPS = 200;

export function createEmptyMarks(size: number): CellMark[] {
  return Array.from({ length: size * size }, () => "empty");
}

export function createPuzzleSession(puzzle: StarBattlePuzzle): PuzzleSessionState {
  return {
    puzzle,
    marks: createEmptyMarks(puzzle.size),
    undoStack: [],
    elapsedSec: 0,
    hintsUsed: 0,
    mistakesMade: 0,
    solved: false,
  };
}

export function evaluateBoard(
  puzzle: StarBattlePuzzle,
  marks: readonly CellMark[],
): BoardEvaluation {
  const { size, starsPerUnit, regions } = puzzle;
  const total = size * size;
  const rowCounts = new Array<number>(size).fill(0);
  const colCounts = new Array<number>(size).fill(0);
  const regionCounts = new Array<number>(size).fill(0);
  const stars: number[] = [];

  for (let i = 0; i < total; i += 1) {
    if (marks[i] === "star") {
      stars.push(i);
      const r = Math.floor(i / size);
      const c = i % size;
      const reg = regions[i] ?? 0;
      rowCounts[r] = (rowCounts[r] ?? 0) + 1;
      colCounts[c] = (colCounts[c] ?? 0) + 1;
      regionCounts[reg] = (regionCounts[reg] ?? 0) + 1;
    }
  }

  const conflicts: BoardConflict[] = [];
  const conflictSet = new Set<number>();

  for (let i = 0; i < stars.length; i += 1) {
    const a = stars[i]!;
    for (let j = i + 1; j < stars.length; j += 1) {
      const b = stars[j]!;
      if (areCellsAdjacent(a, b, size)) {
        conflicts.push({ type: "adjacent_stars", cells: [a, b] });
        conflictSet.add(a);
        conflictSet.add(b);
      }
    }
  }

  for (let r = 0; r < size; r += 1) {
    if ((rowCounts[r] ?? 0) > starsPerUnit) {
      const cells = stars.filter((idx) => Math.floor(idx / size) === r);
      conflicts.push({ type: "row_overflow", unitIndex: r, cells });
      cells.forEach((c) => conflictSet.add(c));
    }
  }

  for (let c = 0; c < size; c += 1) {
    if ((colCounts[c] ?? 0) > starsPerUnit) {
      const cells = stars.filter((idx) => idx % size === c);
      conflicts.push({ type: "col_overflow", unitIndex: c, cells });
      cells.forEach((x) => conflictSet.add(x));
    }
  }

  for (let reg = 0; reg < size; reg += 1) {
    if ((regionCounts[reg] ?? 0) > starsPerUnit) {
      const cells = stars.filter((idx) => regions[idx] === reg);
      conflicts.push({ type: "region_overflow", unitIndex: reg, cells });
      cells.forEach((x) => conflictSet.add(x));
    }
  }

  const targetStars = size * starsPerUnit;
  const allRowsExact = rowCounts.every((n) => n === starsPerUnit);
  const allColsExact = colCounts.every((n) => n === starsPerUnit);
  const allRegionsExact = regionCounts.every((n) => n === starsPerUnit);
  const isSolved =
    conflicts.length === 0 &&
    stars.length === targetStars &&
    allRowsExact &&
    allColsExact &&
    allRegionsExact;

  return {
    starCount: stars.length,
    targetStars,
    conflicts,
    conflictCells: Array.from(conflictSet).sort((a, b) => a - b),
    rowCounts,
    colCounts,
    regionCounts,
    isSolved,
  };
}

export function recomputeAutoCross(
  puzzle: StarBattlePuzzle,
  marks: readonly CellMark[],
  autoCrossEnabled: boolean,
): CellMark[] {
  const { size, starsPerUnit, regions } = puzzle;
  const next: CellMark[] = marks.map((m) => (m === "auto_cross" ? "empty" : m));
  if (!autoCrossEnabled) return next;

  const rowCounts = new Array<number>(size).fill(0);
  const colCounts = new Array<number>(size).fill(0);
  const regionCounts = new Array<number>(size).fill(0);

  for (let i = 0; i < next.length; i += 1) {
    if (next[i] === "star") {
      const r = Math.floor(i / size);
      const c = i % size;
      const reg = regions[i] ?? 0;
      rowCounts[r] = (rowCounts[r] ?? 0) + 1;
      colCounts[c] = (colCounts[c] ?? 0) + 1;
      regionCounts[reg] = (regionCounts[reg] ?? 0) + 1;
      for (const nb of getNeighbors8(i, size)) {
        if (next[nb] === "empty") {
          next[nb] = "auto_cross";
        }
      }
    }
  }

  for (let i = 0; i < next.length; i += 1) {
    if (next[i] !== "empty") continue;
    const r = Math.floor(i / size);
    const c = i % size;
    const reg = regions[i] ?? 0;
    if (
      (rowCounts[r] ?? 0) >= starsPerUnit ||
      (colCounts[c] ?? 0) >= starsPerUnit ||
      (regionCounts[reg] ?? 0) >= starsPerUnit
    ) {
      next[i] = "auto_cross";
    }
  }

  return next;
}

function pushUndo(stack: readonly CellMark[][], snapshot: readonly CellMark[]): CellMark[][] {
  const next = [...stack, [...snapshot]];
  if (next.length > MAX_UNDO_STEPS) {
    return next.slice(next.length - MAX_UNDO_STEPS);
  }
  return next;
}

export interface MoveResult {
  session: PuzzleSessionState;
  changed: boolean;
  justSolved: boolean;
  placedWrongStar: boolean;
}

export function applyCellTap(
  session: PuzzleSessionState,
  index: number,
  settings: Pick<UserSettings, "autoCross" | "inputMode">,
  nowIso = new Date().toISOString(),
): MoveResult {
  const current = session.marks[index];
  if (session.solved || current === undefined) {
    return { session, changed: false, justSolved: false, placedWrongStar: false };
  }

  let target: CellMark = current;
  if (settings.inputMode === "star") {
    target = current === "star" ? "empty" : "star";
  } else if (settings.inputMode === "cross") {
    if (current === "empty") target = "cross";
    else if (current === "cross") target = "empty";
    else if (current === "star") target = "cross";
    else target = "auto_cross";
  } else {
    if (current === "empty") target = "cross";
    else if (current === "cross") target = "star";
    else if (current === "star") target = "empty";
    else target = "empty";
  }

  if (target === current) {
    return { session, changed: false, justSolved: false, placedWrongStar: false };
  }

  const rawMarks = [...session.marks];
  rawMarks[index] = target;
  const finalMarks = recomputeAutoCross(session.puzzle, rawMarks, settings.autoCross);
  const evalResult = evaluateBoard(session.puzzle, finalMarks);

  const placedStar = target === "star" && current !== "star";
  const placedWrongStar = placedStar && !session.puzzle.solution.includes(index);
  const mistakesMade = session.mistakesMade + (placedWrongStar ? 1 : 0);
  const justSolved = evalResult.isSolved && !session.solved;

  return {
    session: {
      ...session,
      marks: finalMarks,
      undoStack: pushUndo(session.undoStack, session.marks),
      mistakesMade,
      solved: justSolved ? true : session.solved,
      solvedAtIso: justSolved ? nowIso : session.solvedAtIso,
    },
    changed: true,
    justSolved,
    placedWrongStar,
  };
}

export function applyDragCrossStroke(
  session: PuzzleSessionState,
  indices: readonly number[],
  paint: "cross" | "empty",
  autoCrossEnabled: boolean,
): MoveResult {
  if (session.solved || indices.length === 0) {
    return { session, changed: false, justSolved: false, placedWrongStar: false };
  }

  const rawMarks = [...session.marks];
  let changed = false;

  for (const idx of indices) {
    const cur = rawMarks[idx];
    if (cur === undefined) continue;
    if (paint === "cross" && cur === "empty") {
      rawMarks[idx] = "cross";
      changed = true;
    } else if (paint === "empty" && cur === "cross") {
      rawMarks[idx] = "empty";
      changed = true;
    }
  }

  if (!changed) {
    return { session, changed: false, justSolved: false, placedWrongStar: false };
  }

  const finalMarks = recomputeAutoCross(session.puzzle, rawMarks, autoCrossEnabled);
  return {
    session: {
      ...session,
      marks: finalMarks,
      undoStack: pushUndo(session.undoStack, session.marks),
    },
    changed: true,
    justSolved: false,
    placedWrongStar: false,
  };
}

export function undoLastMove(
  session: PuzzleSessionState,
  autoCrossEnabled: boolean,
): PuzzleSessionState {
  if (session.solved || session.undoStack.length === 0) return session;
  const previousMarks = session.undoStack[session.undoStack.length - 1];
  if (!previousMarks) return session;
  return {
    ...session,
    marks: recomputeAutoCross(session.puzzle, previousMarks, autoCrossEnabled),
    undoStack: session.undoStack.slice(0, -1),
  };
}

export function resetBoardSession(session: PuzzleSessionState): PuzzleSessionState {
  if (session.solved) return session;
  if (!session.marks.some((m) => m !== "empty")) return session;
  return {
    ...session,
    marks: createEmptyMarks(session.puzzle.size),
    undoStack: pushUndo(session.undoStack, session.marks),
  };
}
