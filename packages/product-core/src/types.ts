export type BoardSize = 6 | 7 | 8 | 9 | 10;
export type StarsPerUnit = 1 | 2;
export type DifficultyId = "easy" | "medium" | "hard" | "expert";
export type PuzzleMode = "daily" | "practice";
export type CellMark = "empty" | "cross" | "auto_cross" | "star";
export type InputMode = "cycle" | "star" | "cross";
export type ThemePreference = "system" | "light" | "dark";

export interface StarBattlePuzzle {
  id: string;
  mode: PuzzleMode;
  dateKey?: string;
  difficulty: DifficultyId;
  size: BoardSize;
  starsPerUnit: StarsPerUnit;
  /** Length size*size, values 0..size-1, each region 4-connected */
  regions: number[];
  /** Sorted cell indices of the unique solution (length size * starsPerUnit) */
  solution: number[];
}

export type ConflictType =
  | "adjacent_stars"
  | "row_overflow"
  | "col_overflow"
  | "region_overflow";

export interface BoardConflict {
  type: ConflictType;
  cells: number[];
  unitIndex?: number;
}

export interface BoardEvaluation {
  starCount: number;
  targetStars: number;
  conflicts: BoardConflict[];
  conflictCells: number[];
  rowCounts: number[];
  colCounts: number[];
  regionCounts: number[];
  isSolved: boolean;
}

export type HintRuleId =
  | "wrong_star"
  | "star_neighbors"
  | "unit_full"
  | "last_cells_forced"
  | "region_line_lock"
  | "line_region_lock"
  | "adjacency_intersection"
  | "solver_deduction";

export type HintAction = "place_star" | "mark_cross" | "remove_wrong_star";

export interface HintStep {
  ruleId: HintRuleId;
  action: HintAction;
  targetCells: number[];
  highlightCells: number[];
  unitType?: "row" | "col" | "region";
  unitIndex?: number;
}

export interface PuzzleSessionState {
  puzzle: StarBattlePuzzle;
  marks: CellMark[];
  undoStack: CellMark[][];
  elapsedSec: number;
  hintsUsed: number;
  mistakesMade: number;
  solved: boolean;
  solvedAtIso?: string;
}

export interface DailyRecord {
  dateKey: string;
  difficulty: DifficultyId;
  size: BoardSize;
  starsPerUnit: StarsPerUnit;
  elapsedSec: number;
  hintsUsed: number;
  mistakesMade: number;
  solvedAtIso: string;
}

export interface DifficultyStats {
  solvedCount: number;
  bestSec: number | null;
  totalSec: number;
  noHintCount: number;
}

export interface UserSettings {
  autoCross: boolean;
  highlightConflicts: boolean;
  showTimer: boolean;
  hapticsEnabled: boolean;
  inputMode: InputMode;
  theme: ThemePreference;
  language: string;
}

export interface StargapState {
  schemaVersion: 1;
  onboarded: boolean;
  settings: UserSettings;
  freeHintDateKey: string | null;
  freeHintUsedToday: boolean;
  unlockedArchiveDates: string[];
  repairedStreakDateKey: string | null;
  dailyRecords: Record<string, DailyRecord>;
  dailyInProgress: Record<string, PuzzleSessionState>;
  activePractice: PuzzleSessionState | null;
  practiceCounters: Record<DifficultyId, number>;
  difficultyStats: Record<DifficultyId, DifficultyStats>;
}

export interface StreakSummary {
  currentStreak: number;
  bestStreak: number;
  totalDailySolved: number;
  canRepairYesterday: boolean;
  yesterdayDateKey: string;
}

export interface StargapBackupEnvelope {
  app: "stargap";
  schemaVersion: 1;
  exportedAtIso: string;
  state: StargapState;
}

export interface CompactPuzzleSeed {
  size: BoardSize;
  starsPerUnit: StarsPerUnit;
  difficulty: DifficultyId;
  /** Digit string '0'..'9' of length size*size */
  regions: string;
  /** Sorted solution cell indices */
  solution: number[];
}

export interface DifficultySpec {
  id: DifficultyId;
  size: BoardSize;
  starsPerUnit: StarsPerUnit;
}

export const DIFFICULTY_SPECS: Record<DifficultyId, DifficultySpec> = {
  easy: { id: "easy", size: 6, starsPerUnit: 1 },
  medium: { id: "medium", size: 8, starsPerUnit: 1 },
  hard: { id: "hard", size: 8, starsPerUnit: 2 },
  expert: { id: "expert", size: 10, starsPerUnit: 2 },
};

export const DIFFICULTY_ORDER: DifficultyId[] = ["easy", "medium", "hard", "expert"];
