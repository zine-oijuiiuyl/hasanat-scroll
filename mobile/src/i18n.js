import { getLocales } from "expo-localization";
import { T, LANGS, NEW_T } from "./web-data";

// "Glass" scroll sound label, added for the native app.
const GLASS = { en: "Glass", ar: "زجاج", fr: "Verre", es: "Cristal", tr: "Cam", ur: "شیشہ", id: "Kaca", bn: "কাচ", ru: "Стекло", de: "Glas" };
// "Continue" on the growth scene.
const CONT = { en: "Continue", ar: "متابعة", fr: "Continuer", es: "Continuar", tr: "Devam", ur: "جاری رکھیں", id: "Lanjut", bn: "চালিয়ে যাও", ru: "Продолжить", de: "Weiter" };
for (const k of Object.keys(GLASS)) if (T[k]) { T[k].ui.sndGlass = GLASS[k]; T[k].ui.cont = CONT[k]; }

// The privacy policy link in the settings (public/privacy.html, served by GitHub Pages).
export const PRIVACY_URL = "https://zine-oijuiiuyl.github.io/hasanat-scroll/privacy.html";
const PRIVACY = { en: "Privacy policy", ar: "سياسة الخصوصية", fr: "Politique de confidentialité", es: "Política de privacidad", tr: "Gizlilik politikası", ur: "رازداری کی پالیسی", id: "Kebijakan privasi", bn: "গোপনীয়তা নীতি", ru: "Политика конфиденциальности", de: "Datenschutzerklärung" };
for (const [l, v] of Object.entries(PRIVACY)) if (T[l]) T[l].ui.privacy = v;

let lang = "en";
export const getLang = () => lang;
export const setLangRaw = l => { if (LANGS[l]) lang = l; };
export const isRTL = () => LANGS[lang].dir === "rtl";

// Falls back to the phone's language, then English.
export const pickLang = () => {
  try {
    const b = (getLocales()[0]?.languageCode || "en").toLowerCase();
    return LANGS[b] ? b : "en";
  } catch (e) {
    return "en";
  }
};

const TR = () => T[lang] || T.en;
const tpl = (s, v) => v ? s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "") : s;
export const t = (k, v) => tpl(T[lang].ui[k] ?? T.en.ui[k] ?? k, v);
export const levelTitle = l => (TR().levels || T.en.levels)[Math.min(l - 1, 10)];
export const stageName = i => (TR().stages || T.en.stages)[i][0];
export const stageLine = i => (TR().stages || T.en.stages)[i][1];
export const levelLine = () => { const L = TR().lines || T.en.lines; return L[Math.random() * L.length | 0]; };
export const badgeText = b => (TR().badges || T.en.badges)[b.i];
// The English meaning lives in LIB; other languages override it by index.
export const meaning = d => (NEW_T[lang] && NEW_T[lang][d.id]) || (TR().dhikr && TR().dhikr[d.i]) || d.en;
export const kindLabel = d => t({ dhikr: "kDhikr", dua: "kDua", quran: "kQuran", salawat: "kSalawat", seerah: d.hadith ? "kHadith" : "kSeerah", hadith: "kHadith", name: "kName" }[d.kind]);
export const sourceText = d => d.srcKey ? t(d.srcKey) + " · " + d.src : (d.src || "");
export const num = n => Number(n).toLocaleString("en-US");
