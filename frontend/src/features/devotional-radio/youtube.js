// Feature: devotional-radio (V2.4) - loads YouTube's OFFICIAL IFrame player API, once, and only when the radio is first switched on
// (nothing is downloaded while the radio is off - no cost on slow school / hotel PCs). YouTube's rules: the player stays visible
// (at least 200 x 200), nothing is downloaded or played audio-only.
let loading = null;
export function loadYouTube(timeoutMs) {
  if (typeof window === 'undefined') return Promise.reject(new Error('NO_WINDOW'));
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const timer = setTimeout(() => { loading = null; reject(new Error('YOUTUBE_TIMEOUT')); }, timeoutMs || 12000);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { clearTimeout(timer); if (typeof prev === 'function') { try { prev(); } catch (e) { /* not ours */ } } resolve(window.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api'; s.async = true;
    s.onerror = () => { clearTimeout(timer); loading = null; reject(new Error('YOUTUBE_UNREACHABLE')); };
    document.head.appendChild(s);
  });
  return loading;
}
