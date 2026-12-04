import React, { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { ThemePreference, UserSettings } from "@seorilabs/product-core";
import type { StargapPalette } from "../theme/tokens";

const LANGUAGE_CHOICES: { code: string; label: string }[] = [
  { code: "auto", label: "Auto" },
  { code: "en", label: "English" },
  { code: "ko", label: "한국어" },
  { code: "ja", label: "日本語" },
  { code: "de", label: "Deutsch" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
  { code: "pt-BR", label: "Português" },
  { code: "it", label: "Italiano" },
  { code: "nl", label: "Nederlands" },
  { code: "pl", label: "Polski" },
  { code: "tr", label: "Türkçe" },
  { code: "id", label: "Indonesia" },
  { code: "vi", label: "Tiếng Việt" },
  { code: "zh-Hans", label: "简体中文" },
  { code: "zh-Hant", label: "繁體中文" },
];

function EditorialToggle({
  testID,
  label,
  value,
  palette,
  onToggle,
}: {
  testID: string;
  label: string;
  value: boolean;
  palette: StargapPalette;
  onToggle: (next: boolean) => void;
}) {
  return (
    <Pressable
      testID={testID}
      onPress={() => onToggle(!value)}
      hitSlop={6}
      accessible
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      style={[
        styles.toggleTrack,
        {
          backgroundColor: value ? palette.goldActionBg : palette.toggleOffTrack,
          justifyContent: value ? "flex-end" : "flex-start",
        },
      ]}
    >
      <View
        style={[
          styles.toggleThumb,
          { backgroundColor: value ? palette.onGold : palette.toggleOffThumb },
        ]}
      />
    </Pressable>
  );
}

interface SettingsModalProps {
  visible: boolean;
  settings: UserSettings;
  isPrivacyOptionsRequired: boolean;
  statusNotice: { text: string; tone: "success" | "error" } | null;
  palette: StargapPalette;
  t: (key: string, params?: Record<string, string | number>) => string;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onExportBackup: () => void;
  onRestoreBackup: (rawJson: string) => boolean;
  onOpenPrivacy: () => void;
  onClearAllData: () => void;
  onClose: () => void;
}

export function SettingsModal({
  visible,
  settings,
  isPrivacyOptionsRequired,
  statusNotice,
  palette,
  t,
  onUpdateSettings,
  onExportBackup,
  onRestoreBackup,
  onOpenPrivacy,
  onClearAllData,
  onClose,
}: SettingsModalProps) {
  const insets = useSafeAreaInsets();
  const [showRestoreBox, setShowRestoreBox] = useState(false);
  const [restoreInput, setRestoreInput] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  const themes: { id: ThemePreference; labelKey: string }[] = [
    { id: "system", labelKey: "theme_system" },
    { id: "light", labelKey: "theme_light" },
    { id: "dark", labelKey: "theme_dark" },
  ];

  const handleClose = () => {
    setConfirmClear(false);
    setShowRestoreBox(false);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <View
          testID="settings-modal"
          style={[
            styles.sheet,
            {
              backgroundColor: palette.bg,
              borderColor: palette.border,
              paddingBottom: Math.max(20, insets.bottom + 14),
            },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: palette.border }]}>
            <Text style={[styles.title, { color: palette.ink }]}>
              {t("settings_title")}
            </Text>
            <Pressable
              testID="btn-close-settings"
              onPress={handleClose}
              hitSlop={6}
              accessibilityLabel={t("hint_dismiss")}
              style={[styles.closePill, { backgroundColor: palette.surfaceAlt }]}
            >
              <Text style={[styles.closePillText, { color: palette.ink }]}>✕</Text>
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {statusNotice ? (
              <View
                testID="settings-status-notice"
                style={[
                  styles.noticeBox,
                  {
                    backgroundColor:
                      statusNotice.tone === "success"
                        ? palette.successSoft
                        : palette.dangerSoft,
                    borderColor:
                      statusNotice.tone === "success" ? palette.success : palette.danger,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.noticeText,
                    {
                      color:
                        statusNotice.tone === "success" ? palette.success : palette.danger,
                    },
                  ]}
                >
                  {statusNotice.text}
                </Text>
              </View>
            ) : null}

            <Text style={[styles.sectionTitle, { color: palette.muted }]}>
              {t("settings_board_section")}
            </Text>
            <View
              style={[
                styles.group,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={[styles.toggleRow, { borderBottomColor: palette.border }]}>
                <View style={styles.toggleTextCol}>
                  <Text style={[styles.rowLabel, { color: palette.ink }]}>
                    {t("setting_auto_cross")}
                  </Text>
                  <Text style={[styles.rowDesc, { color: palette.muted }]}>
                    {t("setting_auto_cross_desc")}
                  </Text>
                </View>
                <EditorialToggle
                  testID="toggle-auto-cross"
                  label={t("setting_auto_cross")}
                  value={settings.autoCross}
                  palette={palette}
                  onToggle={(v) => onUpdateSettings({ autoCross: v })}
                />
              </View>

              <View style={[styles.toggleRow, { borderBottomColor: palette.border }]}>
                <View style={styles.toggleTextCol}>
                  <Text style={[styles.rowLabel, { color: palette.ink }]}>
                    {t("setting_conflicts")}
                  </Text>
                  <Text style={[styles.rowDesc, { color: palette.muted }]}>
                    {t("setting_conflicts_desc")}
                  </Text>
                </View>
                <EditorialToggle
                  testID="toggle-conflicts"
                  label={t("setting_conflicts")}
                  value={settings.highlightConflicts}
                  palette={palette}
                  onToggle={(v) => onUpdateSettings({ highlightConflicts: v })}
                />
              </View>

              <View style={[styles.toggleRow, { borderBottomColor: palette.border }]}>
                <View style={styles.toggleTextCol}>
                  <Text style={[styles.rowLabel, { color: palette.ink }]}>
                    {t("setting_timer")}
                  </Text>
                </View>
                <EditorialToggle
                  testID="toggle-timer"
                  label={t("setting_timer")}
                  value={settings.showTimer}
                  palette={palette}
                  onToggle={(v) => onUpdateSettings({ showTimer: v })}
                />
              </View>

              <View style={[styles.toggleRow, { borderBottomWidth: 0 }]}>
                <View style={styles.toggleTextCol}>
                  <Text style={[styles.rowLabel, { color: palette.ink }]}>
                    {t("setting_haptics")}
                  </Text>
                </View>
                <EditorialToggle
                  testID="toggle-haptics"
                  label={t("setting_haptics")}
                  value={settings.hapticsEnabled}
                  palette={palette}
                  onToggle={(v) => onUpdateSettings({ hapticsEnabled: v })}
                />
              </View>
            </View>

            <Text style={[styles.sectionTitle, { color: palette.muted }]}>
              {t("settings_appearance_section")}
            </Text>
            <View style={styles.chipRow}>
              {themes.map((item) => {
                const active = settings.theme === item.id;
                return (
                  <Pressable
                    key={item.id}
                    testID={`theme-chip-${item.id}`}
                    onPress={() => onUpdateSettings({ theme: item.id })}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? palette.goldActionBg : palette.surface,
                        borderColor: active ? palette.goldActionBg : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? palette.onGold : palette.ink },
                      ]}
                    >
                      {t(item.labelKey)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.langScroller}
              contentContainerStyle={styles.langRow}
            >
              {LANGUAGE_CHOICES.map((lang) => {
                const active = settings.language === lang.code;
                return (
                  <Pressable
                    key={lang.code}
                    testID={`lang-chip-${lang.code}`}
                    onPress={() => onUpdateSettings({ language: lang.code })}
                    style={[
                      styles.langChip,
                      {
                        backgroundColor: active ? palette.ink : palette.surface,
                        borderColor: active ? palette.ink : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.langChipText,
                        { color: active ? palette.bg : palette.ink },
                      ]}
                    >
                      {lang.code === "auto" ? t("lang_auto") : lang.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={[styles.sectionTitle, { color: palette.muted }]}>
              {t("settings_data_section")}
            </Text>
            <View style={styles.dataCol}>
              <Pressable
                testID="btn-export-backup"
                onPress={onExportBackup}
                style={[
                  styles.actionBtn,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.actionBtnText, { color: palette.ink }]}>
                  {t("btn_export_backup")}
                </Text>
              </Pressable>

              <Pressable
                testID="btn-toggle-restore"
                onPress={() => setShowRestoreBox((v) => !v)}
                style={[
                  styles.actionBtn,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.actionBtnText, { color: palette.ink }]}>
                  {t("btn_restore_backup")}
                </Text>
              </Pressable>

              {showRestoreBox ? (
                <View
                  style={[
                    styles.restorePanel,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <TextInput
                    testID="input-restore-json"
                    value={restoreInput}
                    onChangeText={setRestoreInput}
                    placeholder={t("restore_placeholder")}
                    placeholderTextColor={palette.muted}
                    multiline
                    numberOfLines={4}
                    style={[
                      styles.restoreInput,
                      {
                        color: palette.ink,
                        backgroundColor: palette.bg,
                        borderColor: palette.border,
                      },
                    ]}
                  />
                  <Pressable
                    testID="btn-apply-restore"
                    onPress={() => {
                      const ok = onRestoreBackup(restoreInput);
                      if (ok) {
                        setRestoreInput("");
                        setShowRestoreBox(false);
                      }
                    }}
                    style={[
                      styles.restoreSubmit,
                      { backgroundColor: palette.goldActionBg },
                    ]}
                  >
                    <Text style={[styles.restoreSubmitText, { color: palette.onGold }]}>
                      {t("btn_apply_restore")}
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              {isPrivacyOptionsRequired ? (
                <Pressable
                  testID="btn-ad-privacy"
                  onPress={onOpenPrivacy}
                  style={[
                    styles.actionBtn,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <Text style={[styles.actionBtnText, { color: palette.ink }]}>
                    {t("btn_ad_privacy")}
                  </Text>
                </Pressable>
              ) : null}

              {!confirmClear ? (
                <Pressable
                  testID="btn-delete-all-data"
                  onPress={() => setConfirmClear(true)}
                  style={[
                    styles.actionBtn,
                    { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
                  ]}
                >
                  <Text style={[styles.actionBtnText, { color: palette.danger }]}>
                    {t("btn_clear_all")}
                  </Text>
                </Pressable>
              ) : (
                <View
                  style={[
                    styles.confirmCard,
                    { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
                  ]}
                >
                  <Text style={[styles.confirmPrompt, { color: palette.danger }]}>
                    {t("clear_confirm_prompt")}
                  </Text>
                  <View style={styles.confirmRow}>
                    <Pressable
                      testID="btn-cancel-delete-all"
                      onPress={() => setConfirmClear(false)}
                      style={[
                        styles.confirmCancelBtn,
                        { backgroundColor: palette.surface, borderColor: palette.border },
                      ]}
                    >
                      <Text style={[styles.confirmCancelText, { color: palette.ink }]}>
                        {t("btn_cancel")}
                      </Text>
                    </Pressable>
                    <Pressable
                      testID="btn-confirm-delete-all"
                      onPress={() => {
                        setConfirmClear(false);
                        onClearAllData();
                      }}
                      style={[
                        styles.confirmDeleteBtn,
                        { backgroundColor: palette.dangerActionBg },
                      ]}
                    >
                      <Text
                        style={[styles.confirmDeleteText, { color: palette.onDanger }]}
                      >
                        {t("btn_confirm_delete")}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )}
            </View>

            <Text style={[styles.footer, { color: palette.muted }]}>
              {t("settings_footer")}
            </Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(14, 21, 38, 0.56)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    maxHeight: "88%",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
  },
  closePill: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  closePillText: {
    fontSize: 15,
    fontWeight: "700",
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 16,
  },
  noticeBox: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  noticeText: {
    fontSize: 13,
    fontWeight: "700",
  },
  sectionTitle: {
    fontSize: 11.5,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.7,
    marginTop: 8,
    marginBottom: 8,
  },
  group: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    marginBottom: 10,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  toggleTextCol: {
    flex: 1,
  },
  rowLabel: {
    fontSize: 14,
    fontWeight: "700",
  },
  rowDesc: {
    fontSize: 11.5,
    marginTop: 2,
    lineHeight: 16,
  },
  toggleTrack: {
    width: 46,
    height: 26,
    borderRadius: 13,
    padding: 3,
    flexDirection: "row",
    alignItems: "center",
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  chipRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
  },
  chipText: {
    fontSize: 13,
    fontWeight: "800",
  },
  langScroller: {
    marginHorizontal: -18,
    marginBottom: 4,
  },
  langRow: {
    gap: 8,
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  langChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  langChipText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  dataCol: {
    gap: 9,
  },
  actionBtn: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 13,
    paddingHorizontal: 14,
    alignItems: "center",
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: "700",
  },
  restorePanel: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  restoreInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    minHeight: 84,
    fontSize: 12,
    textAlignVertical: "top",
    fontFamily: "monospace",
  },
  restoreSubmit: {
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
  },
  restoreSubmitText: {
    fontSize: 13.5,
    fontWeight: "800",
  },
  confirmCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  confirmPrompt: {
    fontSize: 13,
    fontWeight: "700",
  },
  confirmRow: {
    flexDirection: "row",
    gap: 8,
  },
  confirmCancelBtn: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 10,
    alignItems: "center",
  },
  confirmCancelText: {
    fontSize: 13,
    fontWeight: "700",
  },
  confirmDeleteBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  confirmDeleteText: {
    fontSize: 13,
    fontWeight: "800",
  },
  footer: {
    fontSize: 11.5,
    textAlign: "center",
    marginTop: 18,
  },
});
