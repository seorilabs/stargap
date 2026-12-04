import {
  DIFFICULTY_ORDER,
  type DailyRecord,
  type DifficultyId,
  type DifficultyStats,
  type PuzzleSessionState,
  type StargapBackupEnvelope,
  type StargapState,
  type StreakSummary,
  type UserSettings,
} from "./types";

export const FREE_ARCHIVE_WINDOW_DAYS = 7;

export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return dateKey;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function diffDaysBetweenKeys(olderKey: string, newerKey: string): number {
  const parse = (key: string): number => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
    if (!m) return 0;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  };
  return Math.round((parse(newerKey) - parse(olderKey)) / 86_400_000);
}

export function isArchiveDateFree(dateKey: string, todayKey: string): boolean {
  const age = diffDaysBetweenKeys(dateKey, todayKey);
  return age >= 0 && age < FREE_ARCHIVE_WINDOW_DAYS;
}

export function isArchiveDateAccessible(
  state: StargapState,
  dateKey: string,
  todayKey: string,
): boolean {
  if (diffDaysBetweenKeys(dateKey, todayKey) < 0) return false;
  if (isArchiveDateFree(dateKey, todayKey)) return true;
  if (dateKey in state.dailyRecords) return true;
  return state.unlockedArchiveDates.includes(dateKey);
}

export interface CalendarCell {
  dateKey: string | null;
  dayNumber: number | null;
}

