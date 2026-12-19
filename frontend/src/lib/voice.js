// Microsoft Edge voices (free "Online (Natural)" voices) for speaking, and Edge speech recognition for listening.
// V1.3 voice rules (learned from the V5_4_4 school project, js/voice-gender.js, js/coastal-langs.js, js/v5331-english-accent.js):
//   * a voice may speak a language only when its OWN language matches (never Malayalam for English / Arabic / Urdu / Persian text);
//   * English: only an Indian English female voice (Neerja) or the Philippine female voice (Rosa) - chosen in the header, remembered;
//   * Arabic and Persian: their own Edge voice when this PC has one, otherwise the Urdu (India) voice (Gul) - Indian accent, never silence;
//   * Tulu and Konkani are written in Kannada letters and read by the Kannada voice; Hindi by Swara;
//   * female first (Latin AND native-script names, as Edge shows them on a PC whose language is Kannada / Tamil / Malayalam ...);
//   * Natural voices first, an installed offline Windows voice at once when no Natural voice is ready - the app never waits for a download.
// ES5-friendly code paths: works on old Edge; when a feature is missing the app simply carries on with text.

const PREFERRED = {
  kn: ['Sapna', 'ಸಪ್ನಾ', 'ಸಪ್ನ'],
  ta: ['Pallavi', 'பல்லவி', 'Saranya', 'Venba', 'Kani'],
  te: ['Shruti', 'శ్రుతి', 'శ్రుతీ'],
  ml: ['Sobhana', 'ശോഭന'],
  hi: ['Swara', 'स्वरा', 'Kalpana', 'कल्पना'],
  ur: ['Gul', 'گل', 'Uzma'],
  ar: ['Zariyah', 'Salma', 'Fatima', 'Amal', 'Layla', 'Noura', 'Rana', 'Sana'],
  fa: ['Dilara', 'Shamma'],
  en: ['Neerja', 'Heera'],
  es: ['Elvira', 'Ximena', 'Dalia', 'Paloma', 'Larissa'],
  fr: ['Denise', 'Eloise', 'Vivienne', 'Brigitte', 'Coralie'],
  it: ['Elsa', 'Isabella', 'Fiamma', 'Palmira', 'Pierina'],          // V2.4: Italy voices (soft, poetic)
  pt: ['Francisca', 'Thalita', 'Brenda', 'Leila', 'Yara'],           // V2.4: Brazil voices (the soft, musical Portuguese)
};
// male voices by name (Latin and native script) - never chosen while a female voice of the language exists
const MALE = /(gagan|ಗಗನ್|valluvar|வள்ளுவர்|mohan|మోహన్|midhun|മിധുൻ|madhur|मधुर|hemant|हेमंत|manohar|मनोहर|prabhat|ravi|रवि|salman|سلمان|asad|farid|hamed|shakir|hamdan|bassel|taim|fahed|rami|moaz|alvaro|henri|james|angelo|guy|jorge|claude|diego|giuseppe|benigno|calimero|cataldo|gianni|lisandro|rinaldo|antonio|donato|fabio|humberto|julio|nicolau|valerio)/i;   // V2.4: + Italian / Brazilian men
const LOCALE = { kn: 'kn-IN', ta: 'ta-IN', te: 'te-IN', ml: 'ml-IN', hi: 'hi-IN', ur: 'ur-IN', ar: 'ar-SA', fa: 'fa-IR', tcy: 'kn-IN', kok: 'kn-IN', sa: 'hi-IN', en: 'en-IN', es: 'es-ES', fr: 'fr-FR', it: 'it-IT', pt: 'pt-BR' };
// which voice LANGUAGES may read a language, best first
const CHAIN = { ar: ['ur'], fa: ['fa', 'ur'], tcy: ['kn'], kok: ['kn'], sa: ['hi'] };
const chain = (lang) => CHAIN[lang] || [lang];

