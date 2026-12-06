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

// The two one-time products, as created in Play Console (Monetize > Products > In-app products), each attached
// in RevenueCat to the entitlement of the same name ("no_ads", "learn"). $1 each.
export const PRODUCTS = {
  no_ads: "no_ads",
  learn: "learn_unlock",
};

// At most one full-screen ad every 5 minutes.
export const AD_GAP_MS = 5 * 60 * 1000;
