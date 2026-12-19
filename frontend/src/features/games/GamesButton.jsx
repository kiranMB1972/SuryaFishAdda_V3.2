import { Suspense, useEffect, useRef, useState } from 'react';
import { rushNow, GAMES, VOICE_DEFS, shownName, label, viewOf, isHell, isGp } from './gameRules.js';   // V6.0: shown names on screen (originals stay in the source)
import { matchGame, isExit, createLock } from '../voice-pick/words.js';                   // V6.0
import { startListening, voiceSettings, report } from '../voice-pick/listener.js';        // V6.0
import { VoiceOrb, VoiceFlash, hostSay } from '../voice-pick/VoiceHost.jsx';             // V6.1: orb + spoken guide / answers (was the text VoiceMic)
import { GUIDE_GAMES, sayGame, sayExit } from '../voice-pick/host.js';                  // V6.1
import { SOUND_KEY, bestLevel } from './soundRules.js';                                   // V6.0
import { soundCaps } from './engineSound.js';                                             // V6.0
import { warn } from '../../lib/notify.js';
import { senseDevice } from '../device-sense/deviceSense.js';                           // V6.0
import { openRace, watchClosed, closeRace, RACES, RACE_KEYS } from './onlineRace.js';          // V7.1: Grand Prix LIVE
import './games.css';

// V5.0: the Games button. Nothing of three.js is downloaded until the window is opened; nothing runs during the 6-10 PM rush.
// V6.0: say a game's name to start it, "Exit" to leave; Esc / Backspace / Enter (Return) / browser Back / Close all leave a game;
//       a game that stops drawing for 5 seconds (hung) is closed and you are back on the Surya Fish Adda screen; HD / Normal / Off sound.
const HANG_MS = 5000;
const LOAD_GRACE_MS = 15000;                       // V7.0: a hell game first downloads its 3D models (once per page) - the watchdog waits for that
// V7.0 game director: the player's last scores per game stay in THIS browser; the server (v7/gamedirector) turns them into a fury level
// V7.0: games only on the hotel PC and its own Wi-Fi (server: fishadda.games.internet) - elsewhere the button is not shown at all
let allowedP = null;
const gamesAllowed = () => allowedP || (allowedP = fetch('/api/v7/games/allowed').then((r) => (r.ok ? r.json() : { allowed: false })).then((j) => !!(j && j.allowed)).catch(() => false));
const SCORES_KEY = (id) => 'fishadda.hellScores.' + id;
const pastScores = (id) => { try { return JSON.parse(localStorage.getItem(SCORES_KEY(id)) || '[]'); } catch (e) { return []; } };
const keepScore = (id, sc) => { try { localStorage.setItem(SCORES_KEY(id), JSON.stringify(pastScores(id).concat([Math.floor(sc)]).slice(-10))); } catch (e) { /* private mode */ } };
const askTune = (id) => fetch('/api/v7/games/tune?id=' + encodeURIComponent(id) + '&scores=' + pastScores(id).join(',')).then((r) => (r.ok ? r.json() : null)).catch(() => null);