export const HD_PITCH = 1.06;
export const HD_RATE = 0.9;
// V6.1 (owner, Dec 18 2026): Sobhana is the HOST voice - deeper, slower, warm and pleasant (V1.2-V6.0: pitch 1.0, rate 0.92)
const SOBHANA_PITCH = 0.86;
const SOBHANA_RATE = 0.88;
// V6.1: Kannada gets Sobhana's deeper, calmer tuning too (Sobhana herself cannot read Kannada script - Edge's Malayalam voice reads
// Malayalam and English only - so Kannada / Tulu / Konkani use the Kannada female voice, Sapna, tuned the Sobhana way)
const KN_PITCH = 0.9;
const KN_RATE = 0.88;
const KN_LIKE = { kn: 1, tcy: 1, kok: 1 };
const PH_PITCH = 1.03;
const PH_RATE = 0.88;
const isSobhana = (v) => !!v && /sobhana|ശോഭന/i.test(v.name);
const vlang = (v) => String((v && v.lang) || '').replace('_', '-').toLowerCase();
const vbase = (v) => vlang(v).split('-')[0];

// English accent (header select): 'sobhana' = V6.1 DEFAULT, the host voice Sobhana reading English; 'south' = Indian English female
// (Neerja), 'ph' = Philippine female (Rosa). A new storage key, so the old saved 'south' of V2-V6.0 does not hide the new default;
// the customer can still change it on the order screen.
const ACC_KEY = 'fishadda.enAccent.v61';
const ACCENTS = ['sobhana', 'south', 'ph'];
let enAccent = 'sobhana';
try { const a = localStorage.getItem(ACC_KEY); if (ACCENTS.indexOf(a) >= 0) enAccent = a; } catch (e) { /* private mode */ }
export const getEnAccent = () => enAccent;
export function setEnAccent(m) { enAccent = ACCENTS.indexOf(m) >= 0 ? m : 'sobhana'; try { localStorage.setItem(ACC_KEY, enAccent); } catch (e) { /* ignore */ } }

/** May this voice speak this language? Its own language tag must match (Urdu voice may read Arabic / Persian; Kannada voice Tulu / Konkani). */
export function voiceFits(v, lang) {
  if (!v) return false;
  if (lang === 'en') return /^en-(in|ph)$/.test(vlang(v)) || (enAccent === 'sobhana' && isSobhana(v));   // Indian or Philippine English only - never US / UK; V6.1: + Sobhana, the host voice (default, can be changed)
  if (lang === 'es') return vlang(v) === 'es-es';                      // V2.2: the ORIGINAL Spain accent only (Elvira, Ximena) - never Mexican, Argentine or US Spanish
  if (lang === 'fr') return vlang(v) === 'fr-fr';                      // V2.2: the ORIGINAL France accent only (Denise, Eloise) - never Canadian, Belgian or Swiss French
  if (lang === 'it') return vlang(v) === 'it-it';                      // V2.4: Italy only (Elsa, Isabella) - never Swiss Italian
  if (lang === 'pt') return vlang(v) === 'pt-br';                      // V2.4: Brazil only (Francisca, Thalita) - the soft, musical Portuguese
  if (!/-in$/.test(vlang(v))) return false;                            // house rule: Indian accents only - Spanish and French are the only foreign voices
  return chain(lang).indexOf(vbase(v)) >= 0;
}

let generation = 0;   // bumps on every interrupt / stop so queued sentences of an old message are dropped
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
let waited = false;

