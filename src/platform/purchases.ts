import { Purchases, type PurchasesPackage } from "@revenuecat/purchases-capacitor";
import { PRO_ENTITLEMENT, REVENUECAT_KEY, isNative } from "./config";
import { loadJson, saveJson } from "./storage";

/**
 * "Polymath Pro" is a one-time, non-consumable purchase handled through RevenueCat,
 * which wraps Google Play Billing and Apple StoreKit and validates receipts server-side.
 */
let configured = false;
let proPackage: PurchasesPackage | null = null;
const CACHE_KEY = "polymath.pro";

export async function initPurchases(): Promise<boolean> {
  const cached = (await loadJson<boolean>(CACHE_KEY)) ?? false;
  if (!isNative || !REVENUECAT_KEY) return cached;
  try {
    await Purchases.configure({ apiKey: REVENUECAT_KEY });
    configured = true;
    const offerings = await Purchases.getOfferings();
    proPackage = offerings.current?.lifetime ?? offerings.current?.availablePackages[0] ?? null;
    return await refreshPro();
  } catch (e) {
    console.warn("Purchases unavailable", e);
    return cached;
  }
}

async function refreshPro(): Promise<boolean> {
  const { customerInfo } = await Purchases.getCustomerInfo();
  const pro = PRO_ENTITLEMENT in customerInfo.entitlements.active;
  await saveJson(CACHE_KEY, pro);
  return pro;
}

export function proPrice(): string | null {
  return proPackage?.product.priceString ?? null;
}

export function canPurchase(): boolean {
  return configured && !!proPackage;
}

export async function buyPro(): Promise<boolean> {
  if (!configured || !proPackage) return false;
  try {
    const { customerInfo } = await Purchases.purchasePackage({ aPackage: proPackage });
    const pro = PRO_ENTITLEMENT in customerInfo.entitlements.active;
    await saveJson(CACHE_KEY, pro);
    return pro;
  } catch {
    return false; // includes user cancellation
  }
}

export async function restorePro(): Promise<boolean> {
  if (!configured) return false;
  try {
    const { customerInfo } = await Purchases.restorePurchases();
    const pro = PRO_ENTITLEMENT in customerInfo.entitlements.active;
    await saveJson(CACHE_KEY, pro);
    return pro;
  } catch {
    return false;
  }
}
