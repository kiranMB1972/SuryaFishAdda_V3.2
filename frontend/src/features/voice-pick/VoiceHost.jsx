import React, { useEffect, useRef, useState } from 'react';
import { startListening, voiceSettings, report, canListenHere } from './listener.js';
import { createSwitchLock, acceptDuringSpeech, isEcho } from './bargeIn.js';
import { cleanHeard } from './words.js';          // V7.1: listen while the welcome speaks
import { flashText, guideDue, shouldSaySorry, GUIDE_HOME, sayNotUnderstood } from './host.js';
import { understand } from './brain.js';                                    // V6.1: Hey Surya, world languages, prices, menu, hours, who made you
import { startMicLevel, talkingLevel } from './micLevel.js';                  // V6.1: live voice level
import { api } from '../../lib/api.js';
import { speak, spokenText } from '../../lib/voice.js';
import { LANGS } from '../../lib/i18n.js';
import { useMicState } from '../mic-ready/NoMicSticker.jsx';      // V7.3: no microphone on this PC = no listening, a disabled orb (the sticker is global)
import './voice-host.css';

// Feature: voice-pick, V6.1 "voice host" (owner, Dec 18 2026: "like 8089 - speak what to say, react to what is heard").
// No text hints: the app SPEAKS (Sobhana, the host voice) what you can say, a live mic orb shows it is listening, and what it heard
// pops up as a confetti flash with a spoken reply. Listening pauses while the app itself is speaking (it never hears its own voice).

let lastGuideAt = 0;                                    // once every 3 minutes at most (a hotel PC shows Home all day)
const speakingNow = () => { try { return !!(window.speechSynthesis && window.speechSynthesis.speaking); } catch (e) { return false; } };

/** Sobhana says it (English text; the customer may pick another English voice on the order screen). Resolves true when heard. */
let hostUntil = 0;                                        // V7.1: the host's own guide / answers - never a command while they play (and 0.7 s after);
const hostTalking = () => Date.now() < hostUntil;          // bounded by the text length, so a voice that never reports 'finished' cannot mute the barge-in
export function hostSay(lines) {
  const text = Array.isArray(lines) ? lines.join(' ') : lines;
  try { window.dispatchEvent(new CustomEvent('fishadda:host-said', { detail: text })); } catch (e) { /* old browser */ }   // tests + the live pill
  const mine = hostUntil = Date.now() + String(text).length * 80 + 1200;
  return speak(text, 'en', { interrupt: true }).finally(() => { if (hostUntil === mine) hostUntil = Date.now() + 700; });
}

/** The mic orb: green rings + dancing bars = listening; amber = the app is talking; red = mic blocked; grey = off. Tap = guide again. */
export function VoiceOrb({ state, talking, needTap, onTap, level = 0, noMic = false }) {
  const cls = 'vh-orb ' + (noMic ? 'vh-nomic ' : '') + (state === 'blocked' ? 'vh-blocked' : state === 'on' ? (talking ? 'vh-talk' : 'vh-on') : 'vh-off') + (needTap ? ' vh-tap' : '') + (talkingLevel(level) ? ' vh-hears' : '');
  return (
    <button type="button" className={cls} onClick={noMic ? () => window.dispatchEvent(new Event('fishadda:mic-nudge')) : onTap} aria-disabled={noMic || undefined} aria-label="Voice: say your language, Games or Order" style={{ '--lvl': level.toFixed(2) }}>
      <span className="vh-ring" /><span className="vh-ring vh-r2" /><span className="vh-ring vh-r3" />
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11h-2Z" /></svg>
      <span className="vh-bars" aria-hidden="true"><i /><i /><i /><i /><i /></span>
    </button>
  );
}

/** What was heard, big for 2 seconds, with a little confetti burst. */
export function VoiceFlash({ flash }) {
  if (!flash) return null;
  return (
    <div className={'vh-flash' + (flash.bad ? ' vh-flash-bad' : '')} key={flash.k} aria-live="polite">
      <span className="vh-flash-text"><small>8093 heard</small>{flash.icon || '🎤'} {flash.text}</span>
      {!flash.bad && <span className="vh-confetti" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ '--a': (i * 360) / 14 + 'deg', '--c': ['#ffd76a', '#ff6fa8', '#5fd3ff', '#7cff9a', '#c59bff'][i % 5] }} />)}</span>}
    </div>
  );
}

