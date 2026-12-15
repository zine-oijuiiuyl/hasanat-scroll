// iPhone Home Screen and Lock Screen widgets with the buddy (Zine, 2026-12-15). Built into the iOS app by
// @bacons/apple-targets at prebuild time. They need a real iOS build (EAS); Expo Go can't show widgets.
// The app writes its state into the shared App Group (src/widget.js) and the widget reads it (Buddy.swift).
/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = config => ({
  type: "widget",
  name: "HasanatWidget",
  displayName: "Hasanat Scroll",
  bundleIdentifier: ".widget",
  deploymentTarget: "17.0",
  colors: {
    $widgetBackground: "#061a18",
    $accent: "#f5b83d",
  },
  entitlements: {
    "com.apple.security.application-groups": config.ios.entitlements["com.apple.security.application-groups"],
  },
});
