// Feature: devotional-radio (V2.4) - two interchangeable players with the same small interface:
//   load(items) / setVolume(0..100) / pause() / play() / next() / playing() / destroy()
// LIVE  = the browser's own <audio> element playing a live internet-radio station (sound only - allowed for public radio streams).
//         A station that does not start within 10 s, or breaks, is skipped to the next one by itself.
// YOUTUBE = YouTube's official visible player (youtube.js), for the admin's YouTube links / search results.
import { loadYouTube } from './youtube.js';
import { needsLibrary, hlsWhy } from './hlsHelper.js';   // V4.1.4: HLS (.m3u8) AIR streams via hls.js, loaded only when needed

export const START_TIMEOUT_MS = 10000;

/** Next station index after a failure; -1 when every station has failed in this round. Pure (tested). */
export function nextIndex(i, n, failedInRow) { if (n <= 0 || failedInRow >= n) return -1; return (i + 1) % n; }

export function createLiveEngine(ev) {
  const on = ev || {};
  const audio = typeof Audio !== 'undefined' ? new Audio() : null;
  let hls = null;                                                           // V4.1.4: the hls.js player of the current station (when it is an HLS one)
  const dropHls = () => { if (hls) { try { hls.destroy(); } catch (e) { /* gone */ } hls = null; } };
  let list = [], i = 0, failed = 0, timer = 0, dead = false, gen = 0, pinned = false;   // pinned: the customer picked this station by hand   // gen: every start is a new attempt - late news of an old attempt is ignored
  if (audio) { audio.preload = 'none'; audio.crossOrigin = null; }
  const clear = () => { if (timer) { clearTimeout(timer); timer = 0; } };
  const fail = (why, g) => {
    if (dead || (g != null && g !== gen)) return;                             // a late error of a station we already left
    clear();
    if (pinned) {                                                              // V5.0: a hand-picked station stays selected and says why it is silent
      const it = list[i] || {};
      if (on.log) on.log('e', 'station ' + (it.title || '?') + ' (picked by the customer) did not play (' + why + ') ' + (it.url || ''));
      if (on.pinnedFail) on.pinnedFail((it.title || 'This station').replace(/^[^·]{1,30}·\s*/, ''), why);
      return;
    }
    failed++;
    const n = nextIndex(i, list.length, failed);
    if (on.log) on.log('w', 'station ' + ((list[i] || {}).title || '?') + ' did not play (' + why + ') ' + ((list[i] || {}).url || '') + (n < 0 ? ' - no station works now' : ' - next station'));
    if (n < 0) { if (on.allFailed) on.allFailed(); return; }
    start(n);
  };
  const start = (k) => {
    if (!audio || dead || !list.length) return;
    clear(); i = k;
    const mine = ++gen;
    const it0 = list[i];
    // V4.1.5: an http:// stream is blocked on an https:// page (Render) - use its https:// twin
    const it = (typeof location !== 'undefined' && location.protocol === 'https:' && /^http:\/\//i.test(it0.url || '')) ? { ...it0, url: it0.url.replace(/^http:/i, 'https:') } : it0;
    if (on.title) on.title(it.title || 'Live radio');
    dropHls();
    timer = setTimeout(() => fail('no sound in 10 s', mine), START_TIMEOUT_MS);
    if (needsLibrary(it.url, audio)) {                                         // V4.1.4: an HLS station on a browser without native HLS
      import('hls.js').then((m) => {
        if (dead || mine !== gen) return;
        const Hls = m.default;
        if (!Hls || !Hls.isSupported()) { fail('HLS not supported by this browser', mine); return; }
        hls = new Hls({ maxBufferLength: 12, enableWorker: true });
        hls.on(Hls.Events.ERROR, (ev, d) => { if (d && d.fatal) fail(hlsWhy(d), mine); });
        hls.loadSource(it.url); hls.attachMedia(audio);
        const q = audio.play(); if (q && q.catch) q.catch((e) => { if (!(e && e.name === 'AbortError')) fail(e && e.name ? e.name : 'refused', mine); });
      }).catch(() => fail('HLS player could not be loaded (internet)', mine));
      return;
    }
    audio.src = it.url;
    const p = audio.play();
    if (p && p.catch) p.catch((e) => { if (!(e && e.name === 'AbortError')) fail(e && e.name ? e.name : 'refused', mine); });   // AbortError = we switched station ourselves
  };
  if (audio) {
    // V4.1.6: a live stream stalls for a moment now and then. A stall starts a timer, and ANY sign of sound (timeupdate / playing) cancels it;
    // when it really stays silent we first reconnect the SAME station once, and only then go to the next one.
    let stallTimer = 0, retried = -1, lastT = -1;
    const clearStall = () => { if (stallTimer) { clearTimeout(stallTimer); stallTimer = 0; } };
    const onStall = () => {
      if (stallTimer || audio.paused || dead) return;
      const g = gen;
      stallTimer = setTimeout(() => {
        stallTimer = 0;
        if (g !== gen || dead) return;
        if (retried !== g) {                                   // first silence: reconnect the same station
          retried = g;
          if (on.log) on.log('i', 'station ' + ((list[i] || {}).title || '?') + ' went silent - reconnecting once');
          try { const src = audio.currentSrc || (list[i] || {}).url; if (!hls) { audio.src = src; } const q = audio.play(); if (q && q.catch) q.catch(() => {}); } catch (e) { /* next timer decides */ }
          stallTimer = setTimeout(() => { stallTimer = 0; if (g === gen) fail('stalled', g); }, START_TIMEOUT_MS);
        } else fail('stalled', g);
      }, 12000);
    };
    audio.addEventListener('playing', () => { clear(); clearStall(); failed = 0; if (on.started) on.started(list[i]); });
    audio.addEventListener('timeupdate', () => { if (audio.currentTime !== lastT) { lastT = audio.currentTime; clearStall(); } });
    audio.addEventListener('waiting', onStall);
    audio.addEventListener('error', () => fail('error', gen));
    audio.addEventListener('ended', () => fail('stream ended', gen));
    audio.addEventListener('stalled', onStall);
  }
  return {
    kind: 'live',
    load(items) { list = (items || []).filter((x) => x && x.url); failed = 0; pinned = false; if (list.length) start(0); else if (on.allFailed) on.allFailed(); },
    setVolume(v) { if (audio) audio.volume = Math.max(0, Math.min(1, v / 100)); },
    pause() { if (audio) audio.pause(); },
    play() { if (audio && audio.src) { const p = audio.play(); if (p && p.catch) p.catch(() => {}); } },
    next() { if (list.length) { failed = 0; pinned = false; start((i + 1) % list.length); } },
    playAt(k) { if (k >= 0 && k < list.length) { failed = 0; pinned = true; start(k); } },   // V3.0: the station picked in the radio bar
    index: () => i,                                                           // V3.0
    playing: () => !!audio && !audio.paused,
    waitsForSongEnd: false,                                     // live radio has no song end: a language change switches at once
    destroy() { dead = true; clear(); dropHls(); if (audio) { try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch (e) { /* gone */ } } },
  };
}

export function createYouTubeEngine(holder, ev) {
  const on = ev || {};
  let p = null, pendingLoad = null, dead = false;
  const apply = (what) => {
    if (!p || !what) { pendingLoad = what; return; }
    try { if (what.kind === 'videos') p.loadPlaylist(what.ids); else p.loadPlaylist({ list: what.id, listType: 'playlist' }); } catch (e) { if (on.log) on.log('w', 'player refused the list: ' + e.message); }
  };
  loadYouTube().then((YT) => {
    if (dead || !holder) return;
    const el = document.createElement('div'); holder.innerHTML = ''; holder.appendChild(el);
    p = new YT.Player(el, {
      width: 200, height: 200, playerVars: { autoplay: 1, controls: 1, playsinline: 1, rel: 0, modestbranding: 1 },
      events: {
        onReady: () => { if (pendingLoad) { const x = pendingLoad; pendingLoad = null; apply(x); } if (on.ready) on.ready(); },
        onStateChange: (e) => { if (e.data === 0 && on.songEnded) on.songEnded(); if (e.data === 1) { try { const d = e.target.getVideoData(); if (on.title) on.title((d && d.title) || ''); } catch (x) { /* old player */ } if (on.started) on.started(null); } },
        onError: (e) => { if (on.log) on.log('w', 'song ' + e.data + ' cannot play here - next'); try { e.target.nextVideo(); } catch (x) { /* ignore */ } },
      },
    });
  }).catch((e) => { if (on.unreachable) on.unreachable(e); });
  return {
    kind: 'youtube',
    load(items) {
      const list = (items || []).filter((x) => x && x.id && x.kind !== 'stream');
      const vids = list.filter((x) => x.kind === 'video').map((x) => x.id), pl = list.find((x) => x.kind === 'playlist');
      apply(vids.length ? { kind: 'videos', ids: vids } : pl ? { kind: 'playlist', id: pl.id } : null);
    },
    setVolume(v) { try { if (p && p.setVolume) p.setVolume(v); } catch (e) { /* not ready */ } },
    pause() { try { if (p) p.pauseVideo(); } catch (e) { /* not ready */ } },
    play() { try { if (p) p.playVideo(); } catch (e) { /* not ready */ } },
    next() { try { if (p) p.nextVideo(); } catch (e) { /* not ready */ } },
    playing() { try { return !!p && p.getPlayerState && p.getPlayerState() === 1; } catch (e) { return false; } },
    waitsForSongEnd: true,                                      // owner's choice: the current song finishes first
    destroy() { dead = true; try { if (p) p.destroy(); } catch (e) { /* gone */ } p = null; },
  };
}

/** Which engine to use: 'live' when the list has live stations (default), 'youtube' when only YouTube items, the customer's saved choice when both. */
export function chooseMode(items, saved) {
  const hasLive = (items || []).some((x) => x && x.kind === 'stream'), hasYt = (items || []).some((x) => x && x.kind !== 'stream');
  if (hasLive && hasYt) return saved === 'youtube' ? 'youtube' : 'live';
  return hasLive ? 'live' : hasYt ? 'youtube' : null;
}