/** Home screen voice host. onCommand({type, code}, said) does the work (Home.jsx). */
export default function VoiceHost({ onCommand }) {
  const [state, setState] = useState('off');
  const [talking, setTalking] = useState(false);
  const [needTap, setNeedTap] = useState(false);
  const [flash, setFlash] = useState(null);
  const [gamesOpen0, setGamesOpen] = useState(false);
  const [recOn, setRecOn] = useState(false);                               // V7.1: a screen recording is running: the voice host rests (no guide, no listening, no pill)
  const gamesOpen = gamesOpen0 || recOn;
  const [restart, setRestart] = useState(0);
  const noMic = useMicState() === 'none';                                 // V7.3
  const [level, setLevel] = useState(0);                                     // V6.1: live microphone loudness
  const [interim, setInterim] = useState('');                                 // V6.1: the words as they are being heard
  const ctxRef = useRef({ menu: [], openNow: true, opens: '06:00', closes: '22:00' });
  useEffect(() => {                                                          // V6.1: what the host may answer about (menu + hours)
    api('/api/menu?lang=en').then((m) => { ctxRef.current.menu = (m || []).map((x) => ({ nameEn: x.nameEn || x.name, price: x.price })); }).catch(() => {});
    api('/api/info').then((i) => { if (i) Object.assign(ctxRef.current, { openNow: i.openNow, opens: i.opens, closes: i.closes }); }).catch(() => {});
  }, []);
  useEffect(() => (state === 'on' ? startMicLevel(setLevel) : undefined), [state]);
  const cmdRef = useRef(onCommand); cmdRef.current = onCommand;
  const quietUntil = useRef(0), lastSorry = useRef(0);

  const show = (text, bad, icon) => { setInterim(''); setFlash({ text, bad, icon, k: Date.now() }); setTimeout(() => setFlash((f) => (f && Date.now() - f.k >= 2100 ? null : f)), 2200); };

  // the app talking? (listening ignores everything heard meanwhile, and 0.7 s after)
  useEffect(() => {
    let was = false;
    const t = setInterval(() => { const now = speakingNow(); if (was && !now) quietUntil.current = Date.now() + 700; was = now; setTalking(now); }, 300);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { const on = (e) => setRecOn(!!e.detail); window.addEventListener('fishadda:recording', on); return () => window.removeEventListener('fishadda:recording', on); }, []);
  useEffect(() => { const on = (e) => setGamesOpen(!!(e.detail)); window.addEventListener('fishadda:games-state', on); return () => window.removeEventListener('fishadda:games-state', on); }, []);

  // listening (stops while the Games window has its own listener)
  useEffect(() => {
    if (gamesOpen || noMic) { setState('off'); return undefined; }          // V7.3: no microphone = nothing to listen with
    let stop = () => {}, dead = false;
    voiceSettings().then((s) => {
      if (dead || !s || !s.enabled || !s.listenNow || !canListenHere()) return;
      const lock = createSwitchLock((s.lockSeconds || 8) * 1000, 1200);   // V7.1: the same language once; another one after 1.2 s
      stop = startListening((alts) => {
        if (alts[0] && alts[0].trim().split(/\s+/).length >= 3 && isEcho(alts[0], spokenText())) return;   // V7.1: the app's own spoken message heard back ("choose entire screen and tick ...")
        const r = understand(alts, { ...ctxRef.current, hour: new Date().getHours() });    // V6.1 brain
        // V7.1: while the app speaks it keeps listening. The host's own guide/answers are never commands; during the WELCOME a short,
        // clear command (language, Order, Games, Stop) that is not an echo of the spoken text cuts in at once. Old line: any speech = ignore.
        if (speakingNow() || Date.now() < quietUntil.current) {
          const why = hostTalking() ? 'host-talking' : !acceptDuringSpeech(alts, spokenText(), r && r.cmd) ? 'not-a-clear-command' : '';
          if (why) { try { window.dispatchEvent(new CustomEvent('fishadda:voice-skip', { detail: why + ' | ' + alts[0] + ' | ' + JSON.stringify(r && r.cmd) + ' | ' + spokenText().slice(0, 60) })); } catch (e) { /* tests only */ } return; }
        }
        if (r && r.say) { show(r.flash, false, r.icon); report('answer ' + r.flash, alts[0]); hostSay(r.say); return; }
        const cmd = r && r.cmd;
        if (cmd) {
          if (cmd.type === 'lang' && !lock.take(cmd.code)) return;                                 // first clear voice wins
          const l = cmd.type === 'lang' ? LANGS.find((x) => x.code === cmd.code) : null;
          show(flashText(cmd, alts[0], l && l.english));
          report(cmd.type + (cmd.code ? ' ' + cmd.code : ''), alts[0]);
          cmdRef.current && cmdRef.current(cmd, alts[0]);
        } else if (shouldSaySorry(alts[0], lastSorry.current, Date.now())) {
          lastSorry.current = Date.now(); show(flashText(null, alts[0]), true); hostSay(sayNotUnderstood);
        }
      }, setState, 'en-IN', (words) => { if (!speakingNow() && !(words.trim().split(/\s+/).length >= 3 && isEcho(words, spokenText()))) setInterim(cleanHeard(words)); });
    });
    return () => { dead = true; stop(); };
  }, [gamesOpen, restart, noMic]);

  // the spoken guide: when Home is quiet (after any welcome), at most every 3 minutes; if Edge wants a tap first, the orb bounces
  useEffect(() => {
    if (gamesOpen) return undefined;
    let dead = false, tries = 0;
    const tap = () => { setNeedTap(false); lastGuideAt = Date.now(); hostSay(GUIDE_HOME); };
    const t = setInterval(() => {
      if (dead || state !== 'on' || !guideDue(lastGuideAt, Date.now())) return;
      if (speakingNow()) { tries = 0; return; }
      if (++tries < 5) return;                                                               // 1.5 s of quiet first
      lastGuideAt = Date.now();
      const began = Date.now();
      hostSay(GUIDE_HOME).then((ok) => { if (!dead && !ok && Date.now() - began < 1500) { setNeedTap(true); window.addEventListener('pointerdown', tap, { once: true }); } });
    }, 300);
    return () => { dead = true; clearInterval(t); window.removeEventListener('pointerdown', tap); };
  }, [state, gamesOpen]);

  const onTap = () => { setNeedTap(false); lastGuideAt = Date.now(); hostSay(GUIDE_HOME); if (state !== 'on') setRestart((n) => n + 1); };
  return (
    <span className="vh-wrap">
      <VoiceOrb state={state} talking={talking} needTap={needTap} onTap={onTap} level={level} noMic={noMic} />
      <VoicePill state={state} talking={talking} level={level} interim={interim} />
      <VoiceFlash flash={flash} />
    </span>
  );
}

/** V6.1: the live pill beside the orb - "8093 is listening", "8093 hears you: <words so far>", "8093 is speaking". */
export function VoicePill({ state, talking, level, interim }) {
  if (state !== 'on' && state !== 'offline' && state !== 'reconnecting' && state !== 'blocked') return null;
  const text = state === 'blocked' ? 'Microphone is blocked - tap the mic'
    : state === 'offline' ? 'Voice needs the internet'
    : state === 'reconnecting' ? 'Reconnecting voice…'
    : talking ? '8093 is speaking'
    : interim ? '8093 hears: ' + interim.slice(-38)
    : talkingLevel(level) ? '8093 hears you…'
    : '8093 is listening!';
  return <span className={'vh-pill' + (talking ? ' vh-pill-talk' : '') + (interim || talkingLevel(level) ? ' vh-pill-hear' : '') + (state !== 'on' ? ' vh-pill-off' : '')} aria-live="polite">{text}</span>;
}
