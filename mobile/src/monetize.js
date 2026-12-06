// Ads and the two one-time $1 purchases (Zine, 2026-12-06):
// - "no_ads": removes the ads for good.
// - "learn": unlocks the Learn path after the first 7 lessons of each track (lessons 1-7 stay free).
// Both are Google Play one-time products, sold through RevenueCat (react-native-purchases).
//
// Only the Android build sells and shows ads. In Expo Go, on the web (monetize.web.js) and on iPhone everything
// stays free and ad-free, so nothing here can break those. The native modules are loaded lazily for that reason.
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { isRunningInExpoGo } from "expo";
import { ADMOB, REVENUECAT_KEY, PRODUCTS, AD_GAP_MS } from "./monetize-config";

const OWNED_KEY = "hasanat.owned";
export const FREE_LESSONS = 7;

// What the person owns, and whether ads and purchases work on this phone.
const M = { native: false, sells: false, adsReady: false, owned: { no_ads: false, learn: false }, prices: {}, busy: false };
const listeners = new Set();
let version = 0;
const emit = () => { version++; listeners.forEach(f => f()); };
export const subscribeShop = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const shopVersion = () => version;

export const shop = () => M;
// Ads show only where they can (Android build), until "no_ads" is bought.
export const showsAds = () => M.adsReady && !M.owned.no_ads;
// A Learn lesson is locked when purchases work here, it is past the free ones and "learn" isn't owned.
export const lessonLocked = g => M.sells && g >= FREE_LESSONS && !M.owned.learn;

let Ads = null, Purchases = null;

async function readOwned() {
  try {
    const raw = await AsyncStorage.getItem(OWNED_KEY);
    const o = raw ? JSON.parse(raw) : null;
    if (o && typeof o === "object") M.owned = { no_ads: o.no_ads === true, learn: o.learn === true };
  } catch (e) {}
}
const saveOwned = () => AsyncStorage.setItem(OWNED_KEY, JSON.stringify(M.owned)).catch(() => {});

function fromCustomer(info) {
  const active = (info && info.entitlements && info.entitlements.active) || {};
  M.owned = { no_ads: !!active.no_ads, learn: !!active.learn };
  saveOwned();
  emit();
}

// Called once at start (App.js).
export async function initShop() {
  if (Platform.OS !== "android" || isRunningInExpoGo()) return;
  M.native = true;
  await readOwned();   // a purchase counts right away, even offline, before the store answers
  emit();
  initPurchases();
  initAds();
}

async function initPurchases() {
  if (!REVENUECAT_KEY) return;   // purchases stay off (and Learn stays open) until the key is set
  try {
    Purchases = require("react-native-purchases").default;
    Purchases.configure({ apiKey: REVENUECAT_KEY });
    Purchases.addCustomerInfoUpdateListener(fromCustomer);
    M.sells = true;
    emit();
    fromCustomer(await Purchases.getCustomerInfo());
    const list = await Purchases.getProducts(Object.values(PRODUCTS), Purchases.PRODUCT_CATEGORY.NON_SUBSCRIPTION);
    for (const [k, id] of Object.entries(PRODUCTS)) {
      const p = list.find(x => x.identifier === id);
      if (p) M.prices[k] = p.priceString;
    }
    emit();
  } catch (e) {
    // The store can't be reached (offline, or not installed from Google Play): what was bought before still counts.
  }
}

// Buys "no_ads" or "learn". Resolves to "ok", "cancel" or "error".
export async function buy(kind) {
  if (!Purchases || M.busy) return "error";
  M.busy = true; emit();
  try {
    const [p] = await Purchases.getProducts([PRODUCTS[kind]], Purchases.PRODUCT_CATEGORY.NON_SUBSCRIPTION);
    if (!p) return "error";
    const r = await Purchases.purchaseStoreProduct(p);
    fromCustomer(r.customerInfo);
    return M.owned[kind] ? "ok" : "error";
  } catch (e) {
    return e && e.userCancelled ? "cancel" : "error";
  } finally { M.busy = false; emit(); }
}

// "Restore purchases": brings back what this Google account bought, on a new phone or after reinstalling.
export async function restore() {
  if (!Purchases) return false;
  try { fromCustomer(await Purchases.restorePurchases()); return M.owned.no_ads || M.owned.learn; } catch (e) { return false; }
}

// ---------- Ads (Google AdMob) ----------
let interstitial = null, interstitialReady = false, lastShown = Date.now();

async function initAds() {
  if (M.owned.no_ads) return;   // never even loaded for people who paid
  try {
    Ads = require("react-native-google-mobile-ads");
    // Asks for consent where the law requires it (EU, UK, Switzerland), before any ad is requested.
    const consent = await Ads.AdsConsent.gatherConsent().catch(() => null);
    if (consent && consent.canRequestAds === false) return;
    const mobileAds = Ads.default;
    // Family-friendly ads only ("G"); unsuitable categories are also blocked in the AdMob console.
    await mobileAds().setRequestConfiguration({ maxAdContentRating: Ads.MaxAdContentRating.G, tagForChildDirectedTreatment: false, tagForUnderAgeOfConsent: false });
    await mobileAds().initialize();
    M.adsReady = true;
    M.privacyForm = !!consent && consent.privacyOptionsRequirementStatus === Ads.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
    emit();
    loadInterstitial();
  } catch (e) {}
}

export const unitId = kind => (Ads ? ADMOB[kind] || (kind === "banner" ? Ads.TestIds.ADAPTIVE_BANNER : Ads.TestIds.INTERSTITIAL) : "");
export const adsModule = () => Ads;

function loadInterstitial() {
  if (!Ads || interstitial) return;
  try {
    interstitial = Ads.InterstitialAd.createForAdRequest(unitId("interstitial"));
    interstitial.addAdEventListener(Ads.AdEventType.LOADED, () => { interstitialReady = true; });
    interstitial.addAdEventListener(Ads.AdEventType.CLOSED, () => { interstitialReady = false; lastShown = Date.now(); interstitial.load(); });
    interstitial.addAdEventListener(Ads.AdEventType.ERROR, () => { interstitialReady = false; setTimeout(() => { try { interstitial.load(); } catch (e) {} }, 60000); });
    interstitial.load();
  } catch (e) { interstitial = null; }
}

// A full-screen ad between sessions (closing the Done screen), at most once every AD_GAP_MS and never in the
// first minutes after opening the app. busy: something that must not be interrupted (the adhan, a recitation).
export function maybeInterstitial(busy) {
  if (!showsAds() || busy || !interstitialReady || Date.now() - lastShown < AD_GAP_MS) return;
  try { interstitial.show(); } catch (e) {}
}

// "Ad privacy choices" in the settings, where the law requires it.
export const hasPrivacyForm = () => !!M.privacyForm && showsAds();
export async function openPrivacyForm() {
  try { await Ads.AdsConsent.showPrivacyOptionsForm(); } catch (e) {}
}
