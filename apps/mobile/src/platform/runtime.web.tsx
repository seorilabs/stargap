import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  AdFrequencyGuard,
  createInitialAdFrequencyState,
  type KeyValueStoragePort,
} from "@seorilabs/product-core";
import type { PlatformBootstrapController } from "./runtime";

function createWebStorage(namespace: string): KeyValueStoragePort {
  const prefix = `${namespace}:`;
  return {
    async getString(key: string): Promise<string | null> {
      try {
        return typeof window !== "undefined" ? window.localStorage.getItem(prefix + key) : null;
      } catch {
        return null;
      }
    },
    async setString(key: string, value: string): Promise<void> {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(prefix + key, value);
      }
    },
    async deleteKey(key: string): Promise<void> {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(prefix + key);
      }
    },
    async clearAll(): Promise<void> {
      if (typeof window === "undefined") return;
      const toRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(prefix)) toRemove.push(k);
      }
      toRemove.forEach((k) => window.localStorage.removeItem(k));
    },
  };
}

export function usePlatformBootstrap(options: {
  appSlug: string;
  onHydrate?: (storage: KeyValueStoragePort) => Promise<void>;
}): PlatformBootstrapController {
  const storage = useMemo(() => createWebStorage(options.appSlug), [options.appSlug]);
  const [ready, setReady] = useState(false);
  const guardRef = useRef(new AdFrequencyGuard(createInitialAdFrequencyState(Date.now())));
  const hydratedRef = useRef(false);

  const consent = useMemo(
    () => ({
      canRequestAds: true,
      isPrivacyOptionsRequired: true,
    }),
    [],
  );

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    void (async () => {
      if (options.onHydrate) {
        await options.onHydrate(storage);
      }
      setReady(true);
    })();
  }, [options.onHydrate, storage]);

  const recordCoreTaskCompleted = useCallback(async () => {
    guardRef.current.recordCoreAction();
    const res = guardRef.current.canShowInterstitial(Date.now(), true);
    if (res.shown) {
      guardRef.current.recordInterstitialShown(Date.now());
      return { shown: true, rewarded: false };
    }
    return { shown: false, rewarded: false };
  }, []);

  const showRewardedUnlock = useCallback(async () => {
    guardRef.current.recordRewardedCompleted(Date.now());
    return { shown: true, rewarded: true };
  }, []);

  const openPrivacyOptions = useCallback(async () => consent, [consent]);

  const exportLocalBackup = useCallback(async () => {
    const raw = (await storage.getString("stargap_state_v1")) ?? "{}";
    if (typeof document !== "undefined" && typeof URL !== "undefined") {
      try {
        const blob = new Blob([raw], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "stargap-backup.json";
        a.click();
        URL.revokeObjectURL(url);
      } catch {
        // Fallback in headless contexts
      }
    }
    return raw;
  }, [storage]);

  const clearAllLocalData = useCallback(async () => {
    await storage.clearAll();
  }, [storage]);

  const suppressNextAppOpen = useCallback(() => {
    // No-op on web preview
  }, []);

  return {
    ready,
    consent,
    storage,
    recordCoreTaskCompleted,
    showRewardedUnlock,
    openPrivacyOptions,
    exportLocalBackup,
    clearAllLocalData,
    suppressNextAppOpen,
  };
}

export function PlatformBannerSlot({
  canRequestAds,
  backgroundColor,
  dividerColor,
}: {
  canRequestAds: boolean;
  backgroundColor: string;
  dividerColor: string;
}) {
  if (!canRequestAds) return null;
  return (
    <View
      testID="ad-banner-slot"
      style={[
        styles.bannerWrap,
        { backgroundColor, borderTopColor: dividerColor },
      ]}
    >
      <Text style={styles.bannerLabel}>Anchored Adaptive Banner · Test Slot</Text>
    </View>
  );
}

export function triggerHaptic(
  _kind: "tap" | "star" | "error" | "success",
  _enabled: boolean,
): void {
  // No-op on web
}

export async function shareResultText(
  text: string,
  _title: string,
  _suppressNextAppOpen?: (durationMs?: number) => void,
): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return true;
    }
  }
  return true;
}

const styles = StyleSheet.create({
  bannerWrap: {
    height: 54,
    borderTopWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  bannerLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#6B7280",
    letterSpacing: 0.4,
  },
});
