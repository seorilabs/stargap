import React from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  formatElapsedTime,
  formatShareCard,
  type PuzzleSessionState,
} from "@seorilabs/product-core";
import type { StargapPalette } from "../theme/tokens";

interface VictoryModalProps {
  visible: boolean;
  session: PuzzleSessionState;
  streakDays: number;
  bestSec: number | null;
  sharedNotice: string | null;
  palette: StargapPalette;
  t: (key: string, params?: Record<string, string | number>) => string;
  onShare: (text: string) => void;
  onNextAction: () => void;
  onClose: () => void;
}

export function VictoryModal({
  visible,
  session,
  streakDays,
  bestSec,
  sharedNotice,
  palette,
  t,
  onShare,
  onNextAction,
  onClose,
}: VictoryModalProps) {
  const insets = useSafeAreaInsets();
  const { puzzle, elapsedSec, hintsUsed, mistakesMade } = session;
  const isDaily = puzzle.mode === "daily";
  const isPerfect = hintsUsed === 0 && mistakesMade === 0;
  const difficultyLabel = t(`diff_${puzzle.difficulty}`);

  const shareText = formatShareCard({
    mode: puzzle.mode,
    dateKey: puzzle.dateKey,
    difficultyLabel,
    size: puzzle.size,
    starsPerUnit: puzzle.starsPerUnit,
    elapsedSec,
    hintsUsed,
    mistakesMade,
    streakDays,
  });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          testID="victory-modal"
          style={[
            styles.card,
            {
              backgroundColor: palette.bg,
              borderColor: palette.gold,
              paddingBottom: Math.max(18, insets.bottom + 12),
            },
          ]}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollInner}
          >
            <View style={[styles.starMedal, { backgroundColor: palette.goldSoft }]}>
              <Text style={[styles.starMedalText, { color: palette.goldText }]}>✦</Text>
            </View>

            <Text style={[styles.title, { color: palette.ink }]}>
              {isDaily ? t("victory_daily_title") : t("victory_practice_title")}
            </Text>

            {isPerfect ? (
              <View
                testID="victory-perfect-badge"
                style={[styles.perfectPill, { backgroundColor: palette.successSoft }]}
              >
                <Text style={[styles.perfectText, { color: palette.success }]}>
                  {t("victory_perfect_badge")}
                </Text>
              </View>
            ) : null}

            <View style={styles.metricsRow}>
              <View
                style={[
                  styles.metricBox,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.metricValue, { color: palette.ink }]}>
                  {formatElapsedTime(elapsedSec)}
                </Text>
                <Text style={[styles.metricLabel, { color: palette.muted }]}>
                  {t("metric_time")}
                </Text>
              </View>

              <View
                style={[
                  styles.metricBox,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.metricValue, { color: palette.ink }]}>
                  {hintsUsed}
                </Text>
                <Text style={[styles.metricLabel, { color: palette.muted }]}>
                  {t("metric_hints")}
                </Text>
              </View>

              <View
                style={[
                  styles.metricBox,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.metricValue, { color: palette.goldText }]}>
                  {isDaily
                    ? t("chip_streak", { days: streakDays })
                    : bestSec !== null
                      ? formatElapsedTime(bestSec)
                      : formatElapsedTime(elapsedSec)}
                </Text>
                <Text style={[styles.metricLabel, { color: palette.muted }]}>
                  {isDaily ? t("metric_streak") : t("metric_best")}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.sharePreview,
                { backgroundColor: palette.surfaceAlt, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.sharePreviewText, { color: palette.ink }]}>
                {shareText}
              </Text>
            </View>

            {sharedNotice ? (
              <Text
                testID="victory-share-notice"
                style={[styles.sharedNotice, { color: palette.success }]}
              >
                {sharedNotice}
              </Text>
            ) : null}

            <Pressable
              testID="btn-share-result"
              onPress={() => onShare(shareText)}
              style={[styles.primaryBtn, { backgroundColor: palette.goldActionBg }]}
            >
              <Text style={[styles.primaryBtnText, { color: palette.onGold }]}>
                {t("btn_share_result")}
              </Text>
            </Pressable>

            <Pressable
              testID="btn-victory-next"
              onPress={onNextAction}
              style={[
                styles.secondaryBtn,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.secondaryBtnText, { color: palette.ink }]}>
                {isDaily ? t("btn_go_practice") : t("btn_next_practice")}
              </Text>
            </Pressable>

            <Pressable testID="btn-victory-close" onPress={onClose} style={styles.closeBtn}>
              <Text style={[styles.closeBtnText, { color: palette.muted }]}>
                {t("btn_view_board")}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(14, 21, 38, 0.65)",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1.5,
    paddingTop: 20,
    paddingHorizontal: 20,
    maxHeight: "90%",
  },
  scrollInner: {
    alignItems: "center",
    paddingBottom: 4,
  },
  starMedal: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  starMedalText: {
    fontSize: 28,
    fontWeight: "800",
  },
  title: {
    fontSize: 21,
    fontWeight: "800",
    marginBottom: 6,
  },
  perfectPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  perfectText: {
    fontSize: 12,
    fontWeight: "700",
  },
  metricsRow: {
    flexDirection: "row",
    gap: 8,
    width: "100%",
    marginTop: 4,
    marginBottom: 12,
  },
  metricBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
  },
  metricValue: {
    fontSize: 16,
    fontWeight: "800",
  },
  metricLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  sharePreview: {
    width: "100%",
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
  },
  sharePreviewText: {
    fontSize: 11.5,
    lineHeight: 17,
    fontFamily: "monospace",
  },
  sharedNotice: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
  },
  primaryBtn: {
    width: "100%",
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    marginBottom: 8,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: "800",
  },
  secondaryBtn: {
    width: "100%",
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: "center",
    marginBottom: 6,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: "700",
  },
  closeBtn: {
    paddingVertical: 8,
  },
  closeBtnText: {
    fontSize: 13,
    fontWeight: "600",
  },
});
