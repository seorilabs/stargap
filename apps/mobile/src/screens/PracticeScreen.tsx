import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  DIFFICULTY_ORDER,
  DIFFICULTY_SPECS,
  evaluateBoard,
  formatElapsedTime,
  type DifficultyId,
  type DifficultyStats,
  type PuzzleSessionState,
} from "@seorilabs/product-core";
import type { StargapPalette } from "../theme/tokens";

interface PracticeScreenProps {
  activePractice: PuzzleSessionState | null;
  difficultyStats: Record<DifficultyId, DifficultyStats>;
  palette: StargapPalette;
  t: (key: string, params?: Record<string, string | number>) => string;
  onStartDifficulty: (difficulty: DifficultyId) => void;
  onResumePractice: () => void;
  onOpenSettings: () => void;
}

const TIER_DOTS: Record<DifficultyId, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
  expert: 4,
};

function DifficultyGlyph({
  difficulty,
  palette,
}: {
  difficulty: DifficultyId;
  palette: StargapPalette;
}) {
  const spec = DIFFICULTY_SPECS[difficulty];
  const dots = TIER_DOTS[difficulty];
  return (
    <View
      style={[
        styles.glyphBox,
        {
          borderColor: palette.regionBorder,
          backgroundColor: palette.goldSoft,
        },
      ]}
    >
      <Text style={[styles.glyphStars, { color: palette.goldText }]}>
        {spec.starsPerUnit === 2 ? "★★" : "★"}
      </Text>
      <Text style={[styles.glyphSize, { color: palette.ink }]}>
        {spec.size}×{spec.size}
      </Text>
      <View style={styles.glyphDots}>
        {[1, 2, 3, 4].map((level) => (
          <View
            key={level}
            style={[
              styles.glyphDot,
              {
                backgroundColor: palette.regionBorder,
                opacity: level <= dots ? 0.85 : 0.2,
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

export function PracticeScreen({
  activePractice,
  difficultyStats,
  palette,
  t,
  onStartDifficulty,
  onResumePractice,
  onOpenSettings,
}: PracticeScreenProps) {
  const resumable = activePractice && !activePractice.solved ? activePractice : null;
  const resumableEval = resumable
    ? evaluateBoard(resumable.puzzle, resumable.marks)
    : null;

  return (
    <ScrollView
      testID="practice-screen"
      style={styles.root}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerCol}>
          <Text style={[styles.title, { color: palette.ink }]}>
            {t("practice_title")}
          </Text>
          <Text style={[styles.subtitle, { color: palette.muted }]}>
            {t("practice_subtitle")}
          </Text>
        </View>
        <Pressable
          testID="btn-practice-settings"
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

      {resumable && resumableEval ? (
        <View
          testID="practice-resume-card"
          style={[
            styles.resumeCard,
            { backgroundColor: palette.goldSoft, borderColor: palette.gold },
          ]}
        >
          <View style={styles.resumeTextCol}>
            <Text style={[styles.resumeTitle, { color: palette.ink }]}>
              {t("practice_resume_title", {
                difficulty: t(`diff_${resumable.puzzle.difficulty}`),
              })}
            </Text>
            <Text style={[styles.resumeSub, { color: palette.goldText }]}>
              {t("practice_resume_sub", {
                stars: resumable.puzzle.starsPerUnit,
                size: resumable.puzzle.size,
                placed: resumableEval.starCount,
                total: resumableEval.targetStars,
              })}
            </Text>
          </View>
          <Pressable
            testID="btn-resume-practice"
            onPress={onResumePractice}
            style={[styles.resumeBtn, { backgroundColor: palette.goldActionBg }]}
          >
            <Text style={[styles.resumeBtnText, { color: palette.onGold }]}>
              {t("btn_resume")}
            </Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.cardsCol}>
        {DIFFICULTY_ORDER.map((diff) => {
          const stats = difficultyStats[diff];
          const hasSolved = stats.solvedCount > 0 && stats.bestSec !== null;
          const statText = hasSolved
            ? t("practice_stat_line", {
                count: stats.solvedCount,
                best: formatElapsedTime(stats.bestSec!),
              })
            : t("practice_stat_empty");

          return (
            <View
              key={diff}
              testID={`practice-card-${diff}`}
              style={[
                styles.diffCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <DifficultyGlyph difficulty={diff} palette={palette} />
              <View style={styles.diffInfo}>
                <Text style={[styles.diffName, { color: palette.ink }]}>
                  {t(`diff_${diff}`)}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.diffDesc, { color: palette.muted }]}
                >
                  {t(`diff_${diff}_desc`)}
                </Text>
                <Text
                  style={[
                    styles.diffStat,
                    { color: hasSolved ? palette.goldText : palette.muted },
                  ]}
                >
                  {statText}
                </Text>
              </View>
              <Pressable
                testID={`btn-start-practice-${diff}`}
                onPress={() => onStartDifficulty(diff)}
                style={[styles.playBtn, { backgroundColor: palette.ink }]}
              >
                <Text style={[styles.playBtnText, { color: palette.bg }]}>
                  {t("btn_new_puzzle")}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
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
    paddingBottom: 20,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 14,
    gap: 10,
  },
  headerCol: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
  },
  subtitle: {
    fontSize: 13,
    marginTop: 3,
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
  resumeCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    gap: 12,
  },
  resumeTextCol: {
    flex: 1,
  },
  resumeTitle: {
    fontSize: 14.5,
    fontWeight: "800",
  },
  resumeSub: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 3,
  },
  resumeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  resumeBtnText: {
    fontSize: 13,
    fontWeight: "800",
  },
  cardsCol: {
    gap: 11,
  },
  diffCard: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 16,
    padding: 13,
    gap: 12,
  },
  glyphBox: {
    width: 58,
    height: 58,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
  },
  glyphStars: {
    fontSize: 13,
    fontWeight: "800",
  },
  glyphSize: {
    fontSize: 11.5,
    fontWeight: "800",
  },
  glyphDots: {
    flexDirection: "row",
    gap: 3,
    marginTop: 3,
  },
  glyphDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  diffInfo: {
    flex: 1,
    gap: 2,
  },
  diffName: {
    fontSize: 16,
    fontWeight: "800",
  },
  diffDesc: {
    fontSize: 12,
  },
  diffStat: {
    fontSize: 11.5,
    fontWeight: "700",
    marginTop: 2,
  },
  playBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  playBtnText: {
    fontSize: 13,
    fontWeight: "800",
  },
});
