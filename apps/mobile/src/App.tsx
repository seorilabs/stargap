import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import {
  applyCellTap,
  applyDragCrossStroke,
  applyHintStep,
  computeStreakSummary,
  createInitialStargapState,
  createPuzzleSession,
  findNextHint,
  generatePracticePuzzle,
  getDailyPuzzle,
  isArchiveDateAccessible,
  isFreeHintAvailable,
  markFreeHintUsed,
  parseStargapBackup,
  recomputeAutoCross,
  recordSolvedSession,
  repairYesterdayStreak,
  resetBoardSession,
  serializeStargapBackup,
  toDateKey,
  undoLastMove,
  unlockArchiveDate,
  type DifficultyId,
  type HintStep,
  type InputMode,
  type KeyValueStoragePort,
  type PuzzleSessionState,
  type StargapState,
  type SupportedLocale,
  type UserSettings,
} from "@seorilabs/product-core";
import { RewardedPromptModal } from "./components/RewardedPromptModal";
import { RuleOnboardingModal } from "./components/RuleOnboardingModal";
import { SettingsModal } from "./components/SettingsModal";
import { VictoryModal } from "./components/VictoryModal";
import { createTranslator, detectDeviceLocale } from "./i18n";
import {
  PlatformBannerSlot,
  shareResultText,
  triggerHaptic,
  usePlatformBootstrap,
} from "./platform/runtime";
import { ArchiveScreen } from "./screens/ArchiveScreen";
import { PlayWorkspace } from "./screens/PlayWorkspace";
import { PracticeScreen } from "./screens/PracticeScreen";
import { DARK_PALETTE, LIGHT_PALETTE } from "./theme/tokens";

const STORAGE_KEY = "stargap_state_v1";

type TabId = "today" | "practice" | "archive";
type RewardedIntent =
  | { kind: "hint" }
  | { kind: "archive"; dateKey: string }
  | { kind: "streak" };

function buildSolvedDailySession(
  dateKey: string,
  state: StargapState,
): PuzzleSessionState {
  const puzzle = getDailyPuzzle(dateKey);
  const record = state.dailyRecords[dateKey];
  const base = createPuzzleSession(puzzle);
  if (!record) return base;

  const solvedMarks = [...base.marks];
  for (const idx of puzzle.solution) {
    solvedMarks[idx] = "star";
  }
  return {
    ...base,
    marks: recomputeAutoCross(puzzle, solvedMarks, state.settings.autoCross),
    elapsedSec: record.elapsedSec,
    hintsUsed: record.hintsUsed,
    mistakesMade: record.mistakesMade,
    solved: true,
    solvedAtIso: record.solvedAtIso,
  };
}

function getOrCreateDailySession(
  state: StargapState,
  dateKey: string,
): PuzzleSessionState {
  if (dateKey in state.dailyRecords) {
    return buildSolvedDailySession(dateKey, state);
  }
  const existing = state.dailyInProgress[dateKey];
  if (existing && existing.puzzle.dateKey === dateKey) {
    return existing;
  }
  return createPuzzleSession(getDailyPuzzle(dateKey));
}