function Play({ kind, sound, onExit, onHang }) {
  const cv = useRef(null); const eng = useRef(null); const [info, setInfo] = useState(null);
  const [fury, setFury] = useState(null);                                          // V7.0: {fury, label} from the game director
  const saved = useRef(false);
  useEffect(() => { if (info && info.over && isHell(kind) && !saved.current) { saved.current = true; keepScore(kind, info.score); } }, [info, kind]);
  useEffect(() => {
    let dead = false; const opened = Date.now();
    // V6.0 game lock: the 3D engine is handed out only to THIS app's page, after a short-lived ticket (v6/gamelock) - no address to copy
    fetch('/api/v6/games/ticket', { method: 'POST', credentials: 'same-origin' })
      .then((r) => { if (!r.ok) throw new Error('locked'); return Promise.all([import('./engine3d.js'), isHell(kind) ? askTune(kind) : null]); })
      .then(([m, tune]) => { if (tune) setFury(tune); return !dead && cv.current ? m.start(cv.current, kind, setInfo, { sound, tune }) : null; })   // V7.0: start() is async
      .then((e) => { if (!e) return; if (dead) e.stop(); else eng.current = e; })
      .catch(() => setInfo({ failed: true }));
    const key = (e) => { if (!eng.current) return; if (e.key === 'ArrowLeft' || e.key === 'a') eng.current.left(); else if (e.key === 'ArrowRight' || e.key === 'd') eng.current.right(); else if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); eng.current.jump(); } };
    const hide = () => { if (document.hidden) onExit(); };                         // switching tabs closes the game: no work in the background
    window.addEventListener('keydown', key); document.addEventListener('visibilitychange', hide);
    const oldTitle = document.title; document.title = 'Surya Fish Adda · Games';                        // V6.0: the tab shows our name, never a file name
    const tm = setInterval(() => { if (rushNow()) onExit(); }, 30000);
    // V6.0 watchdog: every second, is the game still drawing? 5 s without a frame (or the 3D part never started) = hung -> close it
    const dog = setInterval(() => {
      if (dead || document.hidden) return;
      const e = eng.current;
      const last = e && e.lastFrame ? e.lastFrame() : 0;
      if ((!e && Date.now() - opened > LOAD_GRACE_MS) || (e && performance.now() - last > HANG_MS)) { clearInterval(dog); onHang(); }
    }, 1000);
    return () => { document.title = oldTitle; dead = true; clearInterval(tm); clearInterval(dog); window.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', hide); if (eng.current) eng.current.stop(); eng.current = null; };
  }, [kind, onExit, onHang, sound]);
  const start = useRef(0);
  return (
    <div className={'gm-play gm-view-' + viewOf(kind)} onTouchStart={(e) => { start.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - start.current; if (!eng.current) return; if (dx > 40) eng.current.right(); else if (dx < -40) eng.current.left(); else eng.current.jump(); }}>
      <canvas ref={cv} className="gm-canvas" />
      <div className="gm-brand" aria-hidden="true">Surya Fish Adda Games · {shownName(kind)}</div>{/* V6.0: our own name over every game */}
      <div className="gm-hud">{info && !info.failed ? label(info) : info && info.failed ? 'This device cannot show 3D games here. Games open only inside Surya Fish Adda.' : isHell(kind) ? 'Loading the hot road…' : '...'}</div>
      {fury && <div className={'gm-fury gm-fury-' + fury.label.toLowerCase()}>🔥 {fury.label}</div>}{/* V7.0: how hot the director set it */}
      {info && info.flash && info.flashT > 0 && <div key={info.flash + Math.floor(info.near || 0) + (info.lives || 0)} className={'gm-flash' + (info.flash === 'GOD SAVE ME!' ? ' gm-flash-god' : '')}>{info.flash}</div>}
      {info && info.over && <div className="gm-over"><b>Game over</b><span>{label(info)}</span><button onClick={() => { onExit(); }}>OK</button></div>}
      <div className="gm-pad"><button onClick={() => eng.current && eng.current.left()}>◀</button><button onClick={() => eng.current && eng.current.jump()}>⤒</button><button onClick={() => eng.current && eng.current.right()}>▶</button></div>
    </div>
  );
}

const readSound = (fallback) => { try { return localStorage.getItem(SOUND_KEY) || fallback; } catch (e) { return fallback; } };