export function buildMonthCalendar(year: number, monthIndex0: number): CalendarCell[] {
  const firstDay = new Date(Date.UTC(year, monthIndex0, 1)).getUTCDay(); // 0=Sun..6=Sat
  const daysInMonth = new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
  const cells: CalendarCell[] = [];
  for (let i = 0; i < firstDay; i += 1) {
    cells.push({ dateKey: null, dayNumber: null });
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const dateKey = `${year}-${String(monthIndex0 + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ dateKey, dayNumber: d });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ dateKey: null, dayNumber: null });
  }
  return cells;
}

export function createDefaultSettings(): UserSettings {
  return {
    autoCross: true,
    highlightConflicts: true,
    showTimer: true,
    hapticsEnabled: true,
    inputMode: "cycle",
    theme: "system",
    language: "auto",
  };
}

function createEmptyStats(): Record<DifficultyId, DifficultyStats> {
  return {
    easy: { solvedCount: 0, bestSec: null, totalSec: 0, noHintCount: 0 },
    medium: { solvedCount: 0, bestSec: null, totalSec: 0, noHintCount: 0 },
    hard: { solvedCount: 0, bestSec: null, totalSec: 0, noHintCount: 0 },
    expert: { solvedCount: 0, bestSec: null, totalSec: 0, noHintCount: 0 },
  };
}

export function createInitialStargapState(): StargapState {
  return {
    schemaVersion: 1,
    onboarded: false,
    settings: createDefaultSettings(),
    freeHintDateKey: null,
    freeHintUsedToday: false,
    unlockedArchiveDates: [],
    repairedStreakDateKey: null,
    dailyRecords: {},
    dailyInProgress: {},
    activePractice: null,
    practiceCounters: { easy: 0, medium: 0, hard: 0, expert: 0 },
    difficultyStats: createEmptyStats(),
  };
}

export function isFreeHintAvailable(state: StargapState, todayKey: string): boolean {
  return state.freeHintDateKey !== todayKey || !state.freeHintUsedToday;
}

export function markFreeHintUsed(state: StargapState, todayKey: string): StargapState {
  return {
    ...state,
    freeHintDateKey: todayKey,
    freeHintUsedToday: true,
  };
}

export function unlockArchiveDate(state: StargapState, dateKey: string): StargapState {
  if (state.unlockedArchiveDates.includes(dateKey)) return state;
  return {
    ...state,
    unlockedArchiveDates: [...state.unlockedArchiveDates, dateKey].sort(),
  };
}

export function repairYesterdayStreak(state: StargapState, todayKey: string): StargapState {
  const yesterday = addDaysToDateKey(todayKey, -1);
  return {
    ...state,
    repairedStreakDateKey: yesterday,
  };
}

function updateDifficultyStats(
  stats: Record<DifficultyId, DifficultyStats>,
  difficulty: DifficultyId,
  elapsedSec: number,
  hintsUsed: number,
): Record<DifficultyId, DifficultyStats> {
  const prev = stats[difficulty];
  const clampedSec = Math.max(1, Math.round(elapsedSec));
  return {
    ...stats,
    [difficulty]: {
      solvedCount: prev.solvedCount + 1,
      bestSec: prev.bestSec === null ? clampedSec : Math.min(prev.bestSec, clampedSec),
      totalSec: prev.totalSec + clampedSec,
      noHintCount: prev.noHintCount + (hintsUsed === 0 ? 1 : 0),
    },
  };
}

export function recordSolvedSession(
  state: StargapState,
  session: PuzzleSessionState,
  nowIso = new Date().toISOString(),
): StargapState {
  const { puzzle } = session;
  const solvedAtIso = session.solvedAtIso ?? nowIso;

  if (puzzle.mode === "daily" && puzzle.dateKey) {
    const dateKey = puzzle.dateKey;
    const alreadyRecorded = dateKey in state.dailyRecords;
    const nextRecord: DailyRecord = {
      dateKey,
      difficulty: puzzle.difficulty,
      size: puzzle.size,
      starsPerUnit: puzzle.starsPerUnit,
      elapsedSec: Math.max(1, Math.round(session.elapsedSec)),
      hintsUsed: session.hintsUsed,
      mistakesMade: session.mistakesMade,
      solvedAtIso,
    };
    const nextInProgress = { ...state.dailyInProgress };
    delete nextInProgress[dateKey];

    const existingRecord = state.dailyRecords[dateKey];
    const nextDailyRecords: Record<string, DailyRecord> = {
      ...state.dailyRecords,
      [dateKey]: existingRecord ?? nextRecord,
    };

    return {
      ...state,
      dailyRecords: nextDailyRecords,
      dailyInProgress: nextInProgress,
      difficultyStats: existingRecord
        ? state.difficultyStats
        : updateDifficultyStats(
            state.difficultyStats,
            puzzle.difficulty,
            session.elapsedSec,
            session.hintsUsed,
          ),
    };
  }

  // Practice puzzle solved
  return {
    ...state,
    activePractice: { ...session, solved: true, solvedAtIso },
    practiceCounters: {
      ...state.practiceCounters,
      [puzzle.difficulty]: state.practiceCounters[puzzle.difficulty] + 1,
    },
    difficultyStats: updateDifficultyStats(
      state.difficultyStats,
      puzzle.difficulty,
      session.elapsedSec,
      session.hintsUsed,
    ),
  };
}

export function computeStreakSummary(
  dailyRecords: Readonly<Record<string, DailyRecord>>,
  todayKey: string,
  repairedStreakDateKey: string | null = null,
): StreakSummary {
  const solvedSet = new Set(Object.keys(dailyRecords));
  const yesterday = addDaysToDateKey(todayKey, -1);
  const dayBeforeYesterday = addDaysToDateKey(todayKey, -2);

  const isCovered = (dateKey: string): boolean =>
    solvedSet.has(dateKey) || repairedStreakDateKey === dateKey;

  // Current streak: starts from today if solved, otherwise from yesterday if covered
  let currentStreak = 0;
  let cursor = solvedSet.has(todayKey) ? todayKey : yesterday;
  while (isCovered(cursor)) {
    currentStreak += 1;
    cursor = addDaysToDateKey(cursor, -1);
  }

  // Best streak across all covered dates sorted ascending
  const allDates = new Set(solvedSet);
  if (repairedStreakDateKey) allDates.add(repairedStreakDateKey);
  const sorted = Array.from(allDates).sort();
  let bestStreak = 0;
  let run = 0;
  for (let i = 0; i < sorted.length; i += 1) {
    const cur = sorted[i]!;
    const prev = i > 0 ? sorted[i - 1]! : null;
    if (prev === null || diffDaysBetweenKeys(prev, cur) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
  }

  const canRepairYesterday =
    !solvedSet.has(yesterday) &&
    repairedStreakDateKey !== yesterday &&
    solvedSet.has(dayBeforeYesterday);

  return {
    currentStreak,
    bestStreak,
    totalDailySolved: solvedSet.size,
    canRepairYesterday,
    yesterdayDateKey: yesterday,
  };
}

export function formatElapsedTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export interface ShareCardInput {
  mode: "daily" | "practice";
  dateKey?: string;
  difficultyLabel: string;
  size: number;
  starsPerUnit: 1 | 2;
  elapsedSec: number;
  hintsUsed: number;
  mistakesMade: number;
  streakDays: number;
}

/**
 * Generates a spoiler-free shareable result card (never leaks actual star coordinates).
 */
export function formatShareCard(input: ShareCardInput): string {
  const header =
    input.mode === "daily" && input.dateKey
      ? `Stargap Daily ${input.dateKey}`
      : `Stargap Practice (${input.difficultyLabel})`;
  const starBadge = input.starsPerUnit === 2 ? "★★" : "★";
  const timeStr = formatElapsedTime(input.elapsedSec);
  const flawless = input.hintsUsed === 0 && input.mistakesMade === 0 ? " · Perfect" : "";
  const streakLine =
    input.mode === "daily" && input.streakDays > 0 ? ` · Streak ${input.streakDays}d` : "";

  const totalStars = input.size * input.starsPerUnit;
  const starGlyphs = "✦".repeat(input.starsPerUnit);

  return [
    `${header} · ${starBadge} ${input.size}×${input.size}`,
    `${starGlyphs} ${input.size}×${input.size} · ${totalStars}/${totalStars} ★`,
    `Time ${timeStr} · Hints ${input.hintsUsed}${flawless}${streakLine}`,
    "#Stargap #StarBattle",
  ].join("\n");
}

export function serializeStargapBackup(
  state: StargapState,
  exportedAtIso = new Date().toISOString(),
): string {
  const envelope: StargapBackupEnvelope = {
    app: "stargap",
    schemaVersion: 1,
    exportedAtIso,
    state,
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseStargapBackup(
  rawJson: string,
): { ok: true; state: StargapState } | { ok: false; error: string } {
  try {
    const rawParsed = JSON.parse(rawJson) as Record<string, unknown> | null;
    if (!rawParsed || typeof rawParsed !== "object") {
      return { ok: false, error: "invalid_json" };
    }

    // Unwrap @seorilabs/app-core BackupEnvelope when exported by storage port
    let parsed: Partial<StargapBackupEnvelope> = rawParsed as Partial<StargapBackupEnvelope>;
    if (
      rawParsed["appSlug"] === "stargap" &&
      rawParsed["schemaVersion"] === 1 &&
      rawParsed["payload"] &&
      typeof rawParsed["payload"] === "object"
    ) {
      const inner = (rawParsed["payload"] as Record<string, unknown>)["stargap_state_v1"];
      if (typeof inner === "string") {
        parsed = JSON.parse(inner) as Partial<StargapBackupEnvelope>;
      }
    }

    if (parsed.app !== "stargap" || parsed.schemaVersion !== 1 || !parsed.state) {
      return { ok: false, error: "invalid_schema" };
    }
    const s = parsed.state as Partial<StargapState>;
    if (
      s.schemaVersion !== 1 ||
      typeof s.settings !== "object" ||
      !s.settings ||
      typeof s.dailyRecords !== "object" ||
      !s.dailyRecords
    ) {
      return { ok: false, error: "corrupt_state" };
    }

    const base = createInitialStargapState();
    const mergedStats = { ...base.difficultyStats };
    if (s.difficultyStats && typeof s.difficultyStats === "object") {
      for (const diff of DIFFICULTY_ORDER) {
        const entry = s.difficultyStats[diff];
        if (entry && typeof entry.solvedCount === "number") {
          mergedStats[diff] = {
            solvedCount: Math.max(0, Math.floor(entry.solvedCount)),
            bestSec: typeof entry.bestSec === "number" ? Math.max(1, entry.bestSec) : null,
            totalSec: Math.max(0, Number(entry.totalSec) || 0),
            noHintCount: Math.max(0, Math.floor(Number(entry.noHintCount) || 0)),
          };
        }
      }
    }

    const merged: StargapState = {
      schemaVersion: 1,
      onboarded: Boolean(s.onboarded),
      settings: {
        ...base.settings,
        ...s.settings,
      },
      freeHintDateKey: typeof s.freeHintDateKey === "string" ? s.freeHintDateKey : null,
      freeHintUsedToday: Boolean(s.freeHintUsedToday),
      unlockedArchiveDates: Array.isArray(s.unlockedArchiveDates)
        ? s.unlockedArchiveDates.filter((x): x is string => typeof x === "string")
        : [],
      repairedStreakDateKey:
        typeof s.repairedStreakDateKey === "string" ? s.repairedStreakDateKey : null,
      dailyRecords: { ...s.dailyRecords },
      dailyInProgress: s.dailyInProgress && typeof s.dailyInProgress === "object" ? { ...s.dailyInProgress } : {},
      activePractice: s.activePractice ?? null,
      practiceCounters: {
        ...base.practiceCounters,
        ...(s.practiceCounters ?? {}),
      },
      difficultyStats: mergedStats,
    };

    return { ok: true, state: merged };
  } catch {
    return { ok: false, error: "parse_error" };
  }
}
