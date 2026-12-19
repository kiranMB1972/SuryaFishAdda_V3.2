import { placeLabel, stationLabel, widthCh } from '../radio-air/airLabel.js';   // V5.0
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../lib/api.js';
import { t } from '../../lib/i18n.js';
import { info as note, warn } from '../../lib/notify.js';
import { createConductor, morningAuto } from '../sound-conductor/conductor.js';
import { radio } from './state.js';
import { createLiveEngine, createYouTubeEngine, chooseMode } from './engines.js';
import { radioBar, playVolume, followsLanguage } from '../radio-bar/store.js';             // V3.0: mute, dock / float, channel group
import { clampPos, toFraction, fromFraction, isDrag } from '../speak-button/dragMath.js';    // V3.0: the same drag maths as the speak button
import './devotional-radio.css';
import '../radio-bar/radio-bar.css';

const log = (k, a, d) => { try { window.dispatchEvent(new CustomEvent('fishadda:log', { detail: { k, a, d } })); } catch (e) { /* never */ } };
const store = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
const read = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };

/**
 * V2.4 devotional radio microservice (front end) - LIVE internet radio first (free Radio Browser stations, sound only, through the browser's
 * own audio player), YouTube's official player second (admin's links / search results). One conductor:
 * narration -> the radio dips to ~10 %, back up 1.5 s after; customer's microphone -> pause; Esc / mute -> back at once.
 * Morning 6-9 AM: on by itself at the first tap unless switched off today. Staff screens: always off. No internet: off with a spoken notice.
 * V3.0 (owner, Dec 11 2026) - the card became a SLIM RADIO BAR (one line, ~40 px):
 *   * docked in the top header (a reserved slot beside the clock) while it plays; the Move handle drags it ANYWHERE on the screen
 *     (unrestricted, remembered); the "back to top" button docks it again
 *   * its own MUTE button (red and glowing while muted - people forget), remembered
 *   * channel groups: Devotional (V2.4 list) / All stations of the language / International voices (v30 radio dial), and a station list
 * The bar always lives in <body> (never re-parented), so the YouTube player inside it is never reloaded by a move.
 */
