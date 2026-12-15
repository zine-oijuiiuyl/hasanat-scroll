// Feeds the iPhone Home Screen and Lock Screen widgets (targets/widget, Zine 2026-12-15).
// The widget can't run JavaScript, so after each change the app writes a small snapshot of what the widget
// shows into the App Group the two share, and asks iOS to redraw the widget. The widget works out the buddy's
// mood, the next prayer and a new day by itself from the times in the snapshot, so it stays right while the
// app is closed.
//
// Only an iOS build has the widget and its native module. In Expo Go, on Android and on the web this does
// nothing (widget.web.js for the web), so the app opens the same as before there.
import { Platform } from "react-native";
import { isRunningInExpoGo } from "expo";
import { G, subscribe, lifeTaps, stageNow, countToday, dayKey, isCalm, MOOD_ICON } from "./game";
import { levelFor, levelProgress, prayerDay, PR_NAMES } from "./web-data";
import { t, getLang, isRTL } from "./i18n";
import { pName } from "./prayer";

export const APP_GROUP = "group.app.hasanatscroll.mobile";
const KEY = "hasanat.widget";

// The widget's own words, beside the app's (level, streak, prayer names, buddy moods). My translations.
const W = {
  en: { today: "Today", next: "Next", meet: "Open the app to meet your buddy", happy: "Let's remember Allah!" },
  ar: { today: "اليوم", next: "التالية", meet: "افتح التطبيق لتتعرّف على رفيقك", happy: "هيا نذكر الله!" },
  fr: { today: "Aujourd'hui", next: "Prochaine", meet: "Ouvre l'appli pour rencontrer ton compagnon", happy: "Faisons le dhikr d'Allah !" },
  es: { today: "Hoy", next: "Próxima", meet: "Abre la app para conocer a tu compañero", happy: "¡Recordemos a Allah!" },
  tr: { today: "Bugün", next: "Sıradaki", meet: "Arkadaşınla tanışmak için uygulamayı aç", happy: "Haydi Allah'ı analım!" },
  ur: { today: "آج", next: "اگلی", meet: "اپنے ساتھی سے ملنے کے لیے ایپ کھولیں", happy: "آئیں اللہ کو یاد کریں!" },
  id: { today: "Hari ini", next: "Berikutnya", meet: "Buka aplikasi untuk bertemu temanmu", happy: "Yuk ingat Allah!" },
  bn: { today: "আজ", next: "পরবর্তী", meet: "তোমার সঙ্গীর সাথে দেখা করতে অ্যাপ খোলো", happy: "চলো আল্লাহকে স্মরণ করি!" },
  ru: { today: "Сегодня", next: "Далее", meet: "Открой приложение, чтобы встретить друга", happy: "Давай поминать Аллаха!" },
  de: { today: "Heute", next: "Nächstes", meet: "Öffne die App, um deinen Begleiter zu treffen", happy: "Lass uns Allahs gedenken!" },
};

let storage = null;
const native = () => {
  if (storage !== null) return storage;
  storage = false;
  if (Platform.OS !== "ios" || isRunningInExpoGo()) return storage;
  try {
    const { ExtensionStorage } = require("@bacons/apple-targets");
    storage = { box: new ExtensionStorage(APP_GROUP), reload: () => ExtensionStorage.reloadWidget() };
  } catch (e) { storage = false; }
  return storage;
};

// Prayer times for today and the next two days, so the widget can always show the next one.
function prayers() {
  const pr = G.life.prayer;
  if (!pr || pr.lat == null) return [];
  const out = [];
  for (let off = 0; off < 3; off++) {
    const day = prayerDay(new Date(Date.now() + off * 864e5), pr);
    if (!day) return [];
    for (const i of [0, 2, 3, 4, 5]) out.push({ n: pName(PR_NAMES[i]), t: day[i].getTime() });
  }
  return out;
}

// A streak counts while the last scrolling day is today or yesterday.
function streakNow() {
  const l = G.life;
  if (!l.lastDay || !l.streak) return 0;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return Math.round((today - new Date(l.lastDay)) / 864e5) <= 1 ? l.streak : 0;
}

export function snapshot() {
  const l = G.life, p = lifeTaps(), lang = W[getLang()] ? getLang() : "en";
  return {
    v: 1,
    mode: isCalm() ? "calm" : l.mode === "learn" ? "learn" : "game",
    gender: l.gender || "",
    stage: stageNow(),
    level: levelFor(p),
    levelP: Math.max(0, Math.min(1, levelProgress(p))),
    today: countToday(),
    day: dayKey(),
    streak: streakNow(),
    lastDay: l.lastDay || 0,
    lastSeen: l.lastSeen || Date.now(),
    rtl: isRTL(),
    prayers: prayers(),
    s: {
      ...W[lang],
      lv: t("lv", { n: "{n}" }),
      streak: t("streak"),
      miss: `${t("moodMissT")} ${MOOD_ICON.miss}`,
      sad: `${t("moodSadT")} ${MOOD_ICON.sad}`,
      upset: `${t("moodUpsetT")} ${MOOD_ICON.upset}`,
    },
  };
}

let last = "", timer = 0;
function push() {
  const n = native();
  if (!n || !G.loaded) return;
  try {
    const json = JSON.stringify(snapshot());
    if (json === last) return;
    last = json;
    n.box.set(KEY, json);
    n.reload();
  } catch (e) { /* the widget is a bonus; it must never break the app */ }
}

// Called once at start-up: keeps the widget up to date, at most every few seconds while scrolling
// (iOS limits how often a widget redraws anyway), and right away when the app goes to the background.
export function startWidgetSync() {
  if (!native()) return { flush: () => {}, stop: () => {} };
  const un = subscribe(() => { clearTimeout(timer); timer = setTimeout(push, 3000); });
  push();
  return { flush: () => { clearTimeout(timer); push(); }, stop: () => { clearTimeout(timer); un(); } };
}