export default function GamesButton({ lang }) {
  const [allowed, setAllowed] = useState(false);                                       // V7.0
  useEffect(() => { gamesAllowed().then(setAllowed); }, []);
  const [open, setOpen] = useState(false); const [kind, setKind] = useState(null); const [rush, setRush] = useState(rushNow());
  const [vp, setVp] = useState('off');
  const [flash, setFlash] = useState(null);                                            // V6.1: what was heard
  const [said, setSaid] = useState({ words: '', k: 0 });                                  // V7.0: karaoke captions of what you say
  const show = (text) => setFlash({ text, k: Date.now() });
  // V6.1: tell the Home voice host to step aside while this window listens (one microphone listener at a time)
  useEffect(() => { window.dispatchEvent(new CustomEvent('fishadda:games-state', { detail: open })); }, [open]);
  const [caps, setCaps] = useState(null);
  const [sound, setSoundState] = useState('normal');
  useEffect(() => { const t = setInterval(() => setRush(rushNow()), 60000); return () => clearInterval(t); }, []);
  // V7.1 Grand Prix LIVE: the F1 / superbike race opens in its own full-screen window; Esc, Backspace, Back here or closing it returns to this app (8093)
  const [race, setRace] = useState(null); const raceRef = useRef(null);
  const endRace = () => { const r = raceRef.current; raceRef.current = null; if (r) { r.stop(); closeRace(r.win); } setRace(null); };
  const close = () => { setKind(null); };
  const shut = () => { endRace(); setOpen(false); setKind(null); };
  const startRace = (which) => {
    const res = openRace(which);
    if (res.problem === 'offline') { warn('The live race needs the internet. This PC is offline right now - the other games still work.', 9000, { lang: 'en' }); return; }
    if (res.problem) { warn('The race window was blocked by the browser. Allow pop-ups for this address (port 8093) and press the race button again.', 10000, { lang: 'en' }); return; }
    const stop = watchClosed(res.win, () => { raceRef.current = null; setRace(null); shut(); });
    raceRef.current = { win: res.win, stop }; setRace(res.race);
  };
  const pick = (id) => { if (RACES[id]) startRace(id); else if (isGp(id)) startRace(viewOf(id) === 'bike' ? 'bike' : 'car'); };   // V8.1: only live online races open; the built-in games are not offered any more
  const pickRef = useRef(pick); pickRef.current = pick;
  useEffect(() => () => endRace(), []);
  const hang = () => { shut(); warn('The game stopped answering for 5 seconds, so it was closed. You are back on Surya Fish Adda.', 8000, { lang: 'en' }); };
  const setSound = (v) => { setSoundState(v); try { localStorage.setItem(SOUND_KEY, v); } catch (e) { /* private mode */ } };
  // V6.0: "Games" said on the Home screen opens this window
  useEffect(() => { const on = () => { if (allowedP) allowedP.then((ok) => ok && setOpen(true)); }; window.addEventListener('fishadda:games-open', on); return () => window.removeEventListener('fishadda:games-open', on); }, []);
  // V6.0: the device's sound is read when the window opens; HD is the default where the device can play it
  useEffect(() => {
    if (!open) return;
    const c = caps || soundCaps(); if (!caps) setCaps(c);
    voiceSettings().then((s) => setSoundState(bestLevel(readSound(s && s.hdSound === false ? 'normal' : 'hd'), c)));
  }, [open]);
  // V5.2: Esc leaves the games at once. V6.0: also Backspace / Enter (Return) while a game runs, and the browser's Back (hash change).
  useEffect(() => {
    if (!open) return undefined;
    const keys = (e) => {
      const typing = e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
      if (e.key === 'Escape' || ((kind || raceRef.current) && !typing && (e.key === 'Backspace' || e.key === 'Enter'))) { e.preventDefault(); e.stopPropagation(); shut(); }
    };
    const back = () => shut();
    window.addEventListener('keydown', keys, true); window.addEventListener('hashchange', back); window.addEventListener('popstate', back);
    return () => { window.removeEventListener('keydown', keys, true); window.removeEventListener('hashchange', back); window.removeEventListener('popstate', back); };
  }, [open, kind]);
  // V6.0 voice: while the window is open, a game's name starts it and "Exit" leaves (first clear voice wins)
  const kindRef = useRef(kind); kindRef.current = kind;
  useEffect(() => {
    if (!open || rush || race) return undefined;
    let stop = () => {}, dead = false;
    voiceSettings().then((s) => {
      if (dead || !s || !s.enabled || !s.games) return;
      const lock = createLock(1500);
      stop = startListening((alts) => {
        if (window.speechSynthesis && window.speechSynthesis.speaking) return;            // V6.1: never our own voice
        if (isExit(alts)) { report('games exit', alts[0]); show('Exit'); hostSay(sayExit); shut(); return; }
        if (kindRef.current) return;
        const id = matchGame(alts, VOICE_DEFS);
        if (id && lock.take()) { report('game ' + id, alts[0]); show(shownName(id)); hostSay(sayGame(shownName(id))).then(() => pickRef.current(id)); setTimeout(() => { if (!raceRef.current) pickRef.current(id); }, 2500); }
      }, setVp, 'en-IN', (w) => setSaid({ words: w, k: Date.now() }));                  // V7.0: words light up as you say them
      setTimeout(() => { if (!dead && !kindRef.current) hostSay(GUIDE_GAMES); }, 500);    // V6.1: the spoken guide, once per opening
    });
    return () => { dead = true; stop(); };
  }, [open, rush, race]);
  const hd = caps && bestLevel('hd', caps) === 'hd';
  if (!allowed) return null;                                                             // V7.0: not on the internet
  return (
    <>
      {race && (
        <div className="gm-race-cover" role="dialog" aria-label="Live race is open">
          <div className="gm-race-card">
            <div className="gm-race-ico">{race.icon}</div>
            <h2>{race.title}</h2>
            <p>The live race is open in its own window.</p>
            <button type="button" className="gm-race-back" onClick={shut}>← Back to Surya Fish Adda (Esc)</button>
          </div>
        </div>)}
      <button type="button" className={'gm-btn' + (rush ? ' gm-rest' : ' gm-hot')} onClick={() => setOpen(true)} title="Games">
        <span className="gm-icon" aria-hidden="true">🎮</span> Games
        {!rush && <span className="gm-smoke" aria-hidden="true"><i /><i /><i /></span>}
      </button>
      {open && (
        <div className="gm-modal" role="dialog" aria-label="Games"
          onCopy={(e) => e.preventDefault()} onCut={(e) => e.preventDefault()} onContextMenu={(e) => e.preventDefault()} onDragStart={(e) => e.preventDefault()}>{/* V6.0: nothing in the Games window can be copied, right-clicked or dragged out */}
          <div className="gm-card">
            <button className="gm-exit" onClick={shut} aria-label="Exit games" title="Exit (Esc)">✕ Exit</button>
            {said.words && Date.now() - said.k < 4000 && <div className="gm-karaoke" key={said.k} aria-live="polite">🎤 {said.words.split(' ').slice(-8).map((w, i) => <span key={i} style={{ animationDelay: i * 0.09 + 's' }}>{w}</span>)}</div>}{/* V7.0 karaoke */}
            {rush ? <p className="gm-note">Games rest from 6 to 10 PM while the hotel is busy. Please come back after 10 PM.</p>
              : kind ? <Suspense fallback={null}><Play kind={kind} sound={sound} onExit={close} onHang={hang} /></Suspense>
              : <div className="gm-menu"><h3>Games</h3><p className="gm-note">Pick a race. It opens full screen on a trusted games site. Esc = back to Surya Fish Adda.</p>
                  <div className="gm-voice"><VoiceOrb state={vp} talking={false} onTap={() => hostSay(GUIDE_GAMES)} /><VoiceFlash flash={flash} /></div>{/* V6.1 */}
                  <div className="gm-sound" role="group" aria-label="Game sound">
                    <span>Sound:</span>
                    {['hd', 'normal', 'off'].map((v) => (
                      <button key={v} className={sound === v ? 'on' : ''} disabled={v === 'hd' && !hd} onClick={() => setSound(v)}
                        title={v === 'hd' && !hd ? "This device's sound output is limited - Normal is the best it can play" : ''}>
                        {v === 'hd' ? 'HD' : v === 'normal' ? 'Normal' : 'Off'}
                      </button>))}
                    {/* V6.0: on a PC, Run_All.bat offers the Windows Update sound driver (admin Yes). A phone's sound is updated only by the phone itself. */}
                    {(senseDevice() || {}).handheld && <small className="gm-sound-tip">Phone sound: updated by the phone - Settings &gt; System / Software update.</small>}
                  </div>
                  <h3 className="gm-hell-title gm-gp-title">🏁 Live online races - real 3D, HD engine sound (driver seat)</h3>{/* V8.1 */}
                  <div className="gm-grid gm-hell-grid">{RACE_KEYS.map((k) => <button key={k} className="gm-pick gm-hell gm-gp" onClick={() => startRace(k)}>{RACES[k].icon}{' '}{RACES[k].title}</button>)}</div>
                  <small className="gm-sound-tip">Needs the internet. It opens in a full-screen window; press Esc here, or close that window, to come back to Surya Fish Adda.</small></div>}
          </div>
        </div>
      )}
    </>
  );
}
