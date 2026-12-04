import React, { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import {
  evaluateBoard,
  formatElapsedTime,
  type HintStep,
  type InputMode,
  type PuzzleSessionState,
  type UserSettings,
} from "@seorilabs/product-core";
import { HintBanner } from "../components/HintBanner";
import { PuzzleBoard } from "../components/PuzzleBoard";
import type { StargapPalette } from "../theme/tokens";

interface PlayWorkspaceProps {
  session: PuzzleSessionState;
  headerTitle: string;
  backButtonLabel?: string;
  onBack?: () => void;
  streakDays?: number;
  freeHintAvailable: boolean;
  activeHint: HintStep | null;
  toastNotice: string | null;
  settings: UserSettings;
  palette: StargapPalette;
  t: (key: string, params?: Record<string, string | number>) => string;
  onCellTap: (index: number) => void;
  onDragCross: (indices: number[], paint: "cross" | "empty") => void;
  onUndo: () => void;
  onCycleInputMode: () => void;
  onRequestHint: () => void;
  onApplyHint: () => void;
  onDismissHint: () => void;
  onReset: () => void;
  onOpenRules: () => void;
  onOpenSettings: () => void;
  onOpenVictory: () => void;
}

function getInputModeLabelKey(mode: InputMode): string {
  if (mode === "cross") return "tool_mode_cross";
  if (mode === "star") return "tool_mode_star";
  return "tool_mode_cycle";
}

export function PlayWorkspace({
  session,
  headerTitle,
  backButtonLabel,
  onBack,
  streakDays = 0,
  freeHintAvailable,
  activeHint,
  toastNotice,
  settings,
  palette,
  t,
  onCellTap,
  onDragCross,
  onUndo,
  onCycleInputMode,
  onRequestHint,
  onApplyHint,
  onDismissHint,
  onReset,
  onOpenRules,
  onOpenSettings,
  onOpenVictory,
}: PlayWorkspaceProps) {
  const [resetArmed, setResetArmed] = useState(false);
  const [boardBounds, setBoardBounds] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    setResetArmed(false);
  }, [session.puzzle.id]);

  useEffect(() => {
    if (!resetArmed) return;
    const timer = setTimeout(() => setResetArmed(false), 3000);
    return () => clearTimeout(timer);
  }, [resetArmed]);

  const handleBoardWrapLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setBoardBounds((prev) =>
        prev && Math.abs(prev.width - width) < 2 && Math.abs(prev.height - height) < 2
          ? prev
          : { width, height },
      );
    }
  };

  const evalResult = useMemo(
    () => evaluateBoard(session.puzzle, session.marks),
    [session.marks, session.puzzle],
  );

  const hasAnyMark = useMemo(
    () => session.marks.some((m) => m !== "empty"),
    [session.marks],
  );

  const conflictMessage = useMemo(() => {
    if (!settings.highlightConflicts || evalResult.conflicts.length === 0) return null;
    const first = evalResult.conflicts[0]!;
    if (first.type === "adjacent_stars") return t("conflict_adjacent_stars");
    if (first.type === "row_overflow") {
      return t("conflict_row_overflow", { index: (first.unitIndex ?? 0) + 1 });
    }
    if (first.type === "col_overflow") {
      return t("conflict_col_overflow", { index: (first.unitIndex ?? 0) + 1 });
    }
    return t("conflict_region_overflow");
  }, [evalResult.conflicts, settings.highlightConflicts, t]);

  const handleResetPress = () => {
    if (!hasAnyMark || session.solved) return;
    if (!resetArmed) {
      setResetArmed(true);
      return;
    }
    setResetArmed(false);
    onReset();
  };

  const solvedActionTitle =
    session.puzzle.mode === "daily"
      ? t("victory_daily_title")
      : t("victory_practice_title");

  return (
    <View style={styles.root}>
      {/* Compact Header */}
      <View style={styles.topBar}>
        <View style={styles.topLeft}>
          {onBack && backButtonLabel ? (
            <Pressable
              testID="btn-workspace-back"
              onPress={onBack}
              hitSlop={6}
              style={[
                styles.backChip,
                { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.backChipText, { color: palette.ink }]}>
                ← {backButtonLabel}
              </Text>
            </Pressable>
          ) : null}
          <Text
            testID="workspace-title"
            numberOfLines={1}
            style={[styles.headerTitle, { color: palette.ink }]}
          >
            {headerTitle}
          </Text>
        </View>

        <View style={styles.topRight}>
          <Pressable
            testID="btn-open-rules"
            onPress={onOpenRules}
            hitSlop={6}
            accessibilityLabel={t("btn_rules")}
            style={[
              styles.iconBtn,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.iconBtnText, { color: palette.ink }]}>?</Text>
          </Pressable>
          <Pressable
            testID="btn-open-settings"
            onPress={onOpenSettings}
            hitSlop={6}
            accessibilityLabel={t("btn_settings")}
            style={[
              styles.iconBtn,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.iconBtnText, { color: palette.ink }]}>⚙</Text>
          </Pressable>
        </View>
      </View>

      {/* Single-Row Telemetry Strip */}
      <View style={styles.metaStrip}>
        <View
          style={[
            styles.metaPill,
            { backgroundColor: palette.goldSoft, borderColor: palette.gold },
          ]}
        >
          <Text style={[styles.metaPillText, { color: palette.goldText }]}>
            {t("chip_stars_rule", {
              stars: session.puzzle.starsPerUnit,
              size: session.puzzle.size,
            })}
          </Text>
        </View>

        <View
          testID="board-star-progress"
          style={[
            styles.metaPill,
            {
              backgroundColor: session.solved ? palette.successSoft : palette.surface,
              borderColor: session.solved ? palette.success : palette.border,
            },
          ]}
        >
          <Text
            style={[
              styles.metaPillText,
              { color: session.solved ? palette.success : palette.ink },
            ]}
          >
            {session.solved
              ? `✓ ${t("status_solved_badge")}`
              : t("status_stars_progress", {
                  placed: evalResult.starCount,
                  total: evalResult.targetStars,
                })}
          </Text>
        </View>

        {settings.showTimer ? (
          <View
            testID="board-timer"
            style={[
              styles.metaPill,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.metaPillText, { color: palette.muted }]}>
              ⏱ {formatElapsedTime(session.elapsedSec)}
            </Text>
          </View>
        ) : null}

        {session.puzzle.mode === "daily" && streakDays > 0 ? (
          <View
            testID="board-streak-pill"
            style={[
              styles.metaPill,
              { backgroundColor: palette.goldSoft, borderColor: palette.gold },
            ]}
          >
            <Text style={[styles.metaPillText, { color: palette.goldText }]}>
              ✦ {t("chip_streak", { days: streakDays })}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Contextual Banner (Hint / Conflict / Solved / Toast) */}
      {activeHint ? (
        <HintBanner
          hint={activeHint}
          palette={palette}
          t={t}
          onApply={onApplyHint}
          onDismiss={onDismissHint}
        />
      ) : conflictMessage ? (
        <View
          testID="conflict-banner"
          style={[
            styles.alertBar,
            { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
          ]}
        >
          <Text style={[styles.alertText, { color: palette.danger }]}>
            ! {conflictMessage}
          </Text>
        </View>
      ) : session.solved ? (
        <Pressable
          testID="solved-summary-bar"
          onPress={onOpenVictory}
          style={[
            styles.alertBar,
            { backgroundColor: palette.successSoft, borderColor: palette.success },
          ]}
        >
          <Text style={[styles.alertText, { color: palette.success }]}>
            ✦ {solvedActionTitle} · {t("btn_share_result")} →
          </Text>
        </Pressable>
      ) : toastNotice ? (
        <View
          testID="play-toast-notice"
          style={[
            styles.alertBar,
            { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.alertText, { color: palette.ink }]}>{toastNotice}</Text>
        </View>
      ) : null}

      {/* Main Centered Interactive Puzzle Board */}
      <View style={styles.boardWrap} onLayout={handleBoardWrapLayout}>
        <PuzzleBoard
          puzzle={session.puzzle}
          marks={session.marks}
          conflictCells={evalResult.conflictCells}
          highlightConflicts={settings.highlightConflicts}
          activeHint={activeHint}
          availableWidth={boardBounds?.width}
          availableHeight={boardBounds?.height}
          palette={palette}
          onCellTap={onCellTap}
          onDragCross={onDragCross}
          getCellA11yLabel={(row, col, mark) =>
            mark === "star"
              ? t("a11y_cell_star", { row, col })
              : mark === "cross" || mark === "auto_cross"
                ? t("a11y_cell_cross", { row, col })
                : t("a11y_cell_empty", { row, col })
          }
        />
        {!hasAnyMark && !session.solved && !activeHint ? (
          <Text style={[styles.dragTip, { color: palette.muted }]}>{t("drag_tip")}</Text>
        ) : null}
      </View>

      {/* Bottom 4-Button Tactile Control Bar */}
      <View style={styles.toolbar}>
        <Pressable
          testID="btn-tool-undo"
          onPress={onUndo}
          disabled={session.solved || session.undoStack.length === 0}
          style={[
            styles.toolBtn,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
              opacity: session.solved || session.undoStack.length === 0 ? 0.45 : 1,
            },
          ]}
        >
          <Text style={[styles.toolIcon, { color: palette.ink }]}>↩</Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.76}
            style={[styles.toolLabel, { color: palette.ink }]}
          >
            {t("tool_undo")}
          </Text>
        </Pressable>

        <Pressable
          testID="btn-tool-mode"
          onPress={onCycleInputMode}
          disabled={session.solved}
          style={[
            styles.toolBtn,
            {
              backgroundColor:
                settings.inputMode === "star"
                  ? palette.goldSoft
                  : settings.inputMode === "cross"
                    ? palette.surfaceAlt
                    : palette.surface,
              borderColor:
                settings.inputMode === "star" ? palette.gold : palette.border,
              opacity: session.solved ? 0.45 : 1,
            },
          ]}
        >
          <Text
            style={[
              styles.toolIcon,
              {
                color:
                  settings.inputMode === "star" ? palette.goldText : palette.ink,
              },
            ]}
          >
            {settings.inputMode === "star"
              ? "★"
              : settings.inputMode === "cross"
                ? "×"
                : "×/★"}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.76}
            style={[
              styles.toolLabel,
              {
                color:
                  settings.inputMode === "star" ? palette.goldText : palette.ink,
              },
            ]}
          >
            {t(getInputModeLabelKey(settings.inputMode))}
          </Text>
        </Pressable>

        <Pressable
          testID="btn-tool-hint"
          onPress={onRequestHint}
          disabled={session.solved}
          style={[
            styles.toolBtn,
            {
              backgroundColor: palette.hintBg,
              borderColor: palette.hintBorder,
              opacity: session.solved ? 0.45 : 1,
            },
          ]}
        >
          <Text style={[styles.toolIcon, { color: palette.hintBorder }]}>✦</Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.76}
            style={[styles.toolLabel, { color: palette.hintText }]}
          >
            {freeHintAvailable ? t("tool_hint_free") : t("tool_hint_ad")}
          </Text>
        </Pressable>

        <Pressable
          testID="btn-tool-reset"
          onPress={handleResetPress}
          disabled={session.solved || !hasAnyMark}
          style={[
            styles.toolBtn,
            {
              backgroundColor: resetArmed ? palette.dangerSoft : palette.surface,
              borderColor: resetArmed ? palette.danger : palette.border,
              opacity: session.solved || !hasAnyMark ? 0.45 : 1,
            },
          ]}
        >
          <Text
            style={[
              styles.toolIcon,
              { color: resetArmed ? palette.danger : palette.ink },
            ]}
          >
            ↺
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.76}
            style={[
              styles.toolLabel,
              { color: resetArmed ? palette.danger : palette.ink },
            ]}
          >
            {resetArmed ? t("tool_reset_confirm") : t("tool_reset")}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingTop: 8,
    paddingBottom: 6,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    marginBottom: 8,
    gap: 8,
  },
  topLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  backChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  backChipText: {
    fontSize: 12,
    fontWeight: "700",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
    flexShrink: 1,
  },
  topRight: {
    flexDirection: "row",
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBtnText: {
    fontSize: 16,
    fontWeight: "800",
  },
  metaStrip: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    paddingHorizontal: 14,
    gap: 6,
    marginBottom: 6,
  },
  metaPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  metaPillText: {
    fontSize: 11.5,
    fontWeight: "700",
  },
  alertBar: {
    marginHorizontal: 14,
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
  },
  alertText: {
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
  },
  boardWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  dragTip: {
    fontSize: 11.5,
    marginTop: 6,
    textAlign: "center",
    paddingHorizontal: 18,
  },
  toolbar: {
    flexDirection: "row",
    paddingHorizontal: 14,
    paddingTop: 6,
    gap: 8,
  },
  toolBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 2,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  toolIcon: {
    fontSize: 15,
    fontWeight: "800",
  },
  toolLabel: {
    fontSize: 10,
    fontWeight: "700",
  },
});
