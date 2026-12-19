// Feature: phone-voice (V4.0) - Edge on a phone can SPEAK but cannot LISTEN (no SpeechRecognition). Chrome on Android can do both.
// So on a phone without listening: hint the keyboard microphone and offer "Open in Chrome" for full voice ordering. Pure logic.
export const isAndroid = (ua) => /Android/i.test(String(ua || ''));
/** Android intent that opens the same page in the Chrome app (falls back to the Chrome Play Store page when not installed). */
export function chromeIntent(href) {
  const u = String(href || '').replace(/^https?:\/\//i, '');
  const scheme = /^http:/i.test(String(href)) ? 'http' : 'https';
  return 'intent://' + u + '#Intent;scheme=' + scheme + ';package=com.android.chrome;end';
}
const HINT = { en: 'Tap the microphone on your keyboard to speak the dish name, or open this page in Chrome for full voice ordering.',
  kn: 'ಖಾದ್ಯದ ಹೆಸರು ಹೇಳಲು ನಿಮ್ಮ ಕೀಬೋರ್ಡ್‌ನ ಮೈಕ್ ಒತ್ತಿ, ಅಥವಾ ಪೂರ್ಣ ಧ್ವನಿ ಆರ್ಡರ್‌ಗಾಗಿ ಈ ಪುಟವನ್ನು Chrome ನಲ್ಲಿ ತೆರೆಯಿರಿ.' };
export const keyboardMicHint = (lang) => HINT[lang] || HINT.en;
/** Offer the Chrome button only on Android phones that cannot listen. */
export const offerChrome = (ua, canListen) => isAndroid(ua) && !canListen;
