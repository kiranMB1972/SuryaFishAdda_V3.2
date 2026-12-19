const W = {
  en: { found: 'Your location is marked, accurate to', denied: 'Location is blocked. Allow it in the browser to get exact delivery.', moving: 'You seem to be moving - tracking your path. Tap Stop tracking to end it.', still: 'You have stopped moving - tracking ended.',
    open: 'Open this place on the map', finding: 'Finding you...', off: 'Location off', none: 'No location', stop: 'Stop tracking', again: 'Find me again', g_exact: 'Exact', g_good: 'Good', g_rough: 'Rough' },
  kn: { found: 'ನಿಮ್ಮ ಸ್ಥಳ ಗುರುತಿಸಲಾಗಿದೆ, ನಿಖರತೆ', denied: 'ಸ್ಥಳ ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ. ನಿಖರ ವಿತರಣೆಗೆ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಅನುಮತಿಸಿ.', moving: 'ನೀವು ಚಲಿಸುತ್ತಿರುವಂತಿದೆ - ದಾರಿ ಗಮನಿಸುತ್ತಿದ್ದೇವೆ. ನಿಲ್ಲಿಸಲು "ಟ್ರ್ಯಾಕಿಂಗ್ ನಿಲ್ಲಿಸಿ" ಒತ್ತಿ.', still: 'ನೀವು ನಿಂತಿದ್ದೀರಿ - ಟ್ರ್ಯಾಕಿಂಗ್ ಮುಗಿದಿದೆ.',
    open: 'ನಕ್ಷೆಯಲ್ಲಿ ತೆರೆಯಿರಿ', finding: 'ಹುಡುಕುತ್ತಿದ್ದೇವೆ...', off: 'ಸ್ಥಳ ಆಫ್', none: 'ಸ್ಥಳ ಇಲ್ಲ', stop: 'ಟ್ರ್ಯಾಕಿಂಗ್ ನಿಲ್ಲಿಸಿ', again: 'ಮತ್ತೆ ಹುಡುಕಿ', g_exact: 'ನಿಖರ', g_good: 'ಒಳ್ಳೆಯದು', g_rough: 'ಅಂದಾಜು' },
};
export const words = (lang) => Object.assign({}, W.en, W[lang] || {});
