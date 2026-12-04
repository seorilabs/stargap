import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { StargapPalette } from "../theme/tokens";

interface RewardedPromptModalProps {
  visible: boolean;
  title: string;
  body: string;
  palette: StargapPalette;
  t: (key: string, params?: Record<string, string | number>) => string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function RewardedPromptModal({
  visible,
  title,
  body,
  palette,
  t,
  onConfirm,
  onCancel,
}: RewardedPromptModalProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View
          testID="rewarded-prompt-modal"
          style={[
            styles.card,
            {
              backgroundColor: palette.bg,
              borderColor: palette.border,
              paddingBottom: Math.max(20, insets.bottom + 14),
            },
          ]}
        >
          <Text style={[styles.title, { color: palette.ink }]}>{title}</Text>
          <Text style={[styles.body, { color: palette.muted }]}>{body}</Text>
          <View style={styles.actions}>
            <Pressable
              testID="btn-cancel-rewarded"
              onPress={onCancel}
              style={[
                styles.cancelBtn,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.cancelText, { color: palette.ink }]}>
                {t("btn_cancel")}
              </Text>
            </Pressable>
            <Pressable
              testID="btn-confirm-rewarded"
              onPress={onConfirm}
              style={[styles.confirmBtn, { backgroundColor: palette.goldActionBg }]}
            >
              <Text style={[styles.confirmText, { color: palette.onGold }]}>
                {t("btn_watch_ad")}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(14, 21, 38, 0.62)",
    justifyContent: "center",
    padding: 22,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 8,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 18,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 13,
    alignItems: "center",
  },
  cancelText: {
    fontSize: 14,
    fontWeight: "700",
  },
  confirmBtn: {
    flex: 1.4,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
  },
  confirmText: {
    fontSize: 14,
    fontWeight: "800",
  },
});
