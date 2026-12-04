import React from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { StargapPalette } from "../theme/tokens";

interface RuleOnboardingModalProps {
  visible: boolean;
  starsPerUnit: 1 | 2;
  palette: StargapPalette;
  t: (key: string, params?: Record<string, string | number>) => string;
  onClose: () => void;
}

function MiniDiagram({
  gridN,
  palette,
  stars,
  crosses,
  regions,
  dangerCrosses,
}: {
  gridN: 3 | 4;
  palette: StargapPalette;
  stars: number[];
  crosses: number[];
  regions?: number[];
  dangerCrosses?: boolean;
}) {
  const starSet = new Set(stars);
  const crossSet = new Set(crosses);
  const indices = Array.from({ length: gridN }, (_, i) => i);

  return (
    <View
      style={[
        styles.miniGrid,
        { borderColor: palette.regionBorder, backgroundColor: palette.surface },
      ]}
    >
      {indices.map((r) => (
        <View key={r} style={styles.miniRow}>
          {indices.map((c) => {
            const idx = r * gridN + c;
            const reg = regions ? (regions[idx] ?? 0) : 0;
            const sameTop = !regions || r === 0 || regions[(r - 1) * gridN + c] === reg;
            const sameLeft = !regions || c === 0 || regions[r * gridN + (c - 1)] === reg;
            const tint = regions
              ? (palette.regionTints[reg % palette.regionTints.length] ?? palette.surface)
              : palette.surfaceAlt;
            const isCross = crossSet.has(idx);
            const isStar = starSet.has(idx);
            return (
              <View
                key={idx}
                style={[
                  styles.miniCell,
                  {
                    backgroundColor:
                      isCross && dangerCrosses ? palette.dangerSoft : tint,
                    borderTopWidth: r === 0 ? 0 : sameTop ? 0.75 : 2,
                    borderLeftWidth: c === 0 ? 0 : sameLeft ? 0.75 : 2,
                    borderTopColor: sameTop ? palette.cellBorder : palette.regionBorder,
                    borderLeftColor: sameLeft ? palette.cellBorder : palette.regionBorder,
                  },
                ]}
              >
                {isStar ? (
                  <Text
                    style={[
                      gridN === 4 ? styles.miniStar4 : styles.miniStar3,
                      { color: palette.starFill },
                    ]}
                  >
                    ★
                  </Text>
                ) : isCross ? (
                  <Text
                    style={[
                      styles.miniCross,
                      { color: dangerCrosses ? palette.danger : palette.crossInk },
                    ]}
                  >
                    ×
                  </Text>
                ) : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

// Mathematically valid 4x4 1-star placement: (0,1), (1,3), (2,0), (3,2)
// Zero orthogonal or diagonal touches; 1 star per row, col, and 4-connected region.
const VALID_4X4_STARS = [1, 7, 8, 14];
const VALID_4X4_REGIONS = [
  0, 0, 0, 1,
  2, 0, 1, 1,
  2, 2, 3, 1,
  2, 3, 3, 3,
];

export function RuleOnboardingModal({
  visible,
  starsPerUnit,
  palette,
  t,
  onClose,
}: RuleOnboardingModalProps) {
  const insets = useSafeAreaInsets();
  const rule1Body =
    starsPerUnit === 2 ? t("rule_1_body_two") : t("rule_1_body_one");

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          testID="onboarding-modal"
          style={[
            styles.sheet,
            {
              backgroundColor: palette.bg,
              borderColor: palette.border,
              paddingBottom: Math.max(20, insets.bottom + 14),
            },
          ]}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={[styles.title, { color: palette.ink }]}>
              {t("onboarding_title")}
            </Text>
            <Text style={[styles.subtitle, { color: palette.muted }]}>
              {t("onboarding_subtitle")}
            </Text>

            <View
              style={[
                styles.ruleCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <MiniDiagram
                gridN={4}
                palette={palette}
                stars={VALID_4X4_STARS}
                crosses={[]}
              />
              <View style={styles.ruleTextWrap}>
                <Text style={[styles.ruleTitle, { color: palette.ink }]}>
                  {t("rule_1_title")}
                </Text>
                <Text style={[styles.ruleBody, { color: palette.muted }]}>
                  {rule1Body}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.ruleCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <MiniDiagram
                gridN={4}
                palette={palette}
                stars={VALID_4X4_STARS}
                crosses={[]}
                regions={VALID_4X4_REGIONS}
              />
              <View style={styles.ruleTextWrap}>
                <Text style={[styles.ruleTitle, { color: palette.ink }]}>
                  {t("rule_2_title")}
                </Text>
                <Text style={[styles.ruleBody, { color: palette.muted }]}>
                  {t("rule_2_body")}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.ruleCard,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <MiniDiagram
                gridN={3}
                palette={palette}
                stars={[4]}
                crosses={[0, 1, 2, 3, 5, 6, 7, 8]}
                dangerCrosses
              />
              <View style={styles.ruleTextWrap}>
                <Text style={[styles.ruleTitle, { color: palette.ink }]}>
                  {t("rule_3_title")}
                </Text>
                <Text style={[styles.ruleBody, { color: palette.muted }]}>
                  {t("rule_3_body")}
                </Text>
              </View>
            </View>
          </ScrollView>

          <Pressable
            testID="btn-start-playing"
            onPress={onClose}
            style={[
              styles.primaryBtn,
              { backgroundColor: palette.goldActionBg },
            ]}
          >
            <Text style={[styles.primaryBtnText, { color: palette.onGold }]}>
              {t("btn_start_playing")}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(14, 21, 38, 0.64)",
    justifyContent: "center",
    padding: 18,
  },
  sheet: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    maxHeight: "88%",
  },
  title: {
    fontSize: 21,
    fontWeight: "800",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    marginBottom: 14,
  },
  ruleCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  miniGrid: {
    width: 72,
    height: 72,
    borderWidth: 2,
    borderRadius: 6,
    overflow: "hidden",
  },
  miniRow: {
    flexDirection: "row",
    flex: 1,
  },
  miniCell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  miniStar4: {
    fontSize: 11.5,
    fontWeight: "800",
    includeFontPadding: false,
  },
  miniStar3: {
    fontSize: 15,
    fontWeight: "800",
    includeFontPadding: false,
  },
  miniCross: {
    fontSize: 12,
    fontWeight: "700",
    includeFontPadding: false,
  },
  ruleTextWrap: {
    flex: 1,
  },
  ruleTitle: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 3,
  },
  ruleBody: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  primaryBtn: {
    marginTop: 10,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: "800",
  },
});
