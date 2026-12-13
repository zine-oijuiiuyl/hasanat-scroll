import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { G, changed, save } from "./game";
import { t, getLang, isRTL, PRIVACY_URL } from "./i18n";
import { T } from "./web-data";
import { Btn, s as u } from "./ui";
import { C, F } from "./theme";

// Terms of use, agreed once on first launch (Zine, 2026-12-13). The full text is public/terms.html, served
// next to the privacy policy. Raise TERMS_VERSION when the terms change in a way people must agree to again.
export const TERMS_URL = "https://zine-oijuiiuyl.github.io/hasanat-scroll/terms.html";
export const TERMS_VERSION = 1;

// [title, intro, 5 points, read terms, agree line, agree button]
const TX = {
  en: ["Terms of use", "Before you start, please read and accept these terms.",
    ["This app is for remembering Allah and learning. It does not give fatwas: for religious rulings, ask a qualified scholar.",
     "We work hard to keep the Arabic texts and translations correct, but mistakes can happen. If you find one, please tell us.",
     "Your progress is saved only on your phone. Deleting the app or resetting it erases it.",
     "The app may show ads. Purchases are made through Google Play and follow Google Play's terms and refund rules.",
     "You must be 13 or older to use the app."],
    "Read the full terms", "By tapping \"I agree\" you accept the Terms of use and the Privacy policy.", "I agree"],
  ar: ["شروط الاستخدام", "قبل أن تبدأ، يُرجى قراءة هذه الشروط والموافقة عليها.",
    ["هذا التطبيق لذكر الله والتعلّم، ولا يقدّم فتاوى. للأحكام الشرعية اسأل عالمًا مؤهلًا.",
     "نحرص على صحة النصوص العربية والترجمات، لكن قد يقع خطأ. إن وجدت خطأً فأخبرنا من فضلك.",
     "يُحفظ تقدّمك على هاتفك فقط. حذف التطبيق أو إعادة ضبطه يمحوه.",
     "قد يعرض التطبيق إعلانات. تتم المشتريات عبر Google Play وتخضع لشروطه وقواعد الاسترداد فيه.",
     "يجب أن يكون عمرك 13 عامًا أو أكثر لاستخدام التطبيق."],
    "اقرأ الشروط كاملة", "بالضغط على «أوافق» فإنك تقبل شروط الاستخدام وسياسة الخصوصية.", "أوافق"],
  fr: ["Conditions d'utilisation", "Avant de commencer, lis et accepte ces conditions.",
    ["Cette appli sert à se souvenir d'Allah et à apprendre. Elle ne donne pas de fatwas : pour les avis religieux, demande à un savant qualifié.",
     "Nous faisons tout pour que les textes arabes et les traductions soient justes, mais des erreurs sont possibles. Si tu en trouves une, dis-le-nous.",
     "Ta progression est enregistrée uniquement sur ton téléphone. Supprimer ou réinitialiser l'appli l'efface.",
     "L'appli peut afficher des publicités. Les achats passent par Google Play et suivent ses conditions et ses règles de remboursement.",
     "Tu dois avoir 13 ans ou plus pour utiliser l'appli."],
    "Lire les conditions complètes", "En touchant « J'accepte », tu acceptes les Conditions d'utilisation et la Politique de confidentialité.", "J'accepte"],
  es: ["Términos de uso", "Antes de empezar, lee y acepta estos términos.",
    ["Esta app es para recordar a Allah y aprender. No da fatwas: para dictámenes religiosos, consulta a un sabio cualificado.",
     "Cuidamos que los textos árabes y las traducciones sean correctos, pero puede haber errores. Si encuentras uno, avísanos.",
     "Tu progreso se guarda solo en tu teléfono. Borrar o reiniciar la app lo elimina.",
     "La app puede mostrar anuncios. Las compras se hacen con Google Play y siguen sus términos y reglas de reembolso.",
     "Debes tener 13 años o más para usar la app."],
    "Leer los términos completos", "Al tocar «Acepto» aceptas los Términos de uso y la Política de privacidad.", "Acepto"],
  tr: ["Kullanım koşulları", "Başlamadan önce lütfen bu koşulları oku ve kabul et.",
    ["Bu uygulama Allah'ı anmak ve öğrenmek içindir. Fetva vermez: dini hükümler için yetkin bir âlime danış.",
     "Arapça metinlerin ve çevirilerin doğru olması için çok çalışıyoruz ama hata olabilir. Bulursan lütfen bize bildir.",
     "İlerlemen yalnızca telefonunda saklanır. Uygulamayı silmek ya da sıfırlamak onu siler.",
     "Uygulama reklam gösterebilir. Satın almalar Google Play üzerinden yapılır ve onun koşullarına ve iade kurallarına tabidir.",
     "Uygulamayı kullanmak için 13 yaşında veya daha büyük olmalısın."],
    "Koşulların tamamını oku", "\"Kabul ediyorum\"a dokunarak Kullanım koşullarını ve Gizlilik politikasını kabul edersin.", "Kabul ediyorum"],
  ur: ["استعمال کی شرائط", "شروع کرنے سے پہلے براہ کرم یہ شرائط پڑھیں اور قبول کریں۔",
    ["یہ ایپ اللہ کے ذکر اور سیکھنے کے لیے ہے۔ یہ فتویٰ نہیں دیتی: دینی احکام کے لیے کسی مستند عالم سے پوچھیں۔",
     "ہم عربی متن اور ترجموں کو درست رکھنے کی پوری کوشش کرتے ہیں، لیکن غلطی ہو سکتی ہے۔ اگر کوئی غلطی ملے تو ہمیں بتائیں۔",
     "آپ کی پیش رفت صرف آپ کے فون پر محفوظ ہوتی ہے۔ ایپ حذف یا ری سیٹ کرنے سے یہ مٹ جاتی ہے۔",
     "ایپ اشتہارات دکھا سکتی ہے۔ خریداری Google Play کے ذریعے ہوتی ہے اور اس کی شرائط اور رقم واپسی کے اصولوں کے تحت ہے۔",
     "ایپ استعمال کرنے کے لیے آپ کی عمر 13 سال یا اس سے زیادہ ہونی چاہیے۔"],
    "مکمل شرائط پڑھیں", "«میں متفق ہوں» دبا کر آپ استعمال کی شرائط اور رازداری کی پالیسی قبول کرتے ہیں۔", "میں متفق ہوں"],
  id: ["Ketentuan penggunaan", "Sebelum mulai, baca dan setujui ketentuan ini.",
    ["Aplikasi ini untuk mengingat Allah dan belajar. Aplikasi ini tidak memberi fatwa: untuk hukum agama, tanyakan kepada ulama yang berkompeten.",
     "Kami berusaha agar teks Arab dan terjemahan benar, tetapi kesalahan bisa terjadi. Jika menemukannya, beri tahu kami.",
     "Kemajuanmu hanya disimpan di ponselmu. Menghapus atau mereset aplikasi akan menghapusnya.",
     "Aplikasi dapat menampilkan iklan. Pembelian dilakukan lewat Google Play dan mengikuti ketentuan serta aturan pengembalian dananya.",
     "Kamu harus berusia 13 tahun atau lebih untuk memakai aplikasi ini."],
    "Baca ketentuan lengkap", "Dengan mengetuk \"Saya setuju\" kamu menerima Ketentuan penggunaan dan Kebijakan privasi.", "Saya setuju"],
  bn: ["ব্যবহারের শর্তাবলি", "শুরু করার আগে এই শর্তগুলো পড়ে সম্মতি দাও।",
    ["এই অ্যাপ আল্লাহর জিকির ও শেখার জন্য। এটি ফতোয়া দেয় না: ধর্মীয় বিধানের জন্য যোগ্য আলেমকে জিজ্ঞেস করো।",
     "আরবি পাঠ ও অনুবাদ সঠিক রাখতে আমরা যথাসাধ্য চেষ্টা করি, তবু ভুল হতে পারে। ভুল পেলে আমাদের জানাও।",
     "তোমার অগ্রগতি শুধু তোমার ফোনে সংরক্ষিত থাকে। অ্যাপ মুছে ফেললে বা রিসেট করলে তা মুছে যায়।",
     "অ্যাপে বিজ্ঞাপন দেখানো হতে পারে। কেনাকাটা Google Play-এর মাধ্যমে হয় এবং তার শর্ত ও ফেরতের নিয়ম মেনে চলে।",
     "অ্যাপ ব্যবহার করতে তোমার বয়স ১৩ বছর বা তার বেশি হতে হবে।"],
    "সম্পূর্ণ শর্তাবলি পড়ো", "«আমি সম্মত» চাপলে তুমি ব্যবহারের শর্তাবলি ও গোপনীয়তা নীতি মেনে নিচ্ছ।", "আমি সম্মত"],
  ru: ["Условия использования", "Прежде чем начать, прочитай и прими эти условия.",
    ["Это приложение для поминания Аллаха и учёбы. Оно не даёт фетв: за религиозными решениями обращайся к знающему учёному.",
     "Мы стараемся, чтобы арабские тексты и переводы были верными, но ошибки возможны. Если найдёшь ошибку, сообщи нам.",
     "Твой прогресс хранится только на телефоне. Удаление или сброс приложения стирает его.",
     "В приложении может быть реклама. Покупки проходят через Google Play и подчиняются его условиям и правилам возврата.",
     "Пользоваться приложением можно с 13 лет."],
    "Прочитать условия полностью", "Нажимая «Принимаю», ты принимаешь Условия использования и Политику конфиденциальности.", "Принимаю"],
  de: ["Nutzungsbedingungen", "Bevor du anfängst, lies bitte diese Bedingungen und stimme ihnen zu.",
    ["Diese App dient dem Gedenken an Allah und dem Lernen. Sie erteilt keine Fatwas: Für religiöse Urteile frag einen qualifizierten Gelehrten.",
     "Wir achten sehr darauf, dass die arabischen Texte und Übersetzungen stimmen, aber Fehler sind möglich. Wenn du einen findest, sag uns Bescheid.",
     "Dein Fortschritt wird nur auf deinem Handy gespeichert. Löschen oder Zurücksetzen der App entfernt ihn.",
     "Die App kann Werbung zeigen. Käufe laufen über Google Play und unterliegen dessen Bedingungen und Erstattungsregeln.",
     "Du musst mindestens 13 Jahre alt sein, um die App zu nutzen."],
    "Vollständige Bedingungen lesen", "Mit „Ich stimme zu“ akzeptierst du die Nutzungsbedingungen und die Datenschutzerklärung.", "Ich stimme zu"],
};
for (const [l, v] of Object.entries(TX)) if (T[l]) T[l].ui.terms = v[0];
const tx = () => TX[getLang()] || TX.en;

