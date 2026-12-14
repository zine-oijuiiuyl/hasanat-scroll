// The web app stays free and ad-free: no ads, no Premium to buy (monetize.js is the Android version).
export const FREE_LESSONS = 7;
const M = { native: false, sells: false, adsReady: false, owned: { premium: false }, price: "", busy: false };
export const subscribeShop = () => () => {};
export const shopVersion = () => 0;
export const shop = () => M;
export const showsAds = () => false;
export const lessonLocked = () => false;
export const initShop = async () => {};
export const buy = async () => "error";
export const restore = async () => false;
export const unitId = () => "";
export const adsModule = () => null;
export const maybeInterstitial = () => {};
export const hasPrivacyForm = () => false;
export const openPrivacyForm = async () => {};
