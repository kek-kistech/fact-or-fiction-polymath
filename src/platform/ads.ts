import { AdMob, AdmobConsentStatus } from "@capacitor-community/admob";
import { ADS, isNative, platform } from "./config";

let ready = false;
let roundsSinceInterstitial = 0;
let rewardedLoaded = false;

/**
 * Initialise AdMob: Google UMP consent (GDPR/UK/US state laws) first, then
 * Apple's App Tracking Transparency prompt on iOS, then the SDK.
 * Without consent the SDK still serves non-personalised ads.
 */
export async function initAds(): Promise<void> {
  if (!isNative || ready) return;
  try {
    const consent = await AdMob.requestConsentInfo();
    if (consent.isConsentFormAvailable && consent.status === AdmobConsentStatus.REQUIRED) {
      await AdMob.showConsentForm();
    }
    if (platform === "ios") {
      const { status } = await AdMob.trackingAuthorizationStatus();
      if (status === "notDetermined") await AdMob.requestTrackingAuthorization();
    }
    await AdMob.initialize({ initializeForTesting: ADS.testing });
    ready = true;
    void preloadRewarded();
    void preloadInterstitial();
  } catch (e) {
    console.warn("Ads unavailable", e);
  }
}

async function preloadInterstitial() {
  try {
    await AdMob.prepareInterstitial({ adId: ADS.interstitial, isTesting: ADS.testing });
  } catch {
    /* no fill: try again next round */
  }
}

async function preloadRewarded() {
  try {
    await AdMob.prepareRewardVideoAd({ adId: ADS.rewarded, isTesting: ADS.testing });
    rewardedLoaded = true;
  } catch {
    rewardedLoaded = false;
  }
}

/** Called after each finished round. Shows an interstitial every N rounds, never mid-round. */
export async function maybeShowInterstitial(isPro: boolean): Promise<void> {
  if (!ready || isPro) return;
  roundsSinceInterstitial++;
  if (roundsSinceInterstitial < ADS.interstitialEvery) return;
  try {
    await AdMob.showInterstitial();
    roundsSinceInterstitial = 0;
  } catch {
    /* not loaded */
  }
  void preloadInterstitial();
}

export function rewardedAvailable(): boolean {
  return ready && rewardedLoaded;
}

/** Shows a rewarded ad. Resolves true only if the player earned the reward. */
export async function showRewarded(): Promise<boolean> {
  if (!rewardedAvailable()) return false;
  rewardedLoaded = false;
  try {
    const reward = await AdMob.showRewardVideoAd();
    return !!reward;
  } catch {
    return false;
  } finally {
    void preloadRewarded();
  }
}

/** Lets players in regulated regions revisit their ad privacy choices (required by UMP). */
export async function showPrivacyOptions(): Promise<boolean> {
  if (!isNative) return false;
  try {
    await AdMob.showPrivacyOptionsForm();
    return true;
  } catch {
    return false;
  }
}
