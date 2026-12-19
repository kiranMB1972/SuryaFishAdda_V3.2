import React, { useEffect, useRef, useState } from 'react';
import { LANGS, t, WELCOME_LINES, langInfo, langHint } from '../lib/i18n.js';
import { speak, welcomeVoice, hasSpeech, stopSpeaking, phoneVoiceOk } from '../lib/voice.js';   // V4: + phoneVoiceOk
import { isMuted, sharedMute } from '../features/narration-mute/state.js';
import { api } from '../lib/api.js';
import { info as note, warn } from '../lib/notify.js';
import { go } from '../App.jsx';
// V2.0 features (each lives in its own folder under features/)
import { useLangLaunch } from '../features/lang-launch/LangLaunch.jsx';      // V2.1
import TypedLine from '../features/typewriter/TypedLine.jsx';                  // V2.1
import { glideIntoView, glideTo } from '../features/glide-scroll/glide.js';        // V2.1 (+ glideTo V2.2)
import { AFTER_WELCOME_MS, glideMs } from '../features/to-top/logic.js';            // V2.2
import { installDoubleEsc } from '../features/esc-twice/doubleEsc.js';
import { isStopGesture, speakerAction } from '../features/welcome-control/welcomeControl.js';
import '../features/welcome-control/welcome-control.css';
import IntlPick from '../features/intl-pick/IntlPick.jsx';                   // V2.4: International drop-down beside the heading
import { comeBackKey } from '../features/clock-compass/clockText.js';        // V2.4: closed-hours message
import { switchLine } from '../features/voice-pick/bargeIn.js';                                    // V7.1: Sobhana narrates every switch
import VoiceHost, { hostSay } from '../features/voice-pick/VoiceHost.jsx';                        // V6.1: the voice host (Sobhana speaks, listens, answers)
import { SAY_INTL, SAY_ORDER, GUIDE_HOME } from '../features/voice-pick/host.js';                   // V6.1

/**
 * First screen. Browsers (Edge included) allow sound only after the first tap, so the welcome starts on "Tap to start".
 * V1.2: the welcome is in the CHOSEN language (the admin's own words, or the default), shown line by line as it is spoken:
 * Sobhana for English and Malayalam, the language's own soft female voice for the others.
 */
// V2.2 run-log
const ui = (k, a, d, ms) => { try { window.dispatchEvent(new CustomEvent('fishadda:log', { detail: { k, a, d, ms } })); } catch (e) { /* logging never breaks the page */ } };   // V2.2 run-log

