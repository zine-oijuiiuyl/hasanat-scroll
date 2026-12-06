// Prayer times, worked out on the phone from its location (no server), with local reminders.
// Unlike the web app, the reminders are real phone notifications that ring even when the app is closed.
import { Platform } from "react-native";
import * as Location from "expo-location";
import { addReminder, askNotify, clearReminders, WEB_NOTE } from "./notify";
import { PR_NAMES, prayerDay, guessMethod, T } from "./web-data";
import { G, save, changed, toast } from "./game";
import { t } from "./i18n";
import { roundCoord } from "./safe";
import { VOICES, adhanOn, armAdhan, voiceOf } from "./adhan";

// The permission messages name the iPhone's settings; Android phones get their own (my translations).
const ANDROID_PERM = {
  en: ["Location is blocked. Allow it in Settings → Apps → Hasanat Scroll → Permissions → Location, then try again.", "Notifications are blocked. Allow them in Settings → Apps → Hasanat Scroll → Notifications."],
  ar: ["الموقع محظور. اسمح به من الإعدادات ← التطبيقات ← Hasanat Scroll ← الأذونات ← الموقع، ثم حاول مرة أخرى.", "الإشعارات محظورة. اسمح بها من الإعدادات ← التطبيقات ← Hasanat Scroll ← الإشعارات."],
  fr: ["La localisation est bloquée. Autorise-la dans Paramètres → Applications → Hasanat Scroll → Autorisations → Position, puis réessaie.", "Les notifications sont bloquées. Autorise-les dans Paramètres → Applications → Hasanat Scroll → Notifications."],
  es: ["La ubicación está bloqueada. Permítela en Ajustes → Aplicaciones → Hasanat Scroll → Permisos → Ubicación y vuelve a intentarlo.", "Las notificaciones están bloqueadas. Permítelas en Ajustes → Aplicaciones → Hasanat Scroll → Notificaciones."],
  tr: ["Konum engellendi. Ayarlar → Uygulamalar → Hasanat Scroll → İzinler → Konum'dan izin ver ve tekrar dene.", "Bildirimler engellendi. Ayarlar → Uygulamalar → Hasanat Scroll → Bildirimler'den izin ver."],
  ur: ["مقام بند ہے۔ ترتیبات ← ایپس ← Hasanat Scroll ← اجازتیں ← مقام میں اجازت دیں، پھر دوبارہ کوشش کریں۔", "اطلاعات بند ہیں۔ ترتیبات ← ایپس ← Hasanat Scroll ← اطلاعات میں اجازت دیں۔"],
  id: ["Lokasi diblokir. Izinkan di Setelan → Aplikasi → Hasanat Scroll → Izin → Lokasi, lalu coba lagi.", "Notifikasi diblokir. Izinkan di Setelan → Aplikasi → Hasanat Scroll → Notifikasi."],
  bn: ["লোকেশন বন্ধ আছে। সেটিংস → অ্যাপস → Hasanat Scroll → অনুমতি → লোকেশন থেকে অনুমতি দাও, তারপর আবার চেষ্টা করো।", "নোটিফিকেশন বন্ধ আছে। সেটিংস → অ্যাপস → Hasanat Scroll → নোটিফিকেশন থেকে অনুমতি দাও।"],
  ru: ["Доступ к геолокации запрещён. Разреши его в Настройки → Приложения → Hasanat Scroll → Разрешения → Местоположение и попробуй снова.", "Уведомления отключены. Разреши их в Настройки → Приложения → Hasanat Scroll → Уведомления."],
  de: ["Der Standort ist blockiert. Erlaube ihn unter Einstellungen → Apps → Hasanat Scroll → Berechtigungen → Standort und versuche es erneut.", "Mitteilungen sind blockiert. Erlaube sie unter Einstellungen → Apps → Hasanat Scroll → Benachrichtigungen."],
};
if (Platform.OS === "android") for (const [l, [loc, notif]] of Object.entries(ANDROID_PERM)) if (T[l]) Object.assign(T[l].ui, { prDenied: loc, prNoPerm: notif });

