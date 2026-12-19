// Feature: devotional-radio / HLS (V4.1.4) - official All India Radio streams are mostly HLS (.m3u8). Browsers other than Safari cannot play
// them with a plain <audio>, so the small player library hls.js is loaded ONLY when an HLS station is about to play. Pure helpers (tested).
export const isHls = (url) => /\.m3u8(\?|#|$)/i.test(String(url || ''));
/** Safari / iPhone play HLS natively; then no library is needed at all. */
export const nativeHls = (audio) => !!audio && typeof audio.canPlayType === 'function' && audio.canPlayType('application/vnd.apple.mpegurl') !== '';
/** Must the library be loaded for this station on this browser? */
// V5.1: new Edge / Chrome ANSWER "yes" to canPlayType for HLS but then fail with NotSupportedError (the AIR Bangalore bug) - so wherever the browser has
// Media Source Extensions the library is used; the native player is kept only for browsers without MSE (iPhone).
export const hasMse = () => typeof globalThis !== 'undefined' && typeof globalThis.MediaSource !== 'undefined';
export const needsLibrary = (url, audio, mse = hasMse()) => isHls(url) && (!nativeHls(audio) || mse);
/** Short reason text for the log from an hls.js error. */
export const hlsWhy = (d) => 'HLS ' + String((d && d.type) || 'error') + ' ' + String((d && d.details) || '');
