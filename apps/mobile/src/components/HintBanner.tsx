import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { HintStep } from "@seorilabs/product-core";
import type { StargapPalette } from "../theme/tokens";

interface HintBannerProps {
  hint: HintStep;
  palette: StargapPalette;
  t: (key: string, params?: Record<string, string | number>) => string;
  onApply: () => void;
  onDismiss: () => void;
}

export function HintBanner({ hint, palette, t, onApply, onDismiss }: HintBannerProps) {
  const titleKey = `hint_rule_${hint.ruleId}_title`;
  const bodyKey = `hint_rule_${hint.ruleId}_body`;

  return (
    <View
      testID="hint-banner"
      style={[
        styles.container,
        { backgroundColor: palette.hintBg, borderColor: palette.hintBorder },
      ]}
    >
      <View style={styles.textCol}>
        <Text style={[styles.title, { color: palette.hintText }]}>
          {t("hint_badge")} · {t(titleKey)}
        </Text>
        <Text style={[styles.body, { color: palette.hintText }]}>{t(bodyKey)}</Text>
      </View>
      <View style={styles.actions}>
        <Pressable
          testID="btn-apply-hint"
          onPress={onApply}
          style={[styles.applyBtn, { backgroundColor: palette.hintActionBg }]}
        >
          <Text style={[styles.applyBtnText, { color: palette.onHintAction }]}>
            {t("hint_apply")}
          </Text>
        </Pressable>
        <Pressable
          testID="btn-dismiss-hint"
          onPress={onDismiss}
          style={[styles.dismissBtn, { borderColor: palette.hintBorder }]}
        >
          <Text style={[styles.dismissBtnText, { color: palette.hintText }]}>
            {t("hint_dismiss")}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 14,
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.25,
    gap: 6,
  },
  textCol: {
    gap: 2,
  },
  title: {
    fontSize: 12.5,
    fontWeight: "800",
  },
  body: {
    fontSize: 12,
    lineHeight: 16,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "flex-end",
  },
  applyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  applyBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
  dismissBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  dismissBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
});