export const pName = k => t("pr_" + k);
export const hhmm = d => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export function nextPrayer(pr) {
  const now = Date.now();
  for (let off = 0; off < 2; off++) {
    const day = prayerDay(new Date(now + off * 864e5), pr);
    if (!day) return null;
    for (const i of [0, 2, 3, 4, 5]) if (day[i].getTime() > now) return { k: PR_NAMES[i], at: day[i], i };
  }
  return null;
}

// iOS keeps at most 64 pending notifications, so this books the next few days and is redone on every open.
// Android has no such limit, so it books two weeks: the adhan keeps ringing even if the app isn't opened for a while.
// On the iPhone (Expo Go) the notification can't ring with the adhan, so it says to tap it (adhan.js).
// With the adhan on, a notification at the prayer time itself rings with the adhan (adhan.js), next to the
// reminder some minutes before when one is set; both stay under that limit (5 days x 5 prayers x 2).
export async function schedulePrayer() {
  armAdhan();
  try {
    await clearReminders("prayer-");
    const pr = G.life.prayer;
    const adhan = adhanOn(pr);
    if (!pr || (!pr.remind && !adhan)) return;
    const voice = voiceOf(pr), now = Date.now();
    for (let off = 0, days = Platform.OS === "android" ? 14 : 5; off < days; off++) {
      const day = prayerDay(new Date(now + off * 864e5), pr);
      if (!day) return;
      for (const i of [0, 2, 3, 4, 5]) {
        const k = PR_NAMES[i], time = day[i].getTime(), before = pr.remind ? pr.before || 0 : 0;
        if (pr.on[k] === false) continue;
        if (pr.remind && before && time - before * 6e4 > now + 5000) await addReminder(`prayer-${k}-${time - before * 6e4}`, time - before * 6e4, t("prNotifT", { p: pName(k) }), t("prNotifSoon", { n: before }));
        if (time < now + 5000) continue;
        if (adhan) await addReminder(`prayer-adhan-${k}-${time}`, time, t("prNotifT", { p: pName(k) }), Platform.OS === "android" ? t("adhanNow", { p: pName(k) }) : t("adhanTap"), { voice, sound: VOICES[voice].sound, k });
        else if (pr.remind && !before) await addReminder(`prayer-${k}-${time}`, time, t("prNotifT", { p: pName(k) }), t("prNotifNow"));
      }
    }
  } catch (e) {}
}

// Returns a message to show, or "" when it worked.
export async function askLocation() {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== "granted") return t("prDenied");
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const old = G.life.prayer || {};
    // Kept to about a kilometre (safe.js): enough for prayer times and the Qibla.
    G.life.prayer = { lat: roundCoord(pos.coords.latitude), lng: roundCoord(pos.coords.longitude), method: old.method || guessMethod(), hanafi: !!old.hanafi, remind: !!old.remind, before: old.before || 0, on: old.on || {}, adhan: old.adhan !== false, adhanVoice: old.adhanVoice || "makkah" };
    // The adhan is on from the start, so it asks for notifications right away (once; later it just checks).
    if (G.life.prayer.adhan) await askNotify().catch(() => {});
    save(); changed(); schedulePrayer();
    return prayerDay(new Date(), G.life.prayer) ? "" : t("prFar");
  } catch (e) {
    return t("prFail");
  }
}

export async function setReminders(onOff) {
  const pr = G.life.prayer;
  if (!pr) return "";
  let msg = "";
  if (onOff) {
    const k = await askNotify().catch(() => "prNoPerm");
    if (k) msg = t(k);
  }
  pr.remind = onOff; save(); changed(); schedulePrayer();
  return msg;
}

export async function setAdhan(onOff) {
  const pr = G.life.prayer;
  if (!pr) return "";
  let msg = "";
  if (onOff) {
    const k = await askNotify().catch(() => "prNoPerm");
    if (k && !WEB_NOTE) msg = t(k);
  }
  pr.adhan = onOff; save(); changed(); schedulePrayer();
  return msg;
}

export function updatePrayer(patch) {
  const pr = G.life.prayer;
  if (!pr) return;
  Object.assign(pr, patch); save(); changed(); schedulePrayer();
}
export function setPrayerOn(k, v) {
  const pr = G.life.prayer;
  if (!pr) return;
  pr.on = { ...pr.on, [k]: v }; save(); changed(); schedulePrayer();
}
export { toast };
export { WEB_NOTE, exactAlarmOk, askExactAlarm } from "./notify";
