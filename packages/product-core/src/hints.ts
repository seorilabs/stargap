import { evaluateBoard, recomputeAutoCross } from "./board";
import { areCellsAdjacent, getNeighbors8 } from "./solver";
import type {
  CellMark,
  HintStep,
  PuzzleSessionState,
  StarBattlePuzzle,
} from "./types";

function isCrossed(mark: CellMark | undefined): boolean {
  return mark === "cross" || mark === "auto_cross";
}

function getUnitCells(
  size: number,
  regions: readonly number[],
  unitType: "row" | "col" | "region",
  unitIndex: number,
): number[] {
  const out: number[] = [];
  const total = size * size;
  if (unitType === "row") {
    for (let c = 0; c < size; c += 1) out.push(unitIndex * size + c);
  } else if (unitType === "col") {
    for (let r = 0; r < size; r += 1) out.push(r * size + unitIndex);
  } else {
    for (let i = 0; i < total; i += 1) {
      if (regions[i] === unitIndex) out.push(i);
    }
  }
  return out;
}

export function findNextHint(
  puzzle: StarBattlePuzzle,
  marks: readonly CellMark[],
): HintStep | null {
  const { size, starsPerUnit, regions, solution } = puzzle;
  const total = size * size;
  const solSet = new Set(solution);

  for (let i = 0; i < total; i += 1) {
    if (marks[i] === "star" && !solSet.has(i)) {
      return {
        ruleId: "wrong_star",
        action: "remove_wrong_star",
        targetCells: [i],
        highlightCells: [i],
      };
    }
  }

  for (const s of solution) {
    if (marks[s] === "cross") {
      return {
        ruleId: "solver_deduction",
        action: "place_star",
        targetCells: [s],
        highlightCells: [s],
      };
    }
  }

  if (evaluateBoard(puzzle, marks).isSolved) {
    return null;
  }

  for (let i = 0; i < total; i += 1) {
    if (marks[i] === "star") {
      const emptyNbs = getNeighbors8(i, size).filter((nb) => marks[nb] === "empty");
      if (emptyNbs.length > 0) {
        return {
          ruleId: "star_neighbors",
          action: "mark_cross",
          targetCells: emptyNbs,
          highlightCells: [i],
        };
      }
    }
  }

  const unitTypes: ("region" | "row" | "col")[] = ["region", "row", "col"];

  for (const unitType of unitTypes) {
    for (let u = 0; u < size; u += 1) {
      const cells = getUnitCells(size, regions, unitType, u);
      const starCount = cells.filter((c) => marks[c] === "star").length;
      const openCells = cells.filter((c) => marks[c] === "empty");
      if (starCount === starsPerUnit && openCells.length > 0) {
        return {
          ruleId: "unit_full",
          action: "mark_cross",
          targetCells: openCells,
          highlightCells: cells,
          unitType,
          unitIndex: u,
        };
      }
    }
  }

  for (const unitType of unitTypes) {
    for (let u = 0; u < size; u += 1) {
      const cells = getUnitCells(size, regions, unitType, u);
      const starCount = cells.filter((c) => marks[c] === "star").length;
      const openCells = cells.filter((c) => marks[c] === "empty");
      const rem = starsPerUnit - starCount;
      if (rem > 0 && openCells.length === rem) {
        return {
          ruleId: "last_cells_forced",
          action: "place_star",
          targetCells: openCells,
          highlightCells: cells,
          unitType,
          unitIndex: u,
        };
      }
    }
  }

  for (let reg = 0; reg < size; reg += 1) {
    const regCells = getUnitCells(size, regions, "region", reg);
    const regRem = starsPerUnit - regCells.filter((c) => marks[c] === "star").length;
    const regOpen = regCells.filter((c) => marks[c] === "empty");
    if (regRem <= 0 || regOpen.length === 0) continue;

    const rows = new Set(regOpen.map((c) => Math.floor(c / size)));
    if (rows.size === 1) {
      const r = Array.from(rows)[0]!;
      const rowCells = getUnitCells(size, regions, "row", r);
      const rowRem = starsPerUnit - rowCells.filter((c) => marks[c] === "star").length;
      if (rowRem === regRem) {
        const outside = rowCells.filter((c) => marks[c] === "empty" && regions[c] !== reg);
        if (outside.length > 0) {
          return {
            ruleId: "region_line_lock",
            action: "mark_cross",
            targetCells: outside,
            highlightCells: regOpen,
            unitType: "row",
            unitIndex: r,
          };
        }
      }
    }

    const cols = new Set(regOpen.map((c) => c % size));
    if (cols.size === 1) {
      const col = Array.from(cols)[0]!;
      const colCells = getUnitCells(size, regions, "col", col);
      const colRem = starsPerUnit - colCells.filter((c) => marks[c] === "star").length;
      if (colRem === regRem) {
        const outside = colCells.filter((c) => marks[c] === "empty" && regions[c] !== reg);
        if (outside.length > 0) {
          return {
            ruleId: "region_line_lock",
            action: "mark_cross",
            targetCells: outside,
            highlightCells: regOpen,
            unitType: "col",
            unitIndex: col,
          };
        }
      }
    }
  }

  for (const lineType of ["row", "col"] as const) {
    for (let u = 0; u < size; u += 1) {
      const lineCells = getUnitCells(size, regions, lineType, u);
      const lineRem = starsPerUnit - lineCells.filter((c) => marks[c] === "star").length;
      const lineOpen = lineCells.filter((c) => marks[c] === "empty");
      if (lineRem <= 0 || lineOpen.length === 0) continue;

      const regs = new Set(lineOpen.map((c) => regions[c] ?? 0));
      if (regs.size === 1) {
        const reg = Array.from(regs)[0]!;
        const regCells = getUnitCells(size, regions, "region", reg);
        const regRem = starsPerUnit - regCells.filter((c) => marks[c] === "star").length;
        if (regRem === lineRem) {
          const lineSet = new Set(lineCells);
          const outside = regCells.filter((c) => marks[c] === "empty" && !lineSet.has(c));
          if (outside.length > 0) {
            return {
              ruleId: "line_region_lock",
              action: "mark_cross",
              targetCells: outside,
              highlightCells: lineOpen,
              unitType: "region",
              unitIndex: reg,
            };
          }
        }
      }
    }
  }

  for (const unitType of unitTypes) {
    for (let u = 0; u < size; u += 1) {
      const cells = getUnitCells(size, regions, unitType, u);
      const rem = starsPerUnit - cells.filter((c) => marks[c] === "star").length;
      const open = cells.filter((c) => marks[c] === "empty");
      const firstOpen = open[0];
      if (rem < 1 || open.length < 2 || open.length > 5 || firstOpen === undefined) continue;

      const blocked: number[] = [];
      for (const cand of getNeighbors8(firstOpen, size)) {
        if (marks[cand] !== "empty") continue;
        if (open.includes(cand)) continue;
        if (open.every((o) => areCellsAdjacent(cand, o, size))) {
          blocked.push(cand);
        }
      }
      if (blocked.length > 0) {
        return {
          ruleId: "adjacency_intersection",
          action: "mark_cross",
          targetCells: blocked,
          highlightCells: open,
          unitType,
          unitIndex: u,
        };
      }
    }
  }

  for (const s of solution) {
    if (marks[s] !== "star" && !isCrossed(marks[s])) {
      return {
        ruleId: "solver_deduction",
        action: "place_star",
        targetCells: [s],
        highlightCells: [s],
      };
    }
  }

  return null;
}

export function applyHintStep(
  session: PuzzleSessionState,
  hint: HintStep,
  autoCrossEnabled: boolean,
  nowIso = new Date().toISOString(),
): { session: PuzzleSessionState; justSolved: boolean } {
  const raw = [...session.marks];
  for (const cell of hint.targetCells) {
    if (hint.action === "place_star") {
      raw[cell] = "star";
    } else if (hint.action === "mark_cross") {
      if (raw[cell] === "empty") raw[cell] = "cross";
    } else if (hint.action === "remove_wrong_star") {
      if (raw[cell] === "star") raw[cell] = "cross";
    }
  }

  const finalMarks = recomputeAutoCross(session.puzzle, raw, autoCrossEnabled);
  const evalResult = evaluateBoard(session.puzzle, finalMarks);
  const justSolved = evalResult.isSolved && !session.solved;

  return {
    session: {
      ...session,
      marks: finalMarks,
      undoStack: [...session.undoStack, [...session.marks]].slice(-200),
      hintsUsed: session.hintsUsed + 1,
      solved: justSolved ? true : session.solved,
      solvedAtIso: justSolved ? nowIso : session.solvedAtIso,
    },
    justSolved,
  };
}
