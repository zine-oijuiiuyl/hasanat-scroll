// A banner ad (monetize.js): shown only in the Android build, until "Remove ads" is bought.
import { useState, useSyncExternalStore } from "react";
import { View } from "react-native";
import { adsModule, shopVersion, showsAds, subscribeShop, unitId } from "./monetize";

export default function AdBanner({ style }) {
  useSyncExternalStore(subscribeShop, shopVersion);
  const [failed, setFailed] = useState(false);
  const Ads = adsModule();
  if (!showsAds() || !Ads || failed) return null;
  const { BannerAd, BannerAdSize } = Ads;
  return (
    <View style={[{ alignItems: "center", minHeight: 50 }, style]} testID="adBanner">
      <BannerAd unitId={unitId("banner")} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} onAdFailedToLoad={() => setFailed(true)} />
    </View>
  );
}
