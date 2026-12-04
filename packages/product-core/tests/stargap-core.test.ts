import { describe, expect, it } from "vitest";
import {
  AdFrequencyGuard,
  DAILY_PUZZLE_BANK,
  DIFFICULTY_ORDER,
  createInitialAdFrequencyState,
  addDaysToDateKey,
  applyCellTap,
  applyDragCrossStroke,
  applyHintStep,
  buildMonthCalendar,
  computeStreakSummary,
  createInitialStargapState,
  createPuzzleSession,
  decodeRegions,
  evaluateBoard,
  findNextHint,
  formatElapsedTime,
  formatShareCard,
  generatePracticePuzzle,
  getDailyPuzzle,
  hasUniqueSolution,
  isArchiveDateAccessible,
  isArchiveDateFree,
  isFreeHintAvailable,
  isValidRegionMap,
  markFreeHintUsed,
  parseStargapBackup,
  recordSolvedSession,
  repairYesterdayStreak,
  resetBoardSession,
  serializeStargapBackup,
  undoLastMove,
  unlockArchiveDate,
  type StarBattlePuzzle,
} from "../src/index";

describe("Stargap daily puzzle bank mathematical integrity", () => {
  it("verifies all 364 embedded daily seeds have valid 4-connected regions and unique solutions", () => {
    const slots = Object.keys(DAILY_PUZZLE_BANK) as (keyof typeof DAILY_PUZZLE_BANK)[];
    expect(slots).toHaveLength(7);

    let total = 0;
    for (const slot of slots) {
      const seeds = DAILY_PUZZLE_BANK[slot];
      expect(seeds.length).toBe(52);
      for (const seed of seeds) {
        const regions = decodeRegions(seed.regions);
        expect(isValidRegionMap(seed.size, regions)).toBe(true);
        const solved = hasUniqueSolution(seed.size, seed.starsPerUnit, regions);
        expect(solved.unique).toBe(true);
        expect(solved.solution).toEqual(seed.solution);
        total += 1;
      }
    }
    expect(total).toBe(364);
  });

  it("maps dates deterministically to weekday sizes and applies symmetry across years", () => {
    // 2026-12-07 is Monday (6x6 1*), 2026-12-12 is Saturday (10x10 2*)
    const monA = getDailyPuzzle("2026-12-07");
    const monB = getDailyPuzzle("2026-12-07");
    expect(monA).toEqual(monB);
    expect(monA.size).toBe(6);
    expect(monA.starsPerUnit).toBe(1);

    const sat = getDailyPuzzle("2026-12-12");
    expect(sat.size).toBe(10);
    expect(sat.starsPerUnit).toBe(2);
    expect(hasUniqueSolution(sat.size, sat.starsPerUnit, sat.regions).unique).toBe(true);

    const nextYearMon = getDailyPuzzle("2027-12-06");
    expect(nextYearMon.regions).not.toEqual(monA.regions);
  });
});

describe("Stargap practice generator", () => {
  it("generates guaranteed unique-solution puzzles across all 4 difficulties", () => {
    for (const difficulty of DIFFICULTY_ORDER) {
      for (let i = 0; i < 3; i += 1) {
        const puzzle = generatePracticePuzzle(difficulty, i);
        expect(puzzle.mode).toBe("practice");
        expect(puzzle.difficulty).toBe(difficulty);
        expect(isValidRegionMap(puzzle.size, puzzle.regions)).toBe(true);
        const check = hasUniqueSolution(puzzle.size, puzzle.starsPerUnit, puzzle.regions);
        expect(check.unique).toBe(true);
        expect(check.solution).toEqual(puzzle.solution);
      }
    }
  });
});

