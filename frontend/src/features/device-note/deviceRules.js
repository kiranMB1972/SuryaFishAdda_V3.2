// V4.2.2: which device opened the portal - for the one-time confetti notice. Pure.
export const KEY = 'fishadda.deviceNoteShown';

export const describe = (ua, touchPoints) => {
  const u = String(ua || '');
  const tp = Number(touchPoints) || 0;
  const ipad = /iPad/i.test(u) || (/Macintosh/i.test(u) && tp > 1);
  const kind = /iPhone|iPod/i.test(u) || (/Android/i.test(u) && /Mobile/i.test(u)) ? 'phone' : (ipad || /Android/i.test(u) || /Tablet/i.test(u)) ? 'tablet' : 'pc';
  const os = /Android/i.test(u) ? 'Android' : ipad || /iPhone|iPod/i.test(u) ? 'iOS' : /Windows/i.test(u) ? 'Windows' : /Macintosh|Mac OS/i.test(u) ? 'macOS' : /CrOS/i.test(u) ? 'ChromeOS' : /Linux/i.test(u) ? 'Linux' : 'unknown OS';
  const browser = /EdgA\/|EdgiOS\/|Edg\//.test(u) ? 'Edge' : /OPR\/|Opera/.test(u) ? 'Opera' : /Firefox\/|FxiOS\//.test(u) ? 'Firefox' : /CriOS\/|Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'this browser';
  return { kind, os, browser };
};

const W = {
  en: { phone: 'a phone', tablet: 'a tablet', pc: 'a PC / laptop', on: 'You are on', viewPhone: 'mobile view is on', viewTablet: 'tablet view is on', viewPc: 'full-screen view is on' },
  kn: { phone: 'ಫೋನ್', tablet: 'ಟ್ಯಾಬ್ಲೆಟ್', pc: 'ಪಿಸಿ / ಲ್ಯಾಪ್‌ಟಾಪ್', on: 'ನೀವು ಬಳಸುತ್ತಿರುವುದು', viewPhone: 'ಮೊಬೈಲ್ ವೀಕ್ಷಣೆ ಆನ್', viewTablet: 'ಟ್ಯಾಬ್ಲೆಟ್ ವೀಕ್ಷಣೆ ಆನ್', viewPc: 'ಪೂರ್ಣ ಪರದೆ ವೀಕ್ಷಣೆ ಆನ್' },
};
export const message = (d, lang) => {
  const w = Object.assign({}, W.en, W[lang] || {});
  const view = d.kind === 'phone' ? w.viewPhone : d.kind === 'tablet' ? w.viewTablet : w.viewPc;
  return w.on + ' ' + w[d.kind] + ' (' + d.os + ' · ' + d.browser + ') - ' + view + '.';
};
export const shouldShow = (already) => !already;
