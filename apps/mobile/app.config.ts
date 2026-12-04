import type { ExpoConfig } from "expo/config";
import { createSeoriExpoPlugins } from "@seorilabs/expo-release-plugin";

const APP_NAME = process.env.EXPO_PUBLIC_APP_NAME || "Stargap";
const APP_SLUG = process.env.EXPO_PUBLIC_APP_SLUG || "stargap";
const ANDROID_PACKAGE = process.env.EXPO_PUBLIC_ANDROID_PACKAGE || "com.seorilabs.stargap";
const IOS_BUNDLE_ID = process.env.EXPO_PUBLIC_IOS_BUNDLE_ID || "com.seorilabs.stargap";

const config: ExpoConfig = {
  name: APP_NAME,
  slug: APP_SLUG,
  version: "1.0.0",
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  icon: "./assets/icon.png",
  android: {
    package: ANDROID_PACKAGE,
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#0E1526",
    },
    blockedPermissions: [
      "android.permission.RECORD_AUDIO",
      "android.permission.ACCESS_FINE_LOCATION",
      "android.permission.ACCESS_COARSE_LOCATION",
    ],
  },
  ios: {
    bundleIdentifier: IOS_BUNDLE_ID,
    supportsTablet: false,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      NSUserTrackingUsageDescription:
        "This identifier will be used to deliver more relevant ads and keep the app free.",
    },
  },
  web: {
    bundler: "metro",
  },
  plugins: createSeoriExpoPlugins({
    splashBackgroundColor: "#0E1526",
    splashImage: "./assets/splash-icon.png",
    adMobAndroidAppId: process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID,
    adMobIosAppId: process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID,
  }),
  extra: {
    appSlug: APP_SLUG,
    privacyPolicyUrl:
      process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL || "https://www.seorilabs.com/privacy/",
    supportEmail: "cs@seorilabs.com",
  },
};

export default config;
