// The accounts behind the ads and the purchases (src/monetize.js). Fill these in before the Google Play release.
//
// AdMob (admob.google.com): the ad unit ids, "ca-app-pub-XXXXXXXX/YYYYYYYY". While empty, Google's TEST ads show
// (they earn nothing, but show where the real ones will be). The AdMob APP id goes in app.json
// (plugin "react-native-google-mobile-ads", androidAppId); it is Google's sample app id until then.
export const ADMOB = {
  banner: "",
  interstitial: "",
};

// RevenueCat (app.revenuecat.com): the project's public Google Play key, "goog_...". While empty nothing is sold
// and the whole Learn path stays open. It is a public key, made to sit in the app.
export const REVENUECAT_KEY = "";

// Premium: ONE one-time product, $1.99, created in Play Console (Monetize > Products > In-app products) with this
// id, and attached in RevenueCat to the entitlement below. It removes the ads and unlocks every Learn lesson.
export const PRODUCT = "premium";
export const ENTITLEMENT = "premium";

// At most one full-screen ad every 5 minutes.
export const AD_GAP_MS = 5 * 60 * 1000;
