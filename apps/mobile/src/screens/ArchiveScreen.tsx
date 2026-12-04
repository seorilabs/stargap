import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  DIFFICULTY_ORDER,
  buildMonthCalendar,
  computeStreakSummary,
  diffDaysBetweenKeys,
  formatElapsedTime,
  isArchiveDateAccessible,
  type StargapState,
  type SupportedLocale,
} from "@seorilabs/product-core";
import type { StargapPalette } from "../theme/tokens";

interface ArchiveScreenProps {
  state: StargapState;
  todayKey: string;
  locale: SupportedLocale;
  palette: StargapPalette;
  t: (key: string, params?: Record<string, string | number>) => string;
  onSelectDate: (dateKey: string) => void;
  onRepairStreak: () => void;
  onGoToday: () => void;
  onOpenSettings: () => void;
}

function MiniLockIcon({ color }: { color: string }) {
  return (
    <View style={styles.lockWrap}>
      <View style={[styles.lockShackle, { borderColor: color }]} />
      <View style={[styles.lockBody, { backgroundColor: color }]} />
    </View>
  );
}

export function ArchiveScreen({
  state,
  todayKey,
  locale,
  palette,
  t,
  onSelectDate,
  onRepairStreak,
  onGoToday,
  onOpenSettings,
}: ArchiveScreenProps) {
  const [todayYear, todayMonth] = useMemo(() => {
    const parts = todayKey.split("-").map(Number);
    return [parts[0] ?? 2026, (parts[1] ?? 12) - 1];
  }, [todayKey]);

  const [viewYear, setViewYear] = useState(todayYear);
  const [viewMonth, setViewMonth] = useState(todayMonth);

  const streak = useMemo(
    () =>
      computeStreakSummary(
        state.dailyRecords,
        todayKey,
        state.repairedStreakDateKey,
      ),
    [state.dailyRecords, state.repairedStreakDateKey, todayKey],
  );

  const totalSolvedAll = useMemo(
    () =>
      DIFFICULTY_ORDER.reduce(
        (acc, d) => acc + state.difficultyStats[d].solvedCount,
        0,
      ),
    [state.difficultyStats],
  );

  const noHintRate = useMemo(() => {
    if (totalSolvedAll === 0) return 0;
    const totalNoHint = DIFFICULTY_ORDER.reduce(
      (acc, d) => acc + state.difficultyStats[d].noHintCount,
      0,
    );
    return Math.round((totalNoHint / totalSolvedAll) * 100);
  }, [state.difficultyStats, totalSolvedAll]);

  const calendarCells = useMemo(
    () => buildMonthCalendar(viewYear, viewMonth),
    [viewMonth, viewYear],
  );

  const maxAvgSec = useMemo(() => {
    let mx = 1;
    for (const d of DIFFICULTY_ORDER) {
      const s = state.difficultyStats[d];
      if (s.solvedCount > 0) {
        mx = Math.max(mx, s.totalSec / s.solvedCount);
      }
    }
    return mx;
  }, [state.difficultyStats]);

  const isCurrentMonth = viewYear === todayYear && viewMonth === todayMonth;

  const shiftMonth = (delta: number) => {
    const dt = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    const ny = dt.getUTCFullYear();
    const nm = dt.getUTCMonth();
    if (ny > todayYear || (ny === todayYear && nm > todayMonth)) return;
    if (ny < 2026) return;
    setViewYear(ny);
    setViewMonth(nm);
  };

  const monthLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(locale, {
        year: "numeric",
        month: "long",
        timeZone: "UTC",
      }).format(new Date(Date.UTC(viewYear, viewMonth, 15)));
    } catch {
      return `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
    }
  }, [locale, viewMonth, viewYear]);

  const weekdays = [
    t("weekday_sun"),
    t("weekday_mon"),
    t("weekday_tue"),
    t("weekday_wed"),
    t("weekday_thu"),
    t("weekday_fri"),
    t("weekday_sat"),
  ];

  return (
    <ScrollView
      testID="archive-screen"
      style={styles.root}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: palette.ink }]}>
          {t("archive_title")}
        </Text>
        <Pressable
          testID="btn-archive-settings"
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

      {/* Top 3 KPI Summary */}
      <View style={styles.kpiRow}>
        <View
          style={[
            styles.kpiCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text testID="kpi-streak" style={[styles.kpiVal, { color: palette.goldText }]}>
            {t("chip_streak", { days: streak.currentStreak })}
          </Text>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t("kpi_streak")}
          </Text>
        </View>

        <View
          style={[
            styles.kpiCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text testID="kpi-solved" style={[styles.kpiVal, { color: palette.ink }]}>
            {totalSolvedAll}
          </Text>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t("kpi_total_solved")}
          </Text>
        </View>

        <View
          style={[
            styles.kpiCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text testID="kpi-no-hint" style={[styles.kpiVal, { color: palette.success }]}>
            {totalSolvedAll > 0 ? `${noHintRate}%` : "—"}
          </Text>
          <Text style={[styles.kpiLabel, { color: palette.muted }]}>
            {t("kpi_no_hint")}
          </Text>
        </View>
      </View>

      {streak.canRepairYesterday ? (
        <View
          testID="repair-streak-banner"
          style={[
            styles.repairBanner,
            { backgroundColor: palette.goldSoft, borderColor: palette.gold },
          ]}
        >
          <Text style={[styles.repairText, { color: palette.ink }]}>
            {t("banner_repair_streak")}
          </Text>
          <Pressable
            testID="btn-repair-streak"
            onPress={onRepairStreak}
            style={[styles.repairBtn, { backgroundColor: palette.goldActionBg }]}
          >
            <Text style={[styles.repairBtnText, { color: palette.onGold }]}>
              {t("btn_repair")}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Monthly Archive Calendar */}
      <View
        style={[
          styles.calendarCard,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <View style={styles.calHeader}>
          <Pressable
            testID="btn-cal-prev"
            onPress={() => shiftMonth(-1)}
            hitSlop={6}
            style={[styles.calNavBtn, { backgroundColor: palette.surfaceAlt }]}
          >
            <Text style={[styles.calNavText, { color: palette.ink }]}>‹</Text>
          </Pressable>
          <Text testID="cal-month-label" style={[styles.calMonth, { color: palette.ink }]}>
            {monthLabel}
          </Text>
          <Pressable
            testID="btn-cal-next"
            onPress={() => shiftMonth(1)}
            hitSlop={6}
            disabled={isCurrentMonth}
            style={[
              styles.calNavBtn,
              {
                backgroundColor: palette.surfaceAlt,
                opacity: isCurrentMonth ? 0.35 : 1,
              },
            ]}
          >
            <Text style={[styles.calNavText, { color: palette.ink }]}>›</Text>
          </Pressable>
        </View>

        <View style={styles.weekdayRow}>
          {weekdays.map((wd, idx) => (
            <Text
              key={idx}
              style={[styles.weekdayText, { color: palette.muted }]}
            >
              {wd}
            </Text>
          ))}
        </View>

        <View style={styles.calGrid}>
          {calendarCells.map((cell, idx) => {
            if (!cell.dateKey || cell.dayNumber === null) {
              return <View key={idx} style={styles.calCellEmpty} />;
            }
            const dateKey = cell.dateKey;
            const isFuture = diffDaysBetweenKeys(dateKey, todayKey) < 0;
            const isSolved = dateKey in state.dailyRecords;
            const isInProgress = !isSolved && dateKey in state.dailyInProgress;
            const isAccessible = isArchiveDateAccessible(state, dateKey, todayKey);
            const isToday = dateKey === todayKey;

            const isLocked = !isSolved && !isFuture && !isAccessible;

            return (
              <Pressable
                key={dateKey}
                testID={`cal-day-${dateKey}`}
                disabled={isFuture}
                onPress={() => onSelectDate(dateKey)}
                style={[
                  styles.calCell,
                  {
                    backgroundColor: isSolved
                      ? palette.goldActionBg
                      : isInProgress
                        ? palette.goldSoft
                        : isToday
                          ? palette.surfaceAlt
                          : "transparent",
                    borderColor: isToday
                      ? palette.ink
                      : isInProgress
                        ? palette.gold
                        : "transparent",
                    borderWidth: isToday || isInProgress ? 1.5 : 1,
                    opacity: isFuture ? 0.38 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.calDayNum,
                    {
                      color: isSolved
                        ? palette.onGold
                        : isAccessible
                          ? palette.ink
                          : palette.muted,
                    },
                  ]}
                >
                  {cell.dayNumber}
                </Text>
                {isLocked ? (
                  <View style={styles.calLockSlot}>
                    <MiniLockIcon color={palette.muted} />
                  </View>
                ) : (
                  <Text
                    style={[
                      styles.calSubMark,
                      {
                        color: isSolved
                          ? palette.onGold
                          : isAccessible
                            ? palette.goldText
                            : palette.muted,
                      },
                    ]}
                  >
                    {isSolved ? "★" : isFuture ? " " : "•"}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>

        <View style={styles.legendRow}>
          <Text style={[styles.legendItem, { color: palette.goldText }]}>
            ★ {t("archive_legend_solved")}
          </Text>
          <Text style={[styles.legendItem, { color: palette.goldText }]}>
            • {t("archive_legend_free")}
          </Text>
          <View style={styles.legendLockRow}>
            <MiniLockIcon color={palette.muted} />
            <Text style={[styles.legendItem, { color: palette.muted }]}>
              {t("archive_legend_locked")}
            </Text>
          </View>
        </View>
      </View>

      {/* Difficulty Average Time Chart or Honest Empty State */}
      <Text style={[styles.sectionTitle, { color: palette.ink }]}>
        {t("stats_section_title")}
      </Text>

      {totalSolvedAll === 0 ? (
        <View
          testID="stats-empty-state"
          style={[
            styles.emptyCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.emptyIcon, { color: palette.goldText }]}>✦</Text>
          <Text style={[styles.emptyTitle, { color: palette.ink }]}>
            {t("stats_empty_title")}
          </Text>
          <Text style={[styles.emptyBody, { color: palette.muted }]}>
            {t("stats_empty_body")}
          </Text>
          <Pressable
            testID="btn-empty-go-today"
            onPress={onGoToday}
            style={[styles.emptyCta, { backgroundColor: palette.goldActionBg }]}
          >
            <Text style={[styles.emptyCtaText, { color: palette.onGold }]}>
              {t("btn_go_today")}
            </Text>
          </Pressable>
        </View>
      ) : (
        <View
          testID="stats-bar-chart"
          style={[
            styles.chartCard,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          {DIFFICULTY_ORDER.map((diff) => {
            const s = state.difficultyStats[diff];
            const avg = s.solvedCount > 0 ? Math.round(s.totalSec / s.solvedCount) : 0;
            const pct = s.solvedCount > 0 ? Math.max(10, Math.round((avg / maxAvgSec) * 100)) : 0;

            return (
              <View key={diff} style={styles.barRow}>
                <View style={styles.barHeader}>
                  <Text style={[styles.barLabel, { color: palette.ink }]}>
                    {t(`diff_${diff}`)}
                  </Text>
                  <Text style={[styles.barSummary, { color: palette.muted }]}>
                    {s.solvedCount > 0
                      ? t("stats_bar_summary", {
                          avg: formatElapsedTime(avg),
                          count: s.solvedCount,
                        })
                      : "—"}
                  </Text>
                </View>
                <View style={[styles.barTrack, { backgroundColor: palette.surfaceAlt }]}>
                  {s.solvedCount > 0 ? (
                    <View
                      style={[
                        styles.barFill,
                        { width: `${pct}%`, backgroundColor: palette.goldActionBg },
                      ]}
                    />
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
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
  kpiRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  kpiCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
  },
  kpiVal: {
    fontSize: 18,
    fontWeight: "800",
  },
  kpiLabel: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: "600",
  },
  repairBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1.25,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    gap: 10,
  },
  repairText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "700",
  },
  repairBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
  },
  repairBtnText: {
    fontSize: 12,
    fontWeight: "800",
  },
  calendarCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
  },
  calHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  calNavBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  calNavText: {
    fontSize: 20,
    fontWeight: "800",
  },
  calMonth: {
    fontSize: 15,
    fontWeight: "800",
  },
  weekdayRow: {
    flexDirection: "row",
    marginBottom: 6,
  },
  weekdayText: {
    flex: 1,
    textAlign: "center",
    fontSize: 11,
    fontWeight: "700",
  },
  calGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  calCellEmpty: {
    width: "14.285%",
    height: 40,
  },
  calCell: {
    width: "14.285%",
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  calDayNum: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  calSubMark: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "800",
  },
  legendRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(128,128,128,0.22)",
  },
  legendLockRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  calLockSlot: {
    height: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  lockWrap: {
    width: 9,
    height: 10,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  lockShackle: {
    width: 6,
    height: 5,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    borderWidth: 1.4,
    borderBottomWidth: 0,
    marginBottom: -1,
  },
  lockBody: {
    width: 9,
    height: 6,
    borderRadius: 1.5,
  },
  legendItem: {
    fontSize: 11.5,
    fontWeight: "700",
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 10,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    gap: 6,
  },
  emptyIcon: {
    fontSize: 24,
    fontWeight: "800",
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "800",
  },
  emptyBody: {
    fontSize: 12.5,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 6,
  },
  emptyCta: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  emptyCtaText: {
    fontSize: 13,
    fontWeight: "800",
  },
  chartCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  barRow: {
    gap: 5,
  },
  barHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  barLabel: {
    fontSize: 13,
    fontWeight: "700",
  },
  barSummary: {
    fontSize: 12,
    fontWeight: "600",
  },
  barTrack: {
    height: 10,
    borderRadius: 5,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 5,
  },
});
