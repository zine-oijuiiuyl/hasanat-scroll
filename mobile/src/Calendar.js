// The Muslim (Hijri) calendar: today's Hijri date, a month grid with the Gregorian dates under each day,
// and the next important days (Zine, 2026-12-13). Works offline: month lengths come from the Umm al-Qura
// calendar for 1440-1500 AH (2018-2077), made with Node's ICU; outside those years the tabular calendar is used.
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { T } from "./web-data";
import { t, num, getLang } from "./i18n";
import { C, F } from "./theme";
import { hapTick } from "./fx";
import { Panel, Label } from "./ui";

import { dayNum, dateOf, monthStart, monthLen, toHijri, nextMonth } from "./hijri";

// ---------- Words (my translations, like the rest of the app) ----------
const MONTHS_AR = ["مُحَرَّم", "صَفَر", "رَبِيع الأَوَّل", "رَبِيع الآخِر", "جُمَادَى الأُولَى", "جُمَادَى الآخِرَة", "رَجَب", "شَعْبَان", "رَمَضَان", "شَوَّال", "ذُو القَعْدَة", "ذُو الحِجَّة"];
const MONTHS_LAT = ["Muharram", "Safar", "Rabi' al-Awwal", "Rabi' al-Akhir", "Jumada al-Ula", "Jumada al-Akhirah", "Rajab", "Sha'ban", "Ramadan", "Shawwal", "Dhul Qa'dah", "Dhul Hijjah"];
export const monthName = m => (getLang() === "ar" || getLang() === "ur" ? MONTHS_AR[m - 1] : MONTHS_LAT[m - 1]);

const UI = {
  en: ["Muslim calendar", "Coming up", "Today", "in {n} days", "Tomorrow", "Dates follow the Umm al-Qura calendar. Where you live, a month may start a day earlier or later, depending on the moon sighting."],
  ar: ["التقويم الهجري", "المناسبات القادمة", "اليوم", "بعد {n} يوم", "غدًا", "التواريخ حسب تقويم أم القرى، وقد يبدأ الشهر في بلدك قبل يوم أو بعده حسب رؤية الهلال."],
  fr: ["Calendrier musulman", "À venir", "Aujourd'hui", "dans {n} jours", "Demain", "Les dates suivent le calendrier Umm al-Qura. Selon l'observation de la lune, un mois peut commencer un jour plus tôt ou plus tard chez toi."],
  es: ["Calendario musulmán", "Próximamente", "Hoy", "en {n} días", "Mañana", "Las fechas siguen el calendario Umm al-Qura. Según el avistamiento de la luna, un mes puede empezar un día antes o después donde vives."],
  tr: ["Hicri takvim", "Yaklaşanlar", "Bugün", "{n} gün sonra", "Yarın", "Tarihler Ümmü'l-Kurâ takvimine göredir. Hilalin görülmesine bağlı olarak bulunduğun yerde ay bir gün önce ya da sonra başlayabilir."],
  ur: ["اسلامی کیلنڈر", "آنے والے دن", "آج", "{n} دن بعد", "کل", "تاریخیں ام القریٰ کیلنڈر کے مطابق ہیں۔ چاند نظر آنے کے لحاظ سے آپ کے ہاں مہینہ ایک دن پہلے یا بعد شروع ہو سکتا ہے۔"],
  id: ["Kalender Hijriah", "Akan datang", "Hari ini", "{n} hari lagi", "Besok", "Tanggal mengikuti kalender Umm al-Qura. Tergantung rukyat hilal, awal bulan di tempatmu bisa sehari lebih awal atau lebih lambat."],
  bn: ["হিজরি ক্যালেন্ডার", "আসন্ন", "আজ", "{n} দিন পর", "আগামীকাল", "তারিখগুলো উম্মুল কুরা ক্যালেন্ডার অনুযায়ী। চাঁদ দেখার ওপর নির্ভর করে তোমার এলাকায় মাস এক দিন আগে বা পরে শুরু হতে পারে।"],
  ru: ["Мусульманский календарь", "Скоро", "Сегодня", "через {n} дн.", "Завтра", "Даты по календарю Умм аль-Кура. В зависимости от наблюдения луны месяц у тебя может начаться на день раньше или позже."],
  de: ["Islamischer Kalender", "Demnächst", "Heute", "in {n} Tagen", "Morgen", "Die Daten folgen dem Umm-al-Qura-Kalender. Je nach Mondsichtung kann ein Monat bei dir einen Tag früher oder später beginnen."],
};
const KEYS = ["calTitle", "calNext", "calToday", "calIn", "calTomorrow", "calNote"];
for (const [l, v] of Object.entries(UI)) if (T[l]) KEYS.forEach((k, i) => { T[l].ui[k] = v[i]; });