// Shown after the language is picked on a first launch, and once to people who used the app before the terms existed.
export const needTerms = () => G.loaded && (G.life.terms || 0) < TERMS_VERSION && !!(G.life.mode || G.langChosen);

export function acceptTerms() { G.life.terms = TERMS_VERSION; save(); changed(); }

export function Terms() {
  const insets = useSafeAreaInsets();
  const [title, intro, points, read, line, agree] = tx();
  const al = { textAlign: isRTL() ? "right" : "left", writingDirection: isRTL() ? "rtl" : "ltr" };
  return (
    <View style={StyleSheet.absoluteFill} testID="terms">
      <LinearGradient colors={["#0b2b26", "#163832", "#051f20"]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", alignItems: "center", gap: 14, padding: 20, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }}>
        <Text style={u.arh}>بِسْمِ ٱللَّٰهِ</Text>
        <Text style={s.h1}>{title}</Text>
        <Text style={s.p}>{intro}</Text>
        <View style={s.box}>
          {points.map((p, i) => (
            <View key={i} style={[s.row, isRTL() && { flexDirection: "row-reverse" }]}>
              <Text style={s.dot}>•</Text>
              <Text style={[s.pt, al]}>{p}</Text>
            </View>
          ))}
        </View>
        <View style={s.links}>
          <Pressable onPress={() => Linking.openURL(TERMS_URL).catch(() => {})} hitSlop={8} testID="terms-read"><Text style={s.link}>{read}</Text></Pressable>
          <Pressable onPress={() => Linking.openURL(PRIVACY_URL).catch(() => {})} hitSlop={8}><Text style={s.link}>{t("privacy")}</Text></Pressable>
        </View>
        <Text style={s.small}>{line}</Text>
        <View style={{ width: "100%", maxWidth: 420 }}><Btn primary title={agree} onPress={acceptTerms} testID="terms-agree" /></View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  h1: { fontSize: 28, fontFamily: F.heavy, color: C.ink, textAlign: "center" },
  p: { maxWidth: 400, fontSize: 15, lineHeight: 22, fontFamily: F.ui, color: C.inkSoft, textAlign: "center" },
  box: { width: "100%", maxWidth: 420, gap: 10, padding: 16, borderRadius: 22, backgroundColor: "rgba(244,239,226,0.08)", borderWidth: 1.5, borderColor: C.line },
  row: { flexDirection: "row", gap: 8 },
  dot: { fontSize: 15, lineHeight: 21, color: C.gold2, fontFamily: F.heavy },
  pt: { flex: 1, fontSize: 14, lineHeight: 21, fontFamily: F.ui, color: C.ink },
  links: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 18 },
  link: { fontSize: 14, fontFamily: F.bold, color: C.gold2, textDecorationLine: "underline" },
  small: { maxWidth: 400, fontSize: 12, lineHeight: 17, fontFamily: F.ui, color: C.inkFaint, textAlign: "center" },
});