export function hasSpeech() { return !!synth && typeof window.SpeechSynthesisUtterance === 'function'; }
export function hasListening() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
// V4 (Dec 15 2026): Edge on a phone says "EdgA/" (Android) or "EdgiOS/" (iPhone), not "Edg/" - V3.2 took phone Edge for "not Edge". Old line:
// export function isEdge() { return /Edg\/|Edge\//.test(navigator.userAgent); }
export function isEdge() { return /Edg\/|Edge\/|EdgA\/|EdgiOS\//.test(navigator.userAgent); }
/** V4: a phone or tablet (Android / iPhone / iPad). Its voices come from the phone's own text-to-speech, not from Edge's PC voice list. */
export function isPhone() {
  try {
    if (navigator.userAgentData && navigator.userAgentData.mobile) return true;
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  } catch (e) { return false; }
}
/** V4: 'phone' or 'PC' - for messages ("No Tamil voice on this phone ..."). */
export function deviceWord() { return isPhone() ? 'phone' : 'PC'; }
/** V4: on a phone an empty / foreign voice list is normal (Edge for Android lists none). The phone's own speech engine still speaks
 *  when the utterance only names the language (kn-IN, ta-IN, en-IN ...) - so a phone is never silent just because the list is empty. */
export function phoneVoiceOk(lang) { return isPhone() && hasSpeech() && !!LOCALE[lang || 'en']; }
let troubleHandler = null;
/** V4: App sets this - called once per language when the phone's speech engine could not speak it (voice data not installed). */
export function setVoiceTroubleHandler(fn) { troubleHandler = fn; }

const natural = (v) => /natural|online/i.test((v && v.name) || '');

/** Installed voices now. Edge lists its offline voices at once and the Natural ones a moment later: wait at most 1.5 s, once - never longer, never again. */
async function loadVoices() {
  if (!hasSpeech()) return [];
  let list = synth.getVoices() || [];
  if (list.some(natural) || waited) return list;
  if (isPhone() && !list.length) { waited = true; return list; }   // V4: a phone's Edge / Chrome often lists no voices at all - do not make the welcome wait 3 s for them
  waited = true;
  await new Promise((resolve) => {
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    if (synth.addEventListener) synth.addEventListener('voiceschanged', finish); else synth.onvoiceschanged = finish;
    setTimeout(finish, list.length ? 1500 : 3000);
  });
  return synth.getVoices() || [];
}

function rank(list, lang) {
  const pref = PREFERRED[lang] || [];
  const prefIdx = (v) => { const i = pref.findIndex((a) => v.name.indexOf(a) >= 0); return i < 0 ? 99 : i; };
  const indic = (v) => (/indic/i.test(v.name) ? 1 : 0);          // "Neerja Indic" is a multi-language variant: only after the ordinary voices
  return list.slice().sort((a, b) => (MALE.test(a.name) ? 1 : 0) - (MALE.test(b.name) ? 1 : 0) || indic(a) - indic(b)
    || (natural(a) ? 0 : 1) - (natural(b) ? 0 : 1) || prefIdx(a) - prefIdx(b));
}

/** A voice by name (Latin or native-script spelling); null when this PC does not have it. */
export async function pickNamed(aliases) {
  const voices = await loadVoices();
  const hits = voices.filter((v) => aliases.some((a) => v.name.indexOf(a) >= 0));
  return hits.length ? hits.sort((a, b) => (natural(a) ? 0 : 1) - (natural(b) ? 0 : 1))[0] : null;
}

/** The best voice for a language: female, Natural first, the voice's own language only; the offline Windows voice when no Natural one is ready. */
export async function pickVoice(lang) {
  const voices = await loadVoices();
  if (lang === 'en') {
    if (enAccent === 'sobhana') { const sob = voices.filter(isSobhana); if (sob.length) return rank(sob, 'ml')[0]; }   // V6.1: the host voice
    const want = enAccent === 'ph' ? ['en-ph', 'en-in'] : ['en-in'];
    for (const w of want) {
      const list = voices.filter((v) => vlang(v) === w);
      if (list.length) return rank(list, 'en')[0];
    }
    return null;
  }
  for (const c of chain(lang)) {
    const list = voices.filter((v) => vbase(v) === c && voiceFits(v, lang));
    if (list.length) return rank(list, c)[0];
  }
  return null;
}

/** Welcome voice of the CHOSEN language: its own soft female voice (Sobhana only for Malayalam). English: Neerja / Rosa. */
export async function welcomeVoice(lang) { return pickVoice(lang || 'en'); }

/** Voice of messages, warnings and corrections: the language's own voice. */
export async function noticeVoice(lang) { return pickVoice(lang); }

// ---- speaking: the school project's EdgeSpeech engine (vendor/speech.js, same file as V5_4_4) ------------------------------------
// It has what the plain Web Speech API lacks: a start watchdog (an online voice that never starts is kicked once, then the NEXT voice
// of the language takes over - never silence), a pause after cancel(), a restart after an outside cancel(), sentence pieces and calm pauses.
import { soundSignal } from '../features/sound-conductor/signal.js';   // V2.4: tells the devotional radio when a voice / the mic is on
import './../vendor/speech.js';
import { isMuted, setStopAction } from '../features/narration-mute/state.js';   // V2.2 hook-up
import { sayAs } from '../features/pronounce/pronounce.js';                     // V3.0 hook-up: Kollegala said the local way
const engine = (typeof window !== 'undefined' && window.EdgeSpeech && hasSpeech()) ? window.EdgeSpeech.create({}) : null;
let pending = null;                  // resolver of the speech now playing (resolved false when something newer replaces it)
let fallbackHandler = null;
/** App sets this: called when a voice could not start and another one took over (shown in the top-right panel). */
export function setVoiceFallbackHandler(fn) { fallbackHandler = fn; }

/** All voices that may read this language, best first: the queue the engine walks when a voice does not start. */
export async function voiceQueue(lang) {
  const voices = await loadVoices();
  const out = [];
  const add = (list, base) => rank(list, base).forEach((v) => { if (out.indexOf(v) < 0) out.push(v); });
  if (lang === 'en') {
    const south = voices.filter((v) => vlang(v) === 'en-in'), ph = voices.filter((v) => vlang(v) === 'en-ph');
    if (enAccent === 'sobhana') add(voices.filter(isSobhana), 'ml');            // V6.1: Sobhana first; Neerja / Rosa take over if she cannot start
    if (enAccent === 'ph') { add(ph, 'en'); add(south, 'en'); } else { add(south, 'en'); add(ph, 'en'); }
  } else {
    chain(lang).forEach((c) => add(voices.filter((v) => vbase(v) === c && voiceFits(v, lang)), c));
  }
  // an "Indic" multi-language variant goes after the ordinary voices of the same name
  return out.sort((a, b) => (/indic/i.test(a.name) ? 1 : 0) - (/indic/i.test(b.name) ? 1 : 0)).filter((v, i, all) => all.indexOf(v) === i);
}

function finishPending(ok) { if (pending) { const r = pending; pending = null; r(ok); } }

let spokenLast = '', spokenPrev = '', spokenAt = 0;
/** V7.1: what the voice is saying now (+ the text before it for 2 s): the listener drops an echo of exactly this, nothing older. */
export const spokenText = () => (Date.now() - spokenAt < 6000 ? spokenLast : '') + (Date.now() - spokenAt < 2000 ? ' ' + spokenPrev : '');

/** Speak and resolve when finished (false when interrupted or no voice). opts.voice = a voice from welcomeVoice / noticeVoice. */
export async function speak(text, lang, opts = {}) {
  if (!engine || !text) return false;
  spokenPrev = spokenLast; spokenLast = String(text); spokenAt = Date.now();   // V7.1: for the barge-in echo check
  if (isMuted()) return false;                                // V2.2: narration muted by the customer - text stays on screen
  if (opts.interrupt) { generation++; finishPending(false); }
  const mine = generation;
  const queue = await voiceQueue(lang);
  const first = opts.voice && voiceFits(opts.voice, lang) && !/indic/i.test(opts.voice.name) ? opts.voice : queue[0];
  // V4: a phone with no listed voice speaks through its own engine (utterance carries only the language). Old line:
  // if (!first) return false;                                   // no voice for this language on this PC: the text is on screen anyway
  if (!first && !phoneVoiceOk(lang)) return false;            // no voice for this language on this PC: the text is on screen anyway
  if (mine !== generation) return false;
  const fallbacks = queue.filter((v) => v !== first);
  const ml = isSobhana(first), ph = vlang(first) === 'en-ph';
  const hostTuned = !ml && lang === 'en' && enAccent === 'sobhana';             // V6.1: no Sobhana on this device -> the next pleasant female voice, same warm host tuning
  return new Promise((resolve) => {
    finishPending(false);
    pending = resolve;
    soundSignal('speech', true, String(text).length);                              // V2.4: the radio dips
    engine.speak(sayAs(String(text), lang), {                                      // V3.0: the voice gets the sound-alike, the screen keeps the spelling
      voice: first || undefined, fallbacks, lang: LOCALE[lang],                     // V4: undefined = the phone's own voice for LOCALE[lang]
      rate: opts.rate || (ml || hostTuned ? SOBHANA_RATE : KN_LIKE[lang] ? KN_RATE : ph ? PH_RATE : HD_RATE),       // V6.1: + Kannada the Sobhana way
      pitch: opts.pitch || (ml ? SOBHANA_PITCH : hostTuned ? 0.92 : KN_LIKE[lang] ? KN_PITCH : ph ? PH_PITCH : HD_PITCH),
      gapMs: 120, natural: false,
      onStart: undefined,
      onFallback: (f) => { if (fallbackHandler) { try { fallbackHandler(f); } catch (e) { /* the page's business */ } } },
      onEnd: () => { if (pending === resolve) pending = null; soundSignal('speech', false); resolve(true); },
      onError: (err) => { if (pending === resolve) pending = null; soundSignal('speech', false);
        if (isPhone() && troubleHandler) { try { troubleHandler(lang, err && err.code); } catch (e) { /* the page's business */ } }   // V4: tell the phone user how to get the voice
        resolve(false); },
    });
  });
}

setStopAction(() => stopSpeaking());                          // V2.3: muting stops the voice that is speaking now
export function stopSpeaking() { soundSignal('stop', false); generation++; finishPending(false); if (engine) engine.stop(); else if (hasSpeech()) synth.cancel(); }

let current = null;   // the recognition running now (so Esc / a language switch can stop it at once)

/** Stop listening now (Esc key, language switch). The pending listen() resolves with ''. */
export function cancelListening() {
  if (current) { const r = current; current = null; r.cancelled = true; try { r.abort(); } catch (e) { /* already stopped */ } }
}

/** One listening turn in the customer's language. Resolves with the transcript ('' when nothing was heard or cancelled). */
export function listen(lang) {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) return Promise.reject(new Error('NO_LISTENING'));
  stopSpeaking();
  return new Promise((resolve, reject) => {
    cancelListening();
    const r = new R();
    current = r;
    soundSignal('mic', true);                                                       // V2.4: the radio pauses while the customer speaks
    r.lang = LOCALE[lang] || 'en-IN';
    r.interimResults = false;
    r.maxAlternatives = 3;
    r.continuous = false;
    let best = '';
    r.onresult = (e) => {
      const res = e.results[0];
      best = res && res[0] ? res[0].transcript : '';
    };
    r.onerror = (e) => (soundSignal('mic', false), e.error === 'no-speech' || e.error === 'aborted' || r.cancelled ? resolve('') : reject(new Error(e.error || 'LISTEN_FAILED')));
    r.onend = () => { if (current === r) current = null; soundSignal('mic', false); resolve(r.cancelled ? '' : best); };
    try { r.start(); } catch (e) { soundSignal('mic', false); reject(e); }
    setTimeout(() => { try { r.stop(); } catch (e) { /* already stopped */ } }, 12000);
  });
}


/** V1.3: which voice will speak each language on THIS PC (for the voice check panel and for bug reports). */
export async function voiceReport() {
  const langs = Object.keys(LOCALE);
  const out = [];
  for (const l of langs) {
    const v = await pickVoice(l);
    out.push({ lang: l, voice: v ? v.name : null, ok: !!v && voiceFits(v, l) });
  }
  return out;
}


// V4: Chrome and Edge on Android / iPhone refuse to speak until the page has had a tap. The first touch plays one silent word, which
// unlocks the phone's speech engine for the rest of the visit - so the welcome and every notice can speak afterwards.
if (typeof window !== 'undefined' && hasSpeech()) {
  const unlock = () => {
    ['touchend', 'pointerdown', 'click', 'keydown'].forEach((e) => window.removeEventListener(e, unlock, true));
    try { const u = new window.SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch (e) { /* the page carries on with text */ }
  };
  ['touchend', 'pointerdown', 'click', 'keydown'].forEach((e) => window.addEventListener(e, unlock, true));
}
