// Feature: mobile-switch (V4.0) - when the app is opened in MS Edge on a phone, tell the visitor once that the screen switched
// from web mode to the mobile version. Pure logic.
export const KEY = 'fishadda.mobileSwitchShown';
export const isPhoneEdge = (ua) => /Mobile|Android|iPhone|iPod/i.test(String(ua || '')) && /EdgA\/|EdgiOS\/|Edg\//.test(String(ua || ''));
/** Show only for Edge on a phone, and only once per visit. */
export const shouldShow = (ua, alreadyShown) => isPhoneEdge(ua) && !alreadyShown;
export const MESSAGE = { en: 'Mobile version is switched on - the screen was adapted automatically from web mode.',
  kn: 'ಮೊಬೈಲ್ ಆವೃತ್ತಿ ಆನ್ ಆಗಿದೆ - ವೆಬ್ ಮೋಡ್‌ನಿಂದ ಪರದೆಯನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಹೊಂದಿಸಲಾಗಿದೆ.' };
export const messageFor = (lang) => MESSAGE[lang] || MESSAGE.en;