// The important days: [month, day, names in en ar fr es tr ur id bn ru de].
const EVENTS = [
  [1, 1, ["Islamic New Year", "رأس السنة الهجرية", "Nouvel An islamique", "Año Nuevo islámico", "Hicri Yılbaşı", "اسلامی نیا سال", "Tahun Baru Islam", "হিজরি নববর্ষ", "Исламский Новый год", "Islamisches Neujahr"]],
  [1, 10, ["Day of Ashura", "يوم عاشوراء", "Jour de Achoura", "Día de Ashura", "Aşure Günü", "یوم عاشورہ", "Hari Asyura", "আশুরার দিন", "День Ашура", "Aschura-Tag"]],
  [9, 1, ["Ramadan begins", "بداية رمضان", "Début du Ramadan", "Comienza Ramadán", "Ramazan başlıyor", "رمضان کا آغاز", "Awal Ramadan", "রমজান শুরু", "Начало Рамадана", "Ramadan beginnt"]],
  [10, 1, ["Eid al-Fitr", "عيد الفطر", "Aïd al-Fitr", "Eid al-Fitr", "Ramazan Bayramı", "عید الفطر", "Idulfitri", "ঈদুল ফিতর", "Ураза-байрам", "Eid al-Fitr"]],
  [12, 1, ["First 10 days of Dhul Hijjah", "العشر الأوائل من ذي الحجة", "Les 10 premiers jours de Dhul Hijja", "Los 10 primeros días de Dhul Hiyya", "Zilhicce'nin ilk 10 günü", "ذوالحجہ کے پہلے دس دن", "10 hari pertama Dzulhijjah", "জিলহজের প্রথম ১০ দিন", "Первые 10 дней Зуль-хиджи", "Die ersten 10 Tage von Dhul-Hiddscha"]],
  [12, 9, ["Day of Arafah", "يوم عرفة", "Jour de Arafat", "Día de Arafat", "Arefe Günü", "یوم عرفہ", "Hari Arafah", "আরাফার দিন", "День Арафа", "Tag von Arafat"]],
  [12, 10, ["Eid al-Adha", "عيد الأضحى", "Aïd al-Adha", "Eid al-Adha", "Kurban Bayramı", "عید الاضحیٰ", "Iduladha", "ঈদুল আজহা", "Курбан-байрам", "Eid al-Adha"]],
];
const LANG_I = ["en", "ar", "fr", "es", "tr", "ur", "id", "bn", "ru", "de"];
const evName = e => e[2][Math.max(0, LANG_I.indexOf(getLang()))];
const isEvent = (m, d) => EVENTS.some(e => e[0] === m && e[1] === d);

// The next few important days from today, with how far away they are.
export function upcoming(today, count = 5) {
  const h = toHijri(today), out = [];
  for (const y of [h.y, h.y + 1]) for (const e of EVENTS) {
    const n = monthStart(y, e[0]) + e[1] - 1;
    if (n >= today) out.push({ e, n, y });
  }
  return out.sort((a, b) => a.n - b.n).slice(0, count);
}

const fmt = (n, o) => { try { return dateOf(n).toLocaleDateString(getLang(), o); } catch (e) { return dateOf(n).toDateString(); } };
const WEEK_EN = ["S", "M", "T", "W", "T", "F", "S"];
const weekLetters = () => {
  try { return [0, 1, 2, 3, 4, 5, 6].map(i => new Date(2026, 0, 4 + i).toLocaleDateString(getLang(), { weekday: "narrow" })); }
  catch (e) { return WEEK_EN; }
};
export const hijriLine = h => `${num(h.d)} ${monthName(h.m)} ${h.y}`;

