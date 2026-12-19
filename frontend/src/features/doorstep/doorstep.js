// V4.2.2: pure helpers of the door-step confirmation (the page itself is Where.jsx).
export const keyFromRoute = (route) => { const m = /^\/where\/([0-9a-fA-F-]{36})$/.exec(String(route || '')); return m ? m[1] : null; };
export const DONE = ['CONFIRMED', 'CORRECTED'];
/** Show the "confirm your door" button: a paid delivery order whose door is not confirmed yet. */
export const needsPrompt = (b, state) => !!b && !!b.paid && b.mode === 'ONLINE' && b.status !== 'CANCELLED' && b.status !== 'DELIVERED' && DONE.indexOf(state) < 0;
/** Where the map starts: this phone's fresh marker, else the point the order already has, else nothing yet. */
export const startPoint = (marker, view) => {
  if (marker && marker.acc <= 100) return { lat: marker.lat, lng: marker.lng, acc: marker.acc, source: 'phone' };
  if (view && view.lat != null && view.lng != null) return { lat: view.lat, lng: view.lng, acc: null, source: 'order' };
  return null;
};
export const W = {
  en: { title: 'Confirm your door-step', token: 'Token', find: 'Finding you...', hint: 'Drag the pin to your door, or tap the map.', address: 'Delivery address (leave as it is if right)', landmark: 'Landmark', yes: 'Yes, this is my door', done: 'Thank you - the delivery person now has your exact door.', corrected: 'Thank you - your corrected pin is sent to the hotel.', btn: 'Confirm door-step location', ok: 'Door-step confirmed', paid: 'Payment received - please confirm your door-step location.', off: 'Location is blocked. Move the pin by hand or allow location in the browser.', away: 'Open this link on your own phone to confirm.', gone: 'This order was not found.' },
  kn: { title: 'ನಿಮ್ಮ ಮನೆ ಬಾಗಿಲನ್ನು ಖಚಿತಪಡಿಸಿ', token: 'ಟೋಕನ್', find: 'ಹುಡುಕುತ್ತಿದ್ದೇವೆ...', hint: 'ಪಿನ್ ಅನ್ನು ನಿಮ್ಮ ಬಾಗಿಲಿಗೆ ಎಳೆಯಿರಿ, ಅಥವಾ ನಕ್ಷೆ ಒತ್ತಿ.', address: 'ವಿಳಾಸ (ಸರಿಯಿದ್ದರೆ ಹಾಗೇ ಬಿಡಿ)', landmark: 'ಗುರುತು', yes: 'ಹೌದು, ಇದೇ ನನ್ನ ಬಾಗಿಲು', done: 'ಧನ್ಯವಾದ - ಡೆಲಿವರಿ ಮಾಡುವವರಿಗೆ ನಿಮ್ಮ ಬಾಗಿಲು ತಿಳಿದಿದೆ.', corrected: 'ಧನ್ಯವಾದ - ನಿಮ್ಮ ಸರಿಪಡಿಸಿದ ಪಿನ್ ಹೋಟೆಲ್‌ಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.', btn: 'ಮನೆ ಬಾಗಿಲ ಸ್ಥಳ ಖಚಿತಪಡಿಸಿ', ok: 'ಬಾಗಿಲು ಖಚಿತ', paid: 'ಪಾವತಿ ಬಂದಿದೆ - ದಯವಿಟ್ಟು ಬಾಗಿಲ ಸ್ಥಳ ಖಚಿತಪಡಿಸಿ.', off: 'ಸ್ಥಳ ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ. ಪಿನ್ ಕೈಯಿಂದ ಸರಿಸಿ.', away: 'ಖಚಿತಪಡಿಸಲು ಈ ಲಿಂಕ್ ಅನ್ನು ನಿಮ್ಮ ಫೋನ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ.', gone: 'ಆರ್ಡರ್ ಸಿಗಲಿಲ್ಲ.' },
};
export const words = (lang) => Object.assign({}, W.en, W[lang] || {});
