// Feature: retest (V4.0, Dec 16 2026) - the Rs 1 UPI test. Pure logic, no React.
// The hotel confirms the Rs 1 in Hotel admin; the Rs 1 is then taken off the bill so the customer pays the NET amount only.
export const ONE = 1;
export const eligible = (grand) => Number(grand) > ONE;
export const stateOf = (s) => (['NONE', 'CLAIMED', 'CONFIRMED'].indexOf(String(s || '').toUpperCase()) >= 0 ? String(s).toUpperCase() : 'NONE');
/** Net payable: the bill minus Rs 1 only once the hotel CONFIRMED it. Two decimals, as a string. */
export function net(grand, state) {
  const g = Number(grand) || 0;
  return (stateOf(state) === 'CONFIRMED' && eligible(g) ? g - ONE : g).toFixed(2);
}
/** How often the customer's screen asks the server while waiting for the hotel (ms); stops when not waiting. */
export const pollMs = (state) => (stateOf(state) === 'CLAIMED' ? 6000 : 0);

const TEXT = {
  en: { test: 'Test with Rs 1 first', how: 'Rs 1 Test payment (If done) will be deducted in your final bill', paid1: 'I paid Rs 1', wait: 'Waiting for the hotel to confirm your Rs 1...',
    ok: 'Rs 1 received by the hotel. Now pay the net amount.', bill: 'Bill', less: 'Rs 1 received', netL: 'Net payable', payNow: 'Pay now by UPI', ref: 'UPI reference (optional)' },
  kn: { test: 'ಮೊದಲು ₹1 ಪರೀಕ್ಷೆ', how: '₹1 ಪರೀಕ್ಷಾ ಪಾವತಿ (ಮಾಡಿದ್ದರೆ) ನಿಮ್ಮ ಅಂತಿಮ ಬಿಲ್‌ನಿಂದ ಕಳೆಯಲಾಗುತ್ತದೆ', paid1: 'ನಾನು ₹1 ಪಾವತಿಸಿದ್ದೇನೆ', wait: 'ನಿಮ್ಮ ₹1 ಅನ್ನು ಹೋಟೆಲ್ ಖಚಿತಪಡಿಸಲು ಕಾಯುತ್ತಿದೆ...',
    ok: '₹1 ಹೋಟೆಲ್‌ಗೆ ಸಿಕ್ಕಿದೆ. ಈಗ ಉಳಿದ ಮೊತ್ತ ಪಾವತಿಸಿ.', bill: 'ಬಿಲ್', less: '₹1 ಸ್ವೀಕರಿಸಲಾಗಿದೆ', netL: 'ಪಾವತಿಸಬೇಕಾದ ಮೊತ್ತ', payNow: 'ಈಗ UPI ಮೂಲಕ ಪಾವತಿಸಿ', ref: 'UPI ಉಲ್ಲೇಖ (ಐಚ್ಛಿಕ)' },
};
export const text = (lang, key) => (TEXT[lang] && TEXT[lang][key]) || TEXT.en[key];