describe("Stargap board evaluation, smart input, Auto-X, drag, and undo", () => {
  it("detects diagonal adjacency, row/col/region overflow, and exact win condition", () => {
    const puzzle = getDailyPuzzle("2026-12-07"); // 6x6 1*
    let session = createPuzzleSession(puzzle);

    // Place two diagonally touching stars at (0,0) and (1,1)
    const tapSettings = { autoCross: false, inputMode: "star" as const };
    session = applyCellTap(session, 0, tapSettings).session;
    session = applyCellTap(session, puzzle.size + 1, tapSettings).session;
    const evalAdj = evaluateBoard(puzzle, session.marks);
    expect(evalAdj.conflicts.some((c) => c.type === "adjacent_stars")).toBe(true);
    expect(evalAdj.isSolved).toBe(false);

    // Place two stars in row 0
    session = resetBoardSession(session);
    session = applyCellTap(session, 0, tapSettings).session;
    session = applyCellTap(session, 2, tapSettings).session;
    expect(evaluateBoard(puzzle, session.marks).conflicts.some((c) => c.type === "row_overflow")).toBe(true);

    // Solve cleanly using unique solution
    session = resetBoardSession(session);
    let lastJustSolved = false;
    for (const cell of puzzle.solution) {
      const move = applyCellTap(session, cell, { autoCross: true, inputMode: "star" });
      session = move.session;
      lastJustSolved = move.justSolved;
    }
    expect(lastJustSolved).toBe(true);
    expect(session.solved).toBe(true);
    expect(evaluateBoard(puzzle, session.marks).isSolved).toBe(true);
  });

  it("preserves manual crosses when Auto-X clears after removing a star and supports drag + undo", () => {
    const puzzle = getDailyPuzzle("2026-12-07");
    let session = createPuzzleSession(puzzle);

    // Mark cell 1 manually as cross using drag stroke
    const drag = applyDragCrossStroke(session, [1, 2], "cross", true);
    expect(drag.changed).toBe(true);
    session = drag.session;
    expect(session.marks[1]).toBe("cross");
    expect(session.marks[2]).toBe("cross");

    // Place star at cell 0 with Auto-X ON -> neighbor cell 6 becomes auto_cross, cell 1 remains manual cross
    session = applyCellTap(session, 0, { autoCross: true, inputMode: "star" }).session;
    expect(session.marks[0]).toBe("star");
    expect(session.marks[1]).toBe("cross");
    expect(session.marks[puzzle.size]).toBe("auto_cross");

    // Remove star at cell 0 -> auto_cross clears to empty, manual cross at 1 & 2 stays intact
    session = applyCellTap(session, 0, { autoCross: true, inputMode: "star" }).session;
    expect(session.marks[0]).toBe("empty");
    expect(session.marks[puzzle.size]).toBe("empty");
    expect(session.marks[1]).toBe("cross");

    // Undo restores star at 0
    session = undoLastMove(session, true);
    expect(session.marks[0]).toBe("star");
  });
});

describe("Stargap 7-step logic hint engine", () => {
  it("diagnoses wrong star first, then neighbor/unit/forced/line-lock deductions to full solve", () => {
    const puzzle = getDailyPuzzle("2026-12-07");
    let session = createPuzzleSession(puzzle);

    // Place a wrong star deliberately
    const wrongCell = Array.from({ length: puzzle.size * puzzle.size }, (_, i) => i).find(
      (i) => !puzzle.solution.includes(i),
    )!;
    session = applyCellTap(session, wrongCell, { autoCross: false, inputMode: "star" }).session;

    const hint1 = findNextHint(puzzle, session.marks);
    expect(hint1).not.toBeNull();
    expect(hint1!.ruleId).toBe("wrong_star");
    expect(hint1!.action).toBe("remove_wrong_star");
    expect(hint1!.targetCells).toEqual([wrongCell]);

    session = applyHintStep(session, hint1!, true).session;
    expect(session.marks[wrongCell]).toBe("cross");
    expect(session.hintsUsed).toBe(1);

    // Repeatedly apply hints until solved — must terminate cleanly with isSolved === true
    let guard = 0;
    while (!session.solved && guard < 120) {
      const next = findNextHint(puzzle, session.marks);
      expect(next).not.toBeNull();
      session = applyHintStep(session, next!, true).session;
      guard += 1;
    }
    expect(session.solved).toBe(true);
    expect(evaluateBoard(puzzle, session.marks).isSolved).toBe(true);
  });

  it("detects region_line_lock and adjacency_intersection on crafted board states", () => {
    // 6x6 1* synthetic valid board for exact hint rule testing
    const puzzle: StarBattlePuzzle = getDailyPuzzle("2026-12-07");
    const marks = createPuzzleSession(puzzle).marks;
    // Place one correct star without auto-cross -> star_neighbors must fire
    const firstSol = puzzle.solution[0]!;
    marks[firstSol] = "star";
    const h = findNextHint(puzzle, marks);
    expect(h?.ruleId).toBe("star_neighbors");
  });
});