export default function Home({ info, lang, setLang }) {
  const [lines, setLines] = useState(WELCOME_LINES);
  const [shown, setShown] = useState(0);
  const [started, setStarted] = useState(false);
  const mute = sharedMute();
  const [muted, setMuted] = useState(mute.isMuted());      // V2.3: the one narration switch
  useEffect(() => mute.subscribe((m) => setMuted(m)), []);
  const [playing, setPlaying] = useState(false);      // V2.0: is the welcome being read now?
  const run = useRef(0);
  const rtl = langInfo(lang).rtl;
  const launch = useLangLaunch();                  // V2.1: the language name floats out of the tapped button
  const pendingStart = useRef(false);              // V2.1: a language was tapped before "Tap to start": start as soon as its welcome words are here
  const olRef = useRef(null);
  const switchNote = useRef('');                    // V7.1: the English name of the language just chosen (voice or tap): Sobhana says it first
  const noteSwitch = (code) => { const l = LANGS.find((x) => x.code === code); switchNote.current = l && code !== lang ? l.english : ''; };

  useEffect(() => {
    let live = true;
    // V2.1: always a NEW array, so the replay effect below fires on every language change (and the pending auto-start works)
    const done = (ls) => { if (!live) return; setLines(ls); if (pendingStart.current) { pendingStart.current = false; setStarted(true); } };
    api('/api/welcome?lang=' + lang).then((w) => done(w && w.lines && w.lines.length ? w.lines.slice() : WELCOME_LINES.slice()))
      .catch(() => done(WELCOME_LINES.slice()));
    return () => { live = false; };
  }, [lang]);

  // a language switch while the welcome plays: stop it and play it again in the new language
  useEffect(() => {
    if (!started) return;
    stopSpeaking();
    play();
  }, [lines]);

  // V2.0: stop the welcome at once (double-click on the selected language, the speaker icon, Esc twice, Order now)
  const stopWelcome = () => { run.current++; stopSpeaking(); setPlaying(false); setShown(lines.length); };
  const stopRef = useRef(stopWelcome);
  stopRef.current = stopWelcome;
  useEffect(() => installDoubleEsc(() => stopRef.current()), []);
  useEffect(() => () => { run.current++; stopSpeaking(); }, []);

  const play = async () => {
    const mine = ++run.current;
    setShown(0);
    const note = switchNote.current; switchNote.current = '';
    if (!hasSpeech()) { setShown(lines.length); return; }
    setPlaying(true);
    // V7.1: "Switching to Tamil." (Sobhana, English), then the welcome.
    // V7.3: time-boxed. A voice that never starts (the owner's PC: online voices 'synthesis-failed') held the whole welcome - no text, no sound, no Tap button -
    // for 15 s per tap. Now the note gets 2.2 s at most; the welcome text and its own voice follow at once.
    // V8.2 (owner, Dec 19 2026): every tap played Sobhana's Malayalam-sounding "Switching to X." for a second and the welcome then waited 3-5 s. The welcome in the
    // chosen language IS the confirmation, so it now starts at once (the spoken note is not played any more; the old line is kept below for reference).
    // if (note && !isMuted()) { await Promise.race([speak(switchLine(note), 'en', { interrupt: true }), new Promise((r) => setTimeout(r, 2200))]); if (mine !== run.current) return; }
    void note;
    const v = await welcomeVoice(lang);
    if (mine !== run.current) return;
    ui('i', 'welcome-start', lang + ', voice ' + (v ? v.name : 'none (text only)'));          // V2.2 run-log
    // V4: a phone speaks with its own voice engine even when Edge / Chrome lists no voice (V3.2 showed "on this PC" and stayed silent). Old line:
    // if (!v) warn('No voice for this language on this PC yet - the welcome is shown as text. Connect to the internet once in Edge.', null, { lang: 'en' });
    const phone = !v && phoneVoiceOk(lang);
    if (!v && !phone) warn('No voice for this language on this PC yet - the welcome is shown as text. Connect to the internet once in Edge.', null, { lang: 'en' });
    for (let i = 0; i < lines.length; i++) {
      if (mine !== run.current) return;
      setShown(i + 1);
      if ((v || phone) && !isMuted()) {
        const said = await speak(lines[i], lang, { voice: v || undefined });   // V4: was  if (v && !isMuted())       // V2.2: muted -> text only, with a reading pause
        if (said === false && mine === run.current) await new Promise((r) => setTimeout(r, 900));   // V7.3: a voice that could not speak: the line still stays long enough to read
      } else await new Promise((r) => setTimeout(r, 700));
    }
    if (mine === run.current) {
      setPlaying(false);
      ui('i', 'welcome-end', lang);                                                          // V2.2 run-log
      // V2.2: the welcome is finished: after a short rest the page glides back to the top, slowly
      await new Promise((r) => setTimeout(r, AFTER_WELCOME_MS));
      if (mine === run.current) glideTo(0, glideMs(window.scrollY || 0));
    }
  };

  const start = () => { if (started) return; setStarted(true); play(); };
  // V7.3 (owner): "Tap to start" is ALWAYS there on Home (it used to vanish after the first language tap, and the intro was then never heard when the voice
  // had not started). A tap starts the welcome, or plays it again; if the narration was paused (speaker button) the tap un-pauses it.
  const tapIntro = () => { if (muted) mute.set(false, 'tap-to-start'); if (!started) start(); else { stopSpeaking(); play(); } };
  // V7.3: the first tap / key anywhere on an empty part of Home also starts the intro (browsers allow sound only after a gesture; buttons do their own job)
  const startedRef = useRef(false); startedRef.current = started;
  const startRef = useRef(start); startRef.current = start;
  useEffect(() => {
    const first = (e) => {
      if (startedRef.current) return;
      const t = e && e.target; if (t && t.closest && t.closest('button, a, input, select, textarea, label, [role="dialog"]')) return;
      startRef.current();
    };
    window.addEventListener('pointerdown', first, true); window.addEventListener('keydown', first, true);
    return () => { window.removeEventListener('pointerdown', first, true); window.removeEventListener('keydown', first, true); };
  }, []);

  // V2.2: the Spanish / French narration links in the header (the first screen's board does not list them)
  const intlRef = useRef(null);
  intlRef.current = (code) => {
    if (code === lang) { if (!started) start(); else play(); return; }
    if (!started) pendingStart.current = true;
    noteSwitch(code); setLang(code);
  };
  // V6.1 voice host (features/voice-pick/VoiceHost.jsx): Home ALWAYS listens - before AND after the welcome (V6.0 listened only before
  // the welcome started, so on a PC where the welcome had already begun nothing was heard and no hint was given). It speaks the guide
  // (Sobhana), shows a live mic orb, flashes what it heard with confetti, and answers. No text notices.
  // Old V6.0 block (listening only until "started"; a text note on a pick) is replaced by this one.
  const voicePickRef = useRef(null);
  voicePickRef.current = (code, said) => {
    const btn = document.querySelector('.lang-grid [lang="' + code + '"]');
    if (btn) launch.fire(btn, btn.textContent);
    if (LANGS.find((l) => l.code === code && l.intl)) { intlRef.current(code); return; }
    if (code === lang) { if (!started) start(); else play(); return; }          // the same language again = hear the welcome again
    if (!started) pendingStart.current = true;
    noteSwitch(code); setLang(code);
  };
  const onVoice = (cmd, said) => {
    if (cmd.type === 'lang') { if (playing && cmd.code === lang) return; voicePickRef.current(cmd.code, said); return; }   // V7.1: the same language while it plays = leave it   // the welcome in that language IS the spoken answer
    if (cmd.type === 'games') { window.dispatchEvent(new CustomEvent('fishadda:games-open')); return; }   // the Games window speaks its own guide
    if (cmd.type === 'intl') { hostSay(SAY_INTL); return; }
    if (cmd.type === 'order') { stopWelcome(); hostSay(SAY_ORDER); go('/order'); return; }
    if (cmd.type === 'help') { stopWelcome(); hostSay(GUIDE_HOME); return; }
    if (cmd.type === 'quiet') { stopWelcome(); stopSpeaking(); }
  };

  useEffect(() => {
    const on = (e) => { if (e.detail && e.detail.code && intlRef.current) intlRef.current(e.detail.code); };
    window.addEventListener('fishadda:intl', on);
    return () => window.removeEventListener('fishadda:intl', on);
  }, []);

  const open = info ? info.openNow : true;
  // V2.1: a tap on a language button also starts the welcome (with confetti and the floating gold name)
  const pick = (e, l) => {
    launch.fire(e.currentTarget, l.label);
    if (l.code === lang) { if (!started) start(); return; }
    if (!started) pendingStart.current = true;
    noteSwitch(l.code); setLang(l.code);
  };
  // V2.1: the welcome text glides up by itself so nobody has to use the scrollbar (every 12th typed character, and at the start of a line)
  const follow = (n) => { if (n === 1 || n % 12 === 0) glideIntoView(olRef.current && olRef.current.lastElementChild, 700); };
  const address = info ? info.address : 'Kollegala, Chamarajanagara District, Karnataka';
  return (
    <section className="home" dir={rtl ? 'rtl' : 'ltr'}>
      <div className="home-hero">
        <h1 className="home-title t3d" data-text="Surya Fish Adda"><span>Surya Fish Adda</span></h1>
        <p className="home-address t3d" data-text={address}><span>{address}</span></p>
        <p className={open ? 'hours hours-open' : 'hours hours-closed'}>
          {open ? 'Open now, 6 AM to 10 PM' : t(lang, 'closed')}
        </p>
        {/* V3.0: the compass + clock + radio switch moved to the top header, beside Home (features/header-clock) */}
        {started && (
          <ol className="welcome" aria-live="polite" lang={lang} ref={olRef}>
            {lines.slice(0, shown).map((l, i) => (
              <li key={lang + i} className={i === 0 ? 'welcome-first' : ''}>
                <TypedLine text={l} instant={!playing || i < shown - 1} onProgress={follow} />
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="home-side">
        {(
          <button className="start start-mini" onClick={tapIntro}>
            <span className="start-fish" aria-hidden="true">
              <svg viewBox="0 0 120 60" width="96" height="48"><path d="M8 30 C 30 2, 78 2, 96 30 C 78 58, 30 58, 8 30 Z M96 30 L 116 12 L 112 30 L 116 48 Z" fill="currentColor" /><circle cx="28" cy="26" r="4" fill="#2c0a4d" /></svg>
            </span>
            <span className="start-text">{t(lang, 'tapToStart')}</span>
          </button>
        )}
        <div className="home-lang">
          <div className="home-lang-head">
            <h2>{t(lang, 'chooseLanguage')}</h2>
            <IntlPick lang={lang} label={t(lang, 'intlPick')} onFly={launch.fire} />
            <VoiceHost onCommand={onVoice} />{/* V6.1: mic orb - say your language, Games, Order ... */}
            {started && (
              <button className={'welcome-speaker' + (muted ? ' is-muted' : '')} aria-pressed={muted}
                onClick={() => { if (muted) { mute.set(false, 'welcome-button'); play(); } else { mute.set(true, 'welcome-button'); stopWelcome(); } }}   // V2.3: the ONE mute / unmute button of all narration
                title={muted ? t(lang, 'unmute') : t(lang, 'mute')} aria-label={muted ? t(lang, 'unmute') : t(lang, 'mute')}>
                <svg viewBox="0 0 24 24" aria-hidden="true">{!muted
                  ? <path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3Zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4Z" />
                  : <path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3Zm13 0-1.4 1.4L16.2 12l-1.6 1.6L16 15l1.6-1.6L19.2 15l1.4-1.4L19 12l1.6-1.6L19.2 9l-1.6 1.6L16 9Z" />}</svg>
              </button>
            )}
          </div>
          <div className="lang-grid" dir="ltr">
            {LANGS.filter((l) => !l.intl).map((l) => (
              <button key={l.code} className={l.code === lang ? 'lang on' : 'lang'} onClick={(e) => pick(e, l)} onDoubleClick={() => { if (isStopGesture(l.code, lang)) stopWelcome(); }} title={langHint(l.code)} data-hint={langHint(l.code)} aria-label={l.label + ' - ' + langHint(l.code)} lang={l.code} dir={l.rtl ? 'rtl' : 'ltr'}>
                {l.label}
              </button>
            ))}
          </div>
          {/* V2.4: closed (before 6 AM / after 10 PM): "Order now" is locked and a flashing message says when to come back (a tap on it speaks it) */}
          {open ? <button className="cta" onClick={() => { stopWelcome(); go('/order'); }}>{t(lang, 'orderNow')}</button> : (
            <div className="closed-lock" onClick={() => warn(t(lang, comeBackKey(new Date().getHours())))}>
              <button className="cta" disabled aria-disabled="true">{t(lang, 'orderNow')}</button>
              <p className="closed-flash" role="status" lang={lang}>{t(lang, comeBackKey(new Date().getHours()))}</p>
            </div>
          )}
        </div>
      </div>
      {launch.node}
    </section>
  );
}