export default function DevotionalRadio({ lang, staff }) {
  const bar = radioBar();
  const [on, setOn] = useState(radio.isOn());
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState(null);
  const [both, setBoth] = useState(false);
  const bothRef = useRef(false);
  const [live, setLive] = useState(false);
  const [base, setBase] = useState(() => Number(read('fishadda.radioVol', '60')) || 60);
  const [muted, setMuted] = useState(bar.isMuted());
  const [group, setGroup] = useState(bar.group());
  const [float, setFloat] = useState(bar.float());
  const [airState, setAirState] = useState(bar.airState());      // V3.1: AIR sub-option (state)
  const [airStates, setAirStates] = useState(['Karnataka']);
  const [list, setList] = useState([]);
  const [cur, setCur] = useState(0);
  const [drag, setDrag] = useState(null);                  // { x, y } while the Move handle is held
  const [dockAt, setDockAt] = useState(null);              // { x, y } page position of the header slot
  const barRef = useRef(null);
  const ytBox = useRef(null);
  const eng = useRef(null);
  const items = useRef([]);
  const cond = useRef(createConductor(base));
  const langRef = useRef(lang);
  const groupRef = useRef(group);
  const fails = useRef([]);   // V4.1.1: reasons of the stations that did not play
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const loadedLang = useRef(null);
  const pendingLang = useRef(null);
  const applied = useRef({ volume: -1, paused: false });

  useEffect(() => radio.subscribe(setOn), []);
  useEffect(() => bar.subscribe(() => { setMuted(bar.isMuted()); setGroup(bar.group()); setFloat(bar.float()); setAirState(bar.airState()); }), []);
  useEffect(() => { if (staff && radio.isOn()) radio.set(false, 'staff'); }, [staff]);

  useEffect(() => {                                                                                // morning: on at the first tap, 6-9 AM
    if (staff) return undefined;
    const first = () => { document.removeEventListener('pointerdown', first, true); if (!radio.isOn() && morningAuto(new Date().getHours(), radio.offToday())) radio.set(true, 'morning'); };
    document.addEventListener('pointerdown', first, true);
    return () => document.removeEventListener('pointerdown', first, true);
  }, [staff]);

  useEffect(() => {                                                                                // the voices tell the conductor what they do
    const on2 = (e) => { const d = e.detail || {}, now = Date.now(), c = cond.current; if (d.what === 'speech') c.speech(d.on, d.chars, now); else if (d.what === 'mic') c.mic(d.on); else if (d.what === 'stop') c.stopped(now); };
    window.addEventListener('fishadda:sound', on2);
    return () => window.removeEventListener('fishadda:sound', on2);
  }, []);

  const stopEngine = () => { if (eng.current) { eng.current.destroy(); eng.current = null; } setLive(false); };

  const startEngine = (m) => {
    stopEngine();
    applied.current = { volume: -1, paused: false };
    const events = {
      title: setTitle,
      // V4.1.1: remember why each station failed, so one ERROR line (Run Anomolies/Errors.log) can name the reasons when every station fails
      log: (k, d) => { if (k === 'w' && /did not play/.test(String(d))) { fails.current.push(String(d).replace(/^station\s*/, '')); if (fails.current.length > 12) fails.current.shift(); } log(k, 'radio', d); },
      started: (it) => {
        setLive(true);
        if (it && it.url) { const k = items.current.findIndex((x) => x.url === it.url); if (k >= 0) setCur(k); }
        if (it && it.id) api('/api/v24/radio/played/' + encodeURIComponent(it.id), { method: 'POST' }).catch(() => {});
      },
      // V4.1.1: "The radio needs the internet" was shown for ANY failure, even on a working connection (AIR streams that are dead or blocked).
      // allFailed: V4.0 line kept above in spirit - now: offline = say so; online = the stations are dead, say that and fall back to the devotional radio.
      pinnedFail: (name, why) => { warn(name + ' did not play (' + why + '). Tap the next button to try another station.', 9000); },   // V5.0: a station the customer picked is not silently skipped
      allFailed: () => {
        const online = typeof navigator === 'undefined' || navigator.onLine !== false;
        // V4.1.1: a radio that plays nothing is a FAILURE (owner: log every abnormal behaviour) - level 'e' reaches Errors.log with the reasons
        log('e', 'radio', 'every station failed to play (group ' + groupRef.current + ', ' + (online ? 'browser online' : 'browser offline') + '): ' + (fails.current.join(' | ') || 'no station reached'));
        fails.current = [];
        if (online && groupRef.current !== 'dev') { warn(t(langRef.current, 'radioDead'), 8000); log('w', 'radio', 'group ' + groupRef.current + ': every station failed - back to devotional'); bar.setGroup('dev'); return; }
        warn(t(langRef.current, online ? 'radioDead' : 'radioOffline'), 6000); radio.set(false, 'error');
      },
      unreachable: (e) => { log('e', 'radio', 'YouTube player not reachable: ' + e.message); if (bothRef.current) switchMode('live'); else { warn(t(langRef.current, 'radioOffline'), 6000); radio.set(false, 'error'); } },
      songEnded: () => { if (pendingLang.current) loadLang(pendingLang.current); },
    };
    eng.current = m === 'live' ? createLiveEngine(events) : createYouTubeEngine(ytBox.current, events);
    eng.current.load(m === 'live' ? items.current.filter((x) => x.kind === 'stream') : items.current);
    log('i', 'radio-engine', m + ' (' + items.current.length + ' item(s), group ' + groupRef.current + ')');
  };

  const loadLang = async (l, attempt = 0) => {
    const g = groupRef.current;
    let r;
    try { r = await api(g === 'dev' ? '/api/v24/radio?lang=' + encodeURIComponent(l) : '/api/v30/radio/channels?lang=' + encodeURIComponent(l) + '&group=' + g + (g === 'air' ? '&state=' + encodeURIComponent(bar.airState()) : '')); } catch (e) { r = null; }
    if (g !== groupRef.current) return;                                                            // the group changed while we waited
    const found = (r && r.items) || [];
    const m = chooseMode(found, read('fishadda.radioMode', 'live'));
    if (!m && r && r.source === 'none' && g !== 'dev' && attempt < 2) {                            // V3.1: the directory is still being asked in the background - wait and ask again
      log('i', 'radio-retry', g + ' attempt ' + (attempt + 1));
      setTimeout(() => { if (groupRef.current === g && radio.isOn()) loadLang(langRef.current, attempt + 1); }, 7000);
      return;
    }
    if (!m) {
      log('e', 'radio', 'no stations for group ' + g + ' (' + l + (g === 'air' ? ', state ' + bar.airState() : '') + ') - the directory answered with nothing playable');   // V4.1.1: abnormal -> Errors.log
      warn(t(l, g === 'air' ? 'radioNoAir' : g === 'songs' ? 'radioNoSongs' : 'radioNone', { state: bar.airState() }), 9000);
      if (g !== 'dev') { bar.setGroup('dev'); return; }                                            // V3.0: no stations in that group now -> back to devotional
      if (loadedLang.current == null) radio.set(false, 'empty');
      return;
    }
    items.current = found; loadedLang.current = l; pendingLang.current = null;
    setList(found.filter((x) => x.kind === 'stream')); setCur(0);
    bothRef.current = found.some((x) => x.kind === 'stream') && found.some((x) => x.kind !== 'stream');
    setBoth(bothRef.current);
    setMode(m);
    startEngine(m);
  };

  const switchMode = (m) => { store('fishadda.radioMode', m); setMode(m); startEngine(m); };

  useEffect(() => {                                                                                // switch on / off
    if (!on) { stopEngine(); loadedLang.current = null; setTitle(''); setList([]); return undefined; }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { warn(t(langRef.current, 'radioOffline'), 6000); radio.set(false, 'offline'); return undefined; }
    loadLang(langRef.current);
    const timer = setInterval(() => {                                                              // the conductor, 10 times a second, only while on
      const e = eng.current; if (!e) return;
      const r = cond.current.step(Date.now());
      const v = playVolume(r.volume, mutedRef.current);                                            // V3.0: muted = volume 0 (the station keeps playing)
      if (r.paused !== applied.current.paused) { if (r.paused) e.pause(); else e.play(); applied.current.paused = r.paused; }
      if (v !== applied.current.volume) { e.setVolume(v); applied.current.volume = v; }
    }, 100);
    return () => { clearInterval(timer); stopEngine(); };
  }, [on]);

  useEffect(() => {                                                                                // language change
    langRef.current = lang;
    if (!on || !eng.current || loadedLang.current === lang || !followsLanguage(groupRef.current)) return;
    if (eng.current.waitsForSongEnd && eng.current.playing()) { pendingLang.current = lang; note(t(lang, 'radio') + ' ✓', 3000, { silent: true }); } else loadLang(lang);
  }, [lang]);

  useEffect(() => {                                                                                // V3.1: the AIR states (Karnataka + what the admin added)
    if (group !== 'air') return;
    api('/api/v30/radio/air/states').then((r) => { if (Array.isArray(r) && r.length) setAirStates(r); }).catch(() => {});
  }, [group]);
  const airSeen = useRef(airState);
  useEffect(() => {                                                                                // V3.1: another AIR state chosen -> its stations
    if (airSeen.current === airState) return;
    airSeen.current = airState;
    if (on && groupRef.current === 'air') { log('i', 'radio-air-state', airState); loadLang(langRef.current); }
  }, [airState]);
  useEffect(() => {                                                                                // V3.0: channel group change
    if (groupRef.current === group) return;
    groupRef.current = group;
    log('i', 'radio-group', group);
    if (on) { loadedLang.current = null; loadLang(langRef.current); }
  }, [group]);

  useEffect(() => { cond.current.setBase(base); store('fishadda.radioVol', String(base)); }, [base]);

  // ---------------- V3.0 place: docked in the header slot, or floating anywhere ----------------
  const docked = !float && !drag;
  useLayoutEffect(() => {
    if (!on || !docked) return undefined;
    const measure = () => {
      const slot = document.getElementById('radio-slot');
      if (!slot) { setDockAt(null); return; }
      const r = slot.getBoundingClientRect();
      const x = Math.round(r.left + window.scrollX), y = Math.round(r.top + window.scrollY);
      setDockAt((p) => (p && p.x === x && p.y === y ? p : { x, y }));
    };
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('hashchange', measure);
    const id = setInterval(measure, 1000);                                                         // the header can change (language, admin badge): one cheap look a second
    return () => { window.removeEventListener('resize', measure); window.removeEventListener('hashchange', measure); clearInterval(id); };
  }, [on, docked]);

  const press = useRef(null);
  const down = (e) => {
    if (e.button != null && e.button !== 0) return;
    const r = barRef.current.getBoundingClientRect();
    press.current = { sx: e.clientX, sy: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height, moved: false, wasDocked: !float };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
  };
  const move = (e) => {
    const p = press.current; if (!p) return;
    if (!p.moved && isDrag(e.clientX - p.sx, e.clientY - p.sy)) p.moved = true;
    if (p.moved) { p.last = clampPos(e.clientX - p.dx, e.clientY - p.dy, p.w, p.h, window.innerWidth, window.innerHeight, 4); setDrag(p.last); }
  };
  const lift = () => { const r = barRef.current.getBoundingClientRect(); return clampPos(r.left, r.top + 64, r.width, r.height, window.innerWidth, window.innerHeight, 4); };
  const up = () => {
    const p = press.current; press.current = null; if (!p) return;
    let at = p.moved ? p.last : null;
    if (!p.moved && p.wasDocked) at = lift();                                                       // a tap on Move while docked: lift it off the header
    if (at) { bar.setFloat(toFraction(at.x, at.y, window.innerWidth, window.innerHeight)); log('i', 'radio-move', Math.round(at.x) + ',' + Math.round(at.y)); }
    setDrag(null);
  };
  const keyMove = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (float) bar.dock(); else { const at = lift(); bar.setFloat(toFraction(at.x, at.y, window.innerWidth, window.innerHeight)); } } };

  if (staff || !on) return null;
  let style;
  if (drag) style = { position: 'fixed', left: drag.x + 'px', top: drag.y + 'px' };
  else if (float) {
    const w = barRef.current ? barRef.current.offsetWidth : 430, h = barRef.current ? barRef.current.offsetHeight : 40;
    const p = fromFraction(float.fx, float.fy, window.innerWidth, window.innerHeight);
    const c = clampPos(p.x, p.y, w, h, window.innerWidth, window.innerHeight, 4);
    style = { position: 'fixed', left: c.x + 'px', top: c.y + 'px' };
  } else style = dockAt ? { position: 'absolute', left: dockAt.x + 'px', top: dockAt.y + 'px' } : { position: 'fixed', right: '14px', top: '8px' };
  const L = (k) => t(lang, k);
  const groupName = { dev: L('radioDev'), all: L('radioAll'), world: L('radioWorld'), air: 'AIR', songs: L('radioSongs') };   // V5.0: just "AIR" (the state button beside it completes it: AIR Karnataka)
  return createPortal(
    <div ref={barRef} className={'rbar' + (docked ? ' docked' : ' floating') + (drag ? ' dragging' : '') + (muted ? ' muted' : '') + (mode === 'youtube' ? ' yt' : '')}
      style={style} role="region" aria-label={L('radio')}>
      <span className={'rbar-live' + (live && !muted ? ' on' : '')} title={mode === 'live' ? 'LIVE' : 'YouTube'} aria-hidden="true"><i /><i /><i /><i /></span>
      <select className="rbar-group" value={group} onChange={(e) => bar.setGroup(e.target.value)} title={L('radio')} aria-label={L('radio')}>
        {['dev', 'all', 'world', 'air', 'songs'].map((g) => <option key={g} value={g}>{groupName[g]}</option>)}
      </select>
      {group === 'air' && (                                                                          /* V3.1: AIR sub-option - the state (Karnataka: Mysuru, Bengaluru ...; others as the admin sets) */
        <select className="rbar-group rbar-state" style={{ width: widthCh(placeLabel(airState)) + 'ch', maxWidth: 'none' }} value={airState} onChange={(e) => bar.setAirState(e.target.value)} title={L('radioState')} aria-label={L('radioState')}>
          {airStates.map((s) => <option key={s} value={s}>{placeLabel(s)}</option>)}
        </select>
      )}
      {mode === 'live' && list.length > 1 ? (
        <select className="rbar-station" style={{ width: widthCh(stationLabel((list[cur] || {}).title), 12, 34) + 'ch', maxWidth: 'none' }} value={cur} onChange={(e) => { const k = Number(e.target.value); setCur(k); if (eng.current && eng.current.playAt) eng.current.playAt(k); }}
          title={title || L('radioStation')} aria-label={L('radioStation')}>
          {list.map((s, k) => <option key={s.id + k} value={k}>{stationLabel(s.title) || ('Radio ' + (k + 1))}</option>)}
        </select>
      ) : <span className="rbar-title" title={title}>{title || '...'}</span>}
      <button type="button" className="rbar-btn" onClick={() => eng.current && eng.current.next()} title={L('radioNext')} aria-label={L('radioNext')}>⏭</button>
      <button type="button" className={'rbar-btn rbar-mute' + (muted ? ' is-muted' : '')} aria-pressed={muted} onClick={() => { bar.setMuted(!muted); log('i', 'radio-mute', muted ? 'off' : 'on'); }}
        title={muted ? L('radioUnmute') : L('radioMute')} aria-label={muted ? L('radioUnmute') : L('radioMute')}>
        <svg viewBox="0 0 24 24" aria-hidden="true">{muted
          ? <path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3Zm13 0-1.4 1.4L16.2 12l-1.6 1.6L16 15l1.6-1.6L19.2 15l1.4-1.4L19 12l1.6-1.6L19.2 9l-1.6 1.6L16 9Z" />
          : <path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3Zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4Zm-2.5-8.8v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6Z" />}</svg>
      </button>
      <input className="rbar-vol" type="range" min="5" max="100" value={base} onChange={(e) => { setBase(Number(e.target.value)); if (muted) bar.setMuted(false); }} aria-label="Volume" title="Volume" />
      {both && <button type="button" className="rbar-btn" onClick={() => switchMode(mode === 'live' ? 'youtube' : 'live')} title="Live radio / YouTube">{mode === 'live' ? 'YT' : 'LIVE'}</button>}
      <button type="button" className="rbar-btn rbar-move" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { press.current = null; setDrag(null); }} onKeyDown={keyMove}
        title={L('radioMove')} aria-label={L('radioMove')}>✥</button>
      {float && <button type="button" className="rbar-btn" onClick={() => bar.dock()} title={L('radioDock')} aria-label={L('radioDock')}>⤒</button>}
      <button type="button" className="rbar-btn rbar-x" onClick={() => radio.set(false, 'button')} title={L('radioOff')} aria-label={L('radioOff')}>✕</button>
      <div className="radio-player" ref={ytBox} style={{ display: mode === 'youtube' ? 'block' : 'none' }} />
    </div>,
    document.body,
  );
}