// ---------- Screen body (Sheets.js wraps it in a Sheet) ----------
export function CalendarBody() {
  const today = dayNum(new Date()), h = toHijri(today);
  const [ym, setYm] = useState([h.y, h.m]);
  const [y, m] = ym, start = monthStart(y, m), len = monthLen(y, m);
  const lead = dateOf(start).getDay();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: len }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const go = k => { hapTick(); setYm(nextMonth(y, m, k)); };
  const arName = getLang() !== "ar" && getLang() !== "ur";   // the Arabic month name, unless the line above already is
  const gRange = `${fmt(start, { month: "short", year: "numeric" })} – ${fmt(start + len - 1, { month: "short", year: "numeric" })}`;
  return (
    <>
      <View style={{ alignItems: "center", gap: 4 }}>
        <Label>📅 {t("calTitle")}</Label>
        <Text style={st.big} testID="calToday">{hijriLine(h)}</Text>
        {arName ? <Text style={st.ar}>{MONTHS_AR[h.m - 1]}</Text> : null}
        <Text style={st.sub}>{fmt(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</Text>
      </View>
      <Panel>
        <View style={st.head}>
          <Pressable onPress={() => go(-1)} hitSlop={10} style={st.arrow} testID="calPrev"><Text style={st.arrowT}>‹</Text></Pressable>
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={st.month} testID="calMonth">{monthName(m)} {y}</Text>
            <Text style={st.range}>{gRange}</Text>
          </View>
          <Pressable onPress={() => go(1)} hitSlop={10} style={st.arrow} testID="calNextMonth"><Text style={st.arrowT}>›</Text></Pressable>
        </View>
        <View style={st.grid}>
          {weekLetters().map((w, i) => <Text key={"w" + i} style={st.wk}>{w}</Text>)}
          {cells.map((d, i) => {
            if (!d) return <View key={"e" + i} style={st.cell} />;
            const n = start + d - 1, isToday = n === today, ev = isEvent(m, d);
            return (
              <View key={i} style={[st.cell, isToday && st.today]}>
                <Text style={[st.dH, isToday && { color: C.night }]}>{num(d)}</Text>
                <Text style={[st.dG, isToday && { color: C.night }]}>{num(dateOf(n).getDate())}</Text>
                {ev ? <View style={[st.dot, isToday && { backgroundColor: C.night }]} /> : null}
              </View>
            );
          })}
        </View>
        {y !== h.y || m !== h.m ? <Pressable onPress={() => { hapTick(); setYm([h.y, h.m]); }}><Text style={st.back}>{t("calToday")}</Text></Pressable> : null}
      </Panel>
      <Panel>
        <Label>{t("calNext")}</Label>
        {upcoming(today).map(({ e, n, y: ey }) => (
          <View key={ey + "-" + e[0] + "-" + e[1]} style={{ gap: 2 }}>
            <View style={st.row}>
              <View style={st.dot} />
              <Text style={st.evT} numberOfLines={2}>{evName(e)}</Text>
              <Text style={st.evN}>{n === today ? t("calToday") : n === today + 1 ? t("calTomorrow") : t("calIn", { n: num(n - today) })}</Text>
            </View>
            <Text style={st.evD}>{num(e[1])} {monthName(e[0])} {ey} · {fmt(n, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</Text>
          </View>
        ))}
      </Panel>
      <Text style={st.note}>{t("calNote")}</Text>
    </>
  );
}

const st = StyleSheet.create({
  big: { fontFamily: F.heavy, fontSize: 28, color: C.ink, textAlign: "center" },
  ar: { fontFamily: F.ar, fontSize: 24, color: C.gold1, textAlign: "center" },
  sub: { fontFamily: F.ui, fontSize: 14, color: C.inkSoft, textAlign: "center" },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  arrow: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.panel, alignItems: "center", justifyContent: "center" },
  arrowT: { fontFamily: F.heavy, fontSize: 24, color: C.ink, marginTop: -3 },
  month: { fontFamily: F.heavy, fontSize: 18, color: C.ink },
  range: { fontFamily: F.ui, fontSize: 12, color: C.inkFaint },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  wk: { width: `${100 / 7}%`, textAlign: "center", fontFamily: F.bold, fontSize: 12, color: C.inkFaint, paddingVertical: 4 },
  cell: { width: `${100 / 7}%`, height: 50, alignItems: "center", justifyContent: "center", borderRadius: 12 },
  today: { backgroundColor: C.gold1 },
  dH: { fontFamily: F.heavy, fontSize: 16, color: C.ink },
  dG: { fontFamily: F.ui, fontSize: 10, color: C.inkFaint },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.gold2 },
  back: { fontFamily: F.bold, fontSize: 14, color: C.gold1, textAlign: "center", paddingTop: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  evT: { flex: 1, fontFamily: F.bold, fontSize: 15, color: C.ink },
  evN: { fontFamily: F.heavy, fontSize: 13, color: C.gold1 },
  evD: { fontFamily: F.ui, fontSize: 12, color: C.inkFaint, paddingLeft: 16 },
  note: { textAlign: "center", fontSize: 13, fontFamily: F.ui, color: C.inkFaint, lineHeight: 19 },
});
