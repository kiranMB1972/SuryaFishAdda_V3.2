// V2.2 words (back-to-top button, mute narration button, international languages drop-down). Kept apart from i18n.js (one feature = its own file); i18n.js merges them in one hook-up line.
// Tulu, Konkani (Kannada) and Sanskrit (Hindi) share a language's words automatically. Wording is a first version: please let a native speaker check it.
export const EXTRA_22 = {
  en: { toTop: "Back to top", mute: "Mute narration", unmute: "Unmute narration", voiceCheck: "Check voices" },
  kn: { toTop: "ಮೇಲಕ್ಕೆ ಹೋಗಿ", mute: "ನಿರೂಪಣೆ ನಿಲ್ಲಿಸಿ", unmute: "ನಿರೂಪಣೆ ಪ್ರಾರಂಭಿಸಿ", voiceCheck: "ಧ್ವನಿ ಪರಿಶೀಲಿಸಿ" },
  ta: { toTop: "மேலே செல்", mute: "குரலை நிறுத்து", unmute: "குரலை தொடங்கு", voiceCheck: "குரல்களைச் சரிபார்" },
  te: { toTop: "పైకి వెళ్ళండి", mute: "వ్యాఖ్యానం ఆపండి", unmute: "వ్యాఖ్యానం ప్రారంభించండి", voiceCheck: "గొంతులను తనిఖీ చేయండి" },
  ml: { toTop: "മുകളിലേക്ക്", mute: "ശബ്ദം നിർത്തുക", unmute: "ശബ്ദം തുടങ്ങുക", voiceCheck: "ശബ്ദങ്ങൾ പരിശോധിക്കുക" },
  hi: { toTop: "ऊपर जाएँ", mute: "आवाज़ बंद करें", unmute: "आवाज़ चालू करें", voiceCheck: "आवाज़ें जाँचें" },
  ur: { toTop: "اوپر جائیں", mute: "آواز بند کریں", unmute: "آواز چالو کریں", voiceCheck: "آوازیں جانچیں" },
  ar: { toTop: "إلى الأعلى", mute: "إيقاف الصوت", unmute: "تشغيل الصوت", voiceCheck: "فحص الأصوات" },
  fa: { toTop: "بازگشت به بالا", mute: "قطع صدا", unmute: "پخش صدا", voiceCheck: "بررسی صداها" },
  es: { toTop: "Ir arriba", mute: "Silenciar narración", unmute: "Activar narración", voiceCheck: "Comprobar voces" },
  fr: { toTop: "Haut de page", mute: "Couper la narration", unmute: "Activer la narration", voiceCheck: "Vérifier les voix" },
};
