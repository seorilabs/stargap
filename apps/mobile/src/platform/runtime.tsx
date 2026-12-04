import React from "react";
import { Share } from "react-native";
import * as Haptics from "expo-haptics";
import {
  AnchoredBanner,
  useAppBootstrap,
  type AppBootstrapController,
  type AppBootstrapOptions,
  type PlatformAdUnitIdOverrides,
} from "@seorilabs/app-mobile-kit";
import type { KeyValueStoragePort } from "@seorilabs/product-core";

// Read EXPO_PUBLIC_ADMOB_* directly inside app source (never node_modules)
// so Expo/Metro statically inlines production AdMob unit IDs in release builds.
const APP_ADMOB_UNIT_IDS: PlatformAdUnitIdOverrides = {
  android: {
    banner: process.env.EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID,
    interstitial: process.env.EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID,
    rewarded: process.env.EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID,
    appOpen: process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_OPEN_ID,
  },
  ios: {
    banner: process.env.EXPO_PUBLIC_ADMOB_IOS_BANNER_ID,
    interstitial: process.env.EXPO_PUBLIC_ADMOB_IOS_INTERSTITIAL_ID,
    rewarded: process.env.EXPO_PUBLIC_ADMOB_IOS_REWARDED_ID,
    appOpen: process.env.EXPO_PUBLIC_ADMOB_IOS_APP_OPEN_ID,
  },
};

export interface PlatformBootstrapController {
  ready: boolean;
  consent: AppBootstrapController["consent"];
  storage: KeyValueStoragePort;
  recordCoreTaskCompleted: (
    placement?: string,
  ) => Promise<{ shown: boolean; rewarded: boolean } | undefined>;
  showRewardedUnlock: (
    placement?: string,
  ) => Promise<{ shown: boolean; rewarded: boolean } | undefined>;
  openPrivacyOptions: () => Promise<AppBootstrapController["consent"]>;
  exportLocalBackup: () => Promise<string>;
  clearAllLocalData: () => Promise<void>;
  suppressNextAppOpen: (durationMs?: number) => void;
}

export function usePlatformBootstrap(options: {
  appSlug: string;
  onHydrate?: (storage: KeyValueStoragePort) => Promise<void>;
}): PlatformBootstrapController {
  const bootstrapOptions: AppBootstrapOptions = {
    appSlug: options.appSlug,
    adUnitIds: APP_ADMOB_UNIT_IDS,
    onHydrate: options.onHydrate,
  };
  return useAppBootstrap(bootstrapOptions);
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
  return (
    <AnchoredBanner
      canRequestAds={canRequestAds}
      adUnitIds={APP_ADMOB_UNIT_IDS}
      backgroundColor={backgroundColor}
      dividerColor={dividerColor}
    />
  );
}

export function triggerHaptic(
  kind: "tap" | "star" | "error" | "success",
  enabled: boolean,
): void {
  if (!enabled) return;
  try {
    if (kind === "tap") {
      void Haptics.selectionAsync();
    } else if (kind === "star") {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else if (kind === "error") {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  } catch {
    // Haptics may be unsupported on some Android hardware
  }
}

export async function shareResultText(
  text: string,
  title: string,
  suppressNextAppOpen?: (durationMs?: number) => void,
): Promise<boolean> {
  suppressNextAppOpen?.(6_000);
  try {
    await Share.share({ message: text, title });
    return true;
  } finally {
    suppressNextAppOpen?.(5_000);
  }
}