function StargapAppShell() {
  const systemScheme = useColorScheme();
  const [todayKey, setTodayKey] = useState<string>(() => toDateKey(new Date()));
  const [state, setState] = useState<StargapState>(() => createInitialStargapState());
  const [activeTab, setActiveTab] = useState<TabId>("today");
  const [selectedDailyKey, setSelectedDailyKey] = useState<string>(todayKey);
  const [practicePlaying, setPracticePlaying] = useState<boolean>(false);

  const [activeHint, setActiveHint] = useState<HintStep | null>(null);
  const [toastNotice, setToastNotice] = useState<string | null>(null);
  const [showRulesModal, setShowRulesModal] = useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [victorySession, setVictorySession] = useState<PuzzleSessionState | null>(null);
  const [sharedNotice, setSharedNotice] = useState<string | null>(null);
  const [rewardedIntent, setRewardedIntent] = useState<RewardedIntent | null>(null);
  const [settingsNotice, setSettingsNotice] = useState<{
    text: string;
    tone: "success" | "error";
  } | null>(null);

  const hydratedRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);
  const todayKeyRef = useRef(todayKey);
  const selectedDailyKeyRef = useRef(selectedDailyKey);
  selectedDailyKeyRef.current = selectedDailyKey;

  const onHydrate = useCallback(async (storage: KeyValueStoragePort) => {
    const raw = await storage.getString(STORAGE_KEY);
    if (raw) {
      const parsed = parseStargapBackup(raw);
      if (parsed.ok) {
        setState(parsed.state);
        if (!parsed.state.onboarded) {
          setShowRulesModal(true);
        }
        hydratedRef.current = true;
        return;
      }
    }
    setShowRulesModal(true);
    hydratedRef.current = true;
  }, []);

  const bootstrap = usePlatformBootstrap({
    appSlug: "stargap",
    onHydrate,
  });

  // Persist every meaningful state change immediately to SQLite / localStorage
  useEffect(() => {
    if (!bootstrap.ready || !hydratedRef.current) return;
    const raw = serializeStargapBackup(state);
    void bootstrap.storage.setString(STORAGE_KEY, raw);
  }, [bootstrap.ready, bootstrap.storage, state]);

  const resolvedLocale: SupportedLocale = useMemo(() => {
    if (state.settings.language && state.settings.language !== "auto") {
      return state.settings.language as SupportedLocale;
    }
    return detectDeviceLocale();
  }, [state.settings.language]);

  const t = useMemo(() => createTranslator(resolvedLocale), [resolvedLocale]);

  const palette = useMemo(() => {
    if (state.settings.theme === "dark") return DARK_PALETTE;
    if (state.settings.theme === "light") return LIGHT_PALETTE;
    return systemScheme === "dark" ? DARK_PALETTE : LIGHT_PALETTE;
  }, [state.settings.theme, systemScheme]);

  const activeDailySession = useMemo(
    () => getOrCreateDailySession(state, selectedDailyKey),
    [selectedDailyKey, state],
  );

  const currentBoardSession: PuzzleSessionState | null = useMemo(() => {
    if (activeTab === "today") return activeDailySession;
    if (activeTab === "practice" && practicePlaying) return state.activePractice;
    return null;
  }, [activeDailySession, activeTab, practicePlaying, state.activePractice]);

  const streakSummary = useMemo(
    () =>
      computeStreakSummary(
        state.dailyRecords,
        todayKey,
        state.repairedStreakDateKey,
      ),
    [state.dailyRecords, state.repairedStreakDateKey, todayKey],
  );

  const freeHintAvailable = useMemo(
    () => isFreeHintAvailable(state, todayKey),
    [state, todayKey],
  );

  // Track AppState so timer pauses in background and todayKey refreshes across midnight
  useEffect(() => {
    const refreshTodayKey = () => {
      const nextKey = toDateKey(new Date());
      const prevKey = todayKeyRef.current;
      if (prevKey === nextKey) return;
      todayKeyRef.current = nextKey;
      setTodayKey(nextKey);
      if (selectedDailyKeyRef.current === prevKey) {
        setSelectedDailyKey(nextKey);
      }
    };
    const sub = AppState.addEventListener("change", (next) => {
      appStateRef.current = next;
      if (next === "active") {
        refreshTodayKey();
      }
    });
    const midnightTimer = setInterval(refreshTodayKey, 60_000);
    return () => {
      sub.remove();
      clearInterval(midnightTimer);
    };
  }, []);

  // 1-second active play timer
  useEffect(() => {
    if (
      !bootstrap.ready ||
      !currentBoardSession ||
      currentBoardSession.solved ||
      showRulesModal ||
      showSettingsModal ||
      victorySession !== null ||
      rewardedIntent !== null
    ) {
      return;
    }
    const timer = setInterval(() => {
      if (appStateRef.current !== "active") return;
      setState((prev) => {
        if (activeTab === "today") {
          if (selectedDailyKey in prev.dailyRecords) return prev;
          const cur = getOrCreateDailySession(prev, selectedDailyKey);
          if (cur.solved) return prev;
          return {
            ...prev,
            dailyInProgress: {
              ...prev.dailyInProgress,
              [selectedDailyKey]: { ...cur, elapsedSec: cur.elapsedSec + 1 },
            },
          };
        }
        if (activeTab === "practice" && practicePlaying && prev.activePractice && !prev.activePractice.solved) {
          return {
            ...prev,
            activePractice: {
              ...prev.activePractice,
              elapsedSec: prev.activePractice.elapsedSec + 1,
            },
          };
        }
        return prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [
    activeTab,
    bootstrap.ready,
    currentBoardSession?.puzzle.id,
    currentBoardSession?.solved,
    practicePlaying,
    rewardedIntent,
    selectedDailyKey,
    showRulesModal,
    showSettingsModal,
    victorySession,
  ]);

  const showTempToast = useCallback((msg: string) => {
    setToastNotice(msg);
  }, []);

  useEffect(() => {
    if (!toastNotice) return;
    const id = setTimeout(() => setToastNotice(null), 3500);
    return () => clearTimeout(id);
  }, [toastNotice]);

  const commitSessionUpdate = useCallback(
    (
      nextSession: PuzzleSessionState,
      justSolved: boolean,
    ) => {
      setActiveHint(null);
      setState((prev) => {
        if (justSolved) {
          return recordSolvedSession(prev, nextSession);
        }
        if (nextSession.puzzle.mode === "daily" && nextSession.puzzle.dateKey) {
          return {
            ...prev,
            dailyInProgress: {
              ...prev.dailyInProgress,
              [nextSession.puzzle.dateKey]: nextSession,
            },
          };
        }
        return {
          ...prev,
          activePractice: nextSession,
        };
      });
      if (justSolved) {
        triggerHaptic("success", state.settings.hapticsEnabled);
        setSharedNotice(null);
        setVictorySession({
          ...nextSession,
          elapsedSec: Math.max(1, nextSession.elapsedSec),
        });
      }
    },
    [state.settings.hapticsEnabled],
  );

  const handleCellTap = useCallback(
    (index: number) => {
      if (!currentBoardSession) return;
      const move = applyCellTap(currentBoardSession, index, state.settings);
      if (!move.changed) return;
      if (move.placedWrongStar && state.settings.highlightConflicts) {
        triggerHaptic("error", state.settings.hapticsEnabled);
      } else if (move.session.marks[index] === "star") {
        triggerHaptic("star", state.settings.hapticsEnabled);
      } else {
        triggerHaptic("tap", state.settings.hapticsEnabled);
      }
      commitSessionUpdate(move.session, move.justSolved);
    },
    [
      commitSessionUpdate,
      currentBoardSession,
      state.settings,
    ],
  );

  const handleDragCross = useCallback(
    (indices: number[], paint: "cross" | "empty") => {
      if (!currentBoardSession) return;
      const move = applyDragCrossStroke(
        currentBoardSession,
        indices,
        paint,
        state.settings.autoCross,
      );
      if (!move.changed) return;
      triggerHaptic("tap", state.settings.hapticsEnabled);
      commitSessionUpdate(move.session, false);
    },
    [commitSessionUpdate, currentBoardSession, state.settings.autoCross, state.settings.hapticsEnabled],
  );

  const handleUndo = useCallback(() => {
    if (!currentBoardSession) return;
    const next = undoLastMove(currentBoardSession, state.settings.autoCross);
    if (next === currentBoardSession) return;
    triggerHaptic("tap", state.settings.hapticsEnabled);
    commitSessionUpdate(next, false);
  }, [commitSessionUpdate, currentBoardSession, state.settings.autoCross, state.settings.hapticsEnabled]);

  const handleReset = useCallback(() => {
    if (!currentBoardSession) return;
    const next = resetBoardSession(currentBoardSession);
    if (next === currentBoardSession) return;
    triggerHaptic("tap", state.settings.hapticsEnabled);
    commitSessionUpdate(next, false);
  }, [commitSessionUpdate, currentBoardSession, state.settings.hapticsEnabled]);

  const handleCycleInputMode = useCallback(() => {
    const order: InputMode[] = ["cycle", "cross", "star"];
    const nextMode =
      order[(order.indexOf(state.settings.inputMode) + 1) % order.length] ?? "cycle";
    triggerHaptic("tap", state.settings.hapticsEnabled);
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, inputMode: nextMode },
    }));
  }, [state.settings.hapticsEnabled, state.settings.inputMode]);

  const revealLogicHint = useCallback(() => {
    if (!currentBoardSession || currentBoardSession.solved) return;
    const step = findNextHint(currentBoardSession.puzzle, currentBoardSession.marks);
    if (step) {
      setToastNotice(null);
      setActiveHint(step);
    }
  }, [currentBoardSession]);

  const handleRequestHint = useCallback(() => {
    if (!currentBoardSession || currentBoardSession.solved) return;
    if (activeHint) return;
    if (freeHintAvailable) {
      setState((prev) => markFreeHintUsed(prev, todayKey));
      revealLogicHint();
      return;
    }
    setRewardedIntent({ kind: "hint" });
  }, [activeHint, currentBoardSession, freeHintAvailable, revealLogicHint, todayKey]);

  const handleApplyHint = useCallback(() => {
    if (!currentBoardSession || !activeHint) return;
    const res = applyHintStep(
      currentBoardSession,
      activeHint,
      state.settings.autoCross,
    );
    triggerHaptic("star", state.settings.hapticsEnabled);
    commitSessionUpdate(res.session, res.justSolved);
  }, [
    activeHint,
    commitSessionUpdate,
    currentBoardSession,
    state.settings.autoCross,
    state.settings.hapticsEnabled,
  ]);

  const handleStartPractice = useCallback(
    (difficulty: DifficultyId) => {
      const idx = state.practiceCounters[difficulty];
      const puzzle = generatePracticePuzzle(difficulty, idx);
      const session = createPuzzleSession(puzzle);
      setActiveHint(null);
      setToastNotice(null);
      setState((prev) => ({
        ...prev,
        activePractice: session,
      }));
      setPracticePlaying(true);
      setActiveTab("practice");
    },
    [state.practiceCounters],
  );

  const handleSelectArchiveDate = useCallback(
    (dateKey: string) => {
      if (isArchiveDateAccessible(state, dateKey, todayKey)) {
        setSelectedDailyKey(dateKey);
        setActiveHint(null);
        setToastNotice(null);
        setActiveTab("today");
      } else {
        setRewardedIntent({ kind: "archive", dateKey });
      }
    },
    [state, todayKey],
  );

  const handleConfirmRewarded = useCallback(async () => {
    const intent = rewardedIntent;
    setRewardedIntent(null);
    if (!intent) return;

    const placement =
      intent.kind === "hint"
        ? "rewarded_logic_hint"
        : intent.kind === "archive"
          ? "rewarded_archive_day"
          : "rewarded_streak_repair";

    const result = await bootstrap.showRewardedUnlock(placement);
    if (!result?.rewarded) {
      showTempToast(t("notice_ad_not_completed"));
      return;
    }

    if (intent.kind === "hint") {
      revealLogicHint();
    } else if (intent.kind === "archive") {
      setState((prev) => unlockArchiveDate(prev, intent.dateKey));
      setSelectedDailyKey(intent.dateKey);
      setActiveHint(null);
      setActiveTab("today");
      showTempToast(t("notice_archive_unlocked", { date: intent.dateKey }));
    } else {
      setState((prev) => repairYesterdayStreak(prev, todayKey));
      showTempToast(t("notice_streak_repaired"));
    }
  }, [bootstrap, revealLogicHint, rewardedIntent, showTempToast, t, todayKey]);

  const handleVictoryNext = useCallback(async () => {
    const solved = victorySession;
    setVictorySession(null);
    // Respectful post-victory interstitial gated by AdFrequencyGuard
    await bootstrap.recordCoreTaskCompleted("interstitial_puzzle_complete");
    if (solved?.puzzle.mode === "practice") {
      handleStartPractice(solved.puzzle.difficulty);
    } else {
      setPracticePlaying(false);
      setActiveTab("practice");
    }
  }, [bootstrap, handleStartPractice, victorySession]);

  const handleUpdateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => {
      const nextSettings = { ...prev.settings, ...patch };
      // Re-apply Auto-X immediately on open boards if autoCross toggled
      const nextDaily = { ...prev.dailyInProgress };
      if (patch.autoCross !== undefined) {
        for (const k of Object.keys(nextDaily)) {
          const sess = nextDaily[k];
          if (sess && !sess.solved) {
            nextDaily[k] = {
              ...sess,
              marks: recomputeAutoCross(sess.puzzle, sess.marks, nextSettings.autoCross),
            };
          }
        }
      }
      const nextPractice =
        prev.activePractice && !prev.activePractice.solved && patch.autoCross !== undefined
          ? {
              ...prev.activePractice,
              marks: recomputeAutoCross(
                prev.activePractice.puzzle,
                prev.activePractice.marks,
                nextSettings.autoCross,
              ),
            }
          : prev.activePractice;

      return {
        ...prev,
        settings: nextSettings,
        dailyInProgress: nextDaily,
        activePractice: nextPractice,
      };
    });
  }, []);

  const handleExportBackup = useCallback(async () => {
    try {
      await bootstrap.exportLocalBackup();
      setSettingsNotice({ text: t("notice_backup_exported"), tone: "success" });
    } catch {
      setSettingsNotice({ text: t("notice_backup_invalid"), tone: "error" });
    }
  }, [bootstrap, t]);

  const handleRestoreBackup = useCallback(
    (rawJson: string): boolean => {
      const parsed = parseStargapBackup(rawJson);
      if (!parsed.ok) {
        setSettingsNotice({ text: t("notice_backup_invalid"), tone: "error" });
        return false;
      }
      setState(parsed.state);
      setActiveHint(null);
      setSettingsNotice({ text: t("notice_backup_restored"), tone: "success" });
      return true;
    },
    [t],
  );

  const handleOpenPrivacy = useCallback(async () => {
    await bootstrap.openPrivacyOptions();
    setSettingsNotice({ text: t("notice_privacy_updated"), tone: "success" });
  }, [bootstrap, t]);

  const handleClearAllData = useCallback(async () => {
    await bootstrap.clearAllLocalData();
    const fresh = createInitialStargapState();
    fresh.onboarded = true;
    setState(fresh);
    setSelectedDailyKey(todayKey);
    setPracticePlaying(false);
    setActiveHint(null);
    setVictorySession(null);
    setSettingsNotice({ text: t("notice_data_cleared"), tone: "success" });
  }, [bootstrap, todayKey, t]);

  if (!bootstrap.ready) {
    return (
      <SafeAreaView style={[styles.loadingWrap, { backgroundColor: palette.bg }]}>
        <ActivityIndicator size="large" color={palette.gold} />
      </SafeAreaView>
    );
  }

  const dailyHeaderTitle =
    selectedDailyKey === todayKey
      ? t("header_daily")
      : t("header_archive_day", { date: selectedDailyKey });

  return (
    <SafeAreaView
      style={[styles.safeRoot, { backgroundColor: palette.bg }]}
      edges={["top", "left", "right", "bottom"]}
    >
      <StatusBar style={palette.mode === "dark" ? "light" : "dark"} />

      <View style={styles.mainArea}>
        {activeTab === "today" ? (
          <PlayWorkspace
            session={activeDailySession}
            headerTitle={dailyHeaderTitle}
            backButtonLabel={
              selectedDailyKey !== todayKey ? t("btn_back_today") : undefined
            }
            onBack={
              selectedDailyKey !== todayKey
                ? () => {
                    setSelectedDailyKey(todayKey);
                    setActiveHint(null);
                    setToastNotice(null);
                  }
                : undefined
            }
            streakDays={streakSummary.currentStreak}
            freeHintAvailable={freeHintAvailable}
            activeHint={activeHint}
            toastNotice={toastNotice}
            settings={state.settings}
            palette={palette}
            t={t}
            onCellTap={handleCellTap}
            onDragCross={handleDragCross}
            onUndo={handleUndo}
            onCycleInputMode={handleCycleInputMode}
            onRequestHint={handleRequestHint}
            onApplyHint={handleApplyHint}
            onDismissHint={() => setActiveHint(null)}
            onReset={handleReset}
            onOpenRules={() => setShowRulesModal(true)}
            onOpenSettings={() => {
              setSettingsNotice(null);
              setShowSettingsModal(true);
            }}
            onOpenVictory={() => {
              setSharedNotice(null);
              setVictorySession(activeDailySession);
            }}
          />
        ) : activeTab === "practice" ? (
          practicePlaying && state.activePractice ? (
            <PlayWorkspace
              session={state.activePractice}
              headerTitle={t("header_practice_mode", {
                difficulty: t(`diff_${state.activePractice.puzzle.difficulty}`),
              })}
              backButtonLabel={t("btn_back_levels")}
              onBack={() => {
                setPracticePlaying(false);
                setActiveHint(null);
                setToastNotice(null);
              }}
              freeHintAvailable={freeHintAvailable}
              activeHint={activeHint}
              toastNotice={toastNotice}
              settings={state.settings}
              palette={palette}
              t={t}
              onCellTap={handleCellTap}
              onDragCross={handleDragCross}
              onUndo={handleUndo}
              onCycleInputMode={handleCycleInputMode}
              onRequestHint={handleRequestHint}
              onApplyHint={handleApplyHint}
              onDismissHint={() => setActiveHint(null)}
              onReset={handleReset}
              onOpenRules={() => setShowRulesModal(true)}
              onOpenSettings={() => {
                setSettingsNotice(null);
                setShowSettingsModal(true);
              }}
              onOpenVictory={() => {
                setSharedNotice(null);
                setVictorySession(state.activePractice);
              }}
            />
          ) : (
            <PracticeScreen
              activePractice={state.activePractice}
              difficultyStats={state.difficultyStats}
              palette={palette}
              t={t}
              onStartDifficulty={handleStartPractice}
              onResumePractice={() => {
                setActiveHint(null);
                setPracticePlaying(true);
              }}
              onOpenSettings={() => {
                setSettingsNotice(null);
                setShowSettingsModal(true);
              }}
            />
          )
        ) : (
          <ArchiveScreen
            state={state}
            todayKey={todayKey}
            locale={resolvedLocale}
            palette={palette}
            t={t}
            onSelectDate={handleSelectArchiveDate}
            onRepairStreak={() => setRewardedIntent({ kind: "streak" })}
            onGoToday={() => {
              setSelectedDailyKey(todayKey);
              setToastNotice(null);
              setActiveTab("today");
            }}
            onOpenSettings={() => {
              setSettingsNotice(null);
              setShowSettingsModal(true);
            }}
          />
        )}
      </View>

      {/* Bottom 3-Tab Navigation Bar (strictly above banner divider) */}
      <View
        testID="bottom-tab-bar"
        style={[
          styles.tabBar,
          { backgroundColor: palette.tabBg, borderTopColor: palette.border },
        ]}
      >
        {(
          [
            { id: "today", icon: "✦", labelKey: "tab_today" },
            { id: "practice", icon: "⊞", labelKey: "tab_practice" },
            { id: "archive", icon: "▦", labelKey: "tab_archive" },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <Pressable
              key={tab.id}
              testID={`tab-${tab.id}`}
              onPress={() => {
                setActiveTab(tab.id);
                setActiveHint(null);
                setToastNotice(null);
              }}
              style={styles.tabItem}
            >
              <Text
                style={[
                  styles.tabIcon,
                  { color: active ? palette.tabActive : palette.tabInactive },
                ]}
              >
                {tab.icon}
              </Text>
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: active ? palette.tabActive : palette.tabInactive,
                    fontWeight: active ? "800" : "600",
                  },
                ]}
              >
                {t(tab.labelKey)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Anchored Adaptive Banner separated from tab bar */}
      <PlatformBannerSlot
        canRequestAds={bootstrap.consent.canRequestAds}
        backgroundColor={palette.bannerBg}
        dividerColor={palette.bannerDivider}
      />

      {/* Modals */}
      <RuleOnboardingModal
        visible={showRulesModal}
        starsPerUnit={currentBoardSession?.puzzle.starsPerUnit ?? 1}
        palette={palette}
        t={t}
        onClose={() => {
          setShowRulesModal(false);
          if (!state.onboarded) {
            setState((prev) => ({ ...prev, onboarded: true }));
          }
        }}
      />

      {victorySession ? (
        <VictoryModal
          visible
          session={victorySession}
          streakDays={streakSummary.currentStreak}
          bestSec={state.difficultyStats[victorySession.puzzle.difficulty].bestSec}
          sharedNotice={sharedNotice}
          palette={palette}
          t={t}
          onShare={(text) => {
            void shareResultText(
              text,
              t("app_name"),
              bootstrap.suppressNextAppOpen,
            ).then(() => {
              setSharedNotice(t("notice_shared"));
            });
          }}
          onNextAction={() => {
            void handleVictoryNext();
          }}
          onClose={() => setVictorySession(null)}
        />
      ) : null}

      <RewardedPromptModal
        visible={rewardedIntent !== null}
        title={
          rewardedIntent?.kind === "archive"
            ? t("rewarded_archive_title")
            : rewardedIntent?.kind === "streak"
              ? t("rewarded_streak_title")
              : t("rewarded_hint_title")
        }
        body={
          rewardedIntent?.kind === "archive"
            ? t("rewarded_archive_body", { date: rewardedIntent.dateKey })
            : rewardedIntent?.kind === "streak"
              ? t("rewarded_streak_body")
              : t("rewarded_hint_body")
        }
        palette={palette}
        t={t}
        onConfirm={() => {
          void handleConfirmRewarded();
        }}
        onCancel={() => setRewardedIntent(null)}
      />

      <SettingsModal
        visible={showSettingsModal}
        settings={state.settings}
        isPrivacyOptionsRequired={bootstrap.consent.isPrivacyOptionsRequired}
        statusNotice={settingsNotice}
        palette={palette}
        t={t}
        onUpdateSettings={handleUpdateSettings}
        onExportBackup={() => {
          void handleExportBackup();
        }}
        onRestoreBackup={handleRestoreBackup}
        onOpenPrivacy={() => {
          void handleOpenPrivacy();
        }}
        onClearAllData={() => {
          void handleClearAllData();
        }}
        onClose={() => setShowSettingsModal(false)}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StargapAppShell />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeRoot: {
    flex: 1,
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  mainArea: {
    flex: 1,
  },
  tabBar: {
    flexDirection: "row",
    borderTopWidth: 1,
    paddingTop: 6,
    paddingBottom: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  tabIcon: {
    fontSize: 16,
    fontWeight: "800",
  },
  tabLabel: {
    fontSize: 11,
  },
});
