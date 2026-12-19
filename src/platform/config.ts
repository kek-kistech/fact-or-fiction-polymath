import { Capacitor } from "@capacitor/core";

export const platform = Capacitor.getPlatform() as "ios" | "android" | "web";
export const isNative = Capacitor.isNativePlatform();

const env = import.meta.env;

/** Public URL used in share messages and for the privacy policy. */
export const SITE_URL: string = env.VITE_SITE_URL || "https://kek-kistech.github.io/fact-or-fiction-polymath/";
export const PRIVACY_URL: string = env.VITE_PRIVACY_URL || `${SITE_URL.replace(/\/$/, "")}/privacy.html`;
export const SUPPORT_EMAIL: string = env.VITE_SUPPORT_EMAIL || "kwasi.k.essah@gmail.com";

/**
 * Google's public test ad units. They are used automatically until real unit IDs are
 * provided through .env (see .env.example), so development builds never show live ads.
 */
const TEST_UNITS = {
  android: { interstitial: "ca-app-pub-3940256099942544/1033173712", rewarded: "ca-app-pub-3940256099942544/5224354917" },
  ios: { interstitial: "ca-app-pub-3940256099942544/4411468910", rewarded: "ca-app-pub-3940256099942544/1712485313" },
};

export const ADS = (() => {
  const isIos = platform === "ios";
  const interstitial = (isIos ? env.VITE_ADMOB_IOS_INTERSTITIAL : env.VITE_ADMOB_ANDROID_INTERSTITIAL) || "";
  const rewarded = (isIos ? env.VITE_ADMOB_IOS_REWARDED : env.VITE_ADMOB_ANDROID_REWARDED) || "";
  const test = isIos ? TEST_UNITS.ios : TEST_UNITS.android;
  return {
    testing: !interstitial || !rewarded,
    interstitial: interstitial || test.interstitial,
    rewarded: rewarded || test.rewarded,
    /** Show an interstitial at most once every N finished rounds. */
    interstitialEvery: 3,
  };
})();

export const REVENUECAT_KEY: string =
  (platform === "ios" ? env.VITE_REVENUECAT_IOS_KEY : env.VITE_REVENUECAT_ANDROID_KEY) || "";
export const PRO_ENTITLEMENT = "pro";

/**
 * Optional cloud save (Supabase). Leave both blank to hide sign-up entirely.
 * The anon key is a public client key; row-level security protects each player's row.
 */
export const CLOUD = {
  url: (env.VITE_SUPABASE_URL || "").replace(/\/$/, ""),
  anonKey: env.VITE_SUPABASE_ANON_KEY || "",
};
export const cloudEnabled = Boolean(CLOUD.url && CLOUD.anonKey);