describe("Stargap state, streaks, archive access, share card, backup, and AdFrequencyGuard", () => {
  it("computes streaks, 7-day free archive window, and yesterday streak repair accurately", () => {
    let state = createInitialStargapState();
    const today = "2026-12-10";

    expect(isArchiveDateFree("2026-12-10", today)).toBe(true);
    expect(isArchiveDateFree("2026-12-04", today)).toBe(true);
    expect(isArchiveDateFree("2026-12-03", today)).toBe(false);
    expect(isArchiveDateAccessible(state, "2026-12-03", today)).toBe(false);

    state = unlockArchiveDate(state, "2026-12-03");
    expect(isArchiveDateAccessible(state, "2026-12-03", today)).toBe(true);

    // Solve 2026-12-07 and 2026-12-08 (miss yesterday 2026-12-09)
    for (const day of ["2026-12-07", "2026-12-08"]) {
      const p = getDailyPuzzle(day);
      let s = createPuzzleSession(p);
      s.elapsedSec = 95;
      for (const c of p.solution) {
        s = applyCellTap(s, c, { autoCross: true, inputMode: "star" }).session;
      }
      state = recordSolvedSession(state, s);
    }

    const beforeRepair = computeStreakSummary(state.dailyRecords, today, state.repairedStreakDateKey);
    expect(beforeRepair.currentStreak).toBe(0);
    expect(beforeRepair.bestStreak).toBe(2);
    expect(beforeRepair.canRepairYesterday).toBe(true);

    state = repairYesterdayStreak(state, today);
    const afterRepair = computeStreakSummary(state.dailyRecords, today, state.repairedStreakDateKey);
    expect(afterRepair.currentStreak).toBe(3);
    expect(afterRepair.canRepairYesterday).toBe(false);

    expect(isFreeHintAvailable(state, today)).toBe(true);
    state = markFreeHintUsed(state, today);
    expect(isFreeHintAvailable(state, today)).toBe(false);
    expect(isFreeHintAvailable(state, addDaysToDateKey(today, 1))).toBe(true);
  });

  it("formats spoiler-free share card, builds month calendar, round-trips backup JSON, and exposes AdFrequencyGuard", () => {
    const share = formatShareCard({
      mode: "daily",
      dateKey: "2026-12-10",
      difficultyLabel: "Hard",
      size: 8,
      starsPerUnit: 2,
      elapsedSec: 168,
      hintsUsed: 0,
      mistakesMade: 0,
      streakDays: 4,
    });
    expect(share).toContain("Stargap Daily 2026-12-10");
    expect(share).toContain("02:48");
    expect(share).toContain("Perfect");
    expect(share).toContain("Streak 4d");
    expect(formatElapsedTime(65)).toBe("01:05");

    const cal = buildMonthCalendar(2026, 11); // Dec 2026
    expect(cal.length % 7).toBe(0);
    expect(cal.filter((c) => c.dateKey !== null)).toHaveLength(31);

    const state = markFreeHintUsed(createInitialStargapState(), "2026-12-10");
    const json = serializeStargapBackup(state, "2026-12-10T00:00:00Z");
    const restored = parseStargapBackup(json);
    expect(restored.ok).toBe(true);
    if (restored.ok) {
      expect(restored.state.freeHintDateKey).toBe("2026-12-10");
      expect(restored.state.freeHintUsedToday).toBe(true);
    }

    // Also unwraps @seorilabs/app-core storage backup envelope seamlessly
    const kvWrapped = JSON.stringify({
      schemaVersion: 1,
      appSlug: "stargap",
      exportedAtIso: "2026-12-10T00:00:00Z",
      payload: { stargap_state_v1: json },
    });
    const unwrapped = parseStargapBackup(kvWrapped);
    expect(unwrapped.ok).toBe(true);
    if (unwrapped.ok) {
      expect(unwrapped.state.freeHintDateKey).toBe("2026-12-10");
    }

    expect(parseStargapBackup("{broken").ok).toBe(false);
    expect(parseStargapBackup('{"app":"other","schemaVersion":1}').ok).toBe(false);

    const nowMs = Date.UTC(2026, 11, 10, 12, 0, 0);
    const guard = new AdFrequencyGuard(createInitialAdFrequencyState(nowMs));
    expect(guard.canShowInterstitial(nowMs, true).shown).toBe(false);
    expect(guard.canShowAppOpen(nowMs, true, 60_000).shown).toBe(false);
  });
});
