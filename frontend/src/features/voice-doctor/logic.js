// Feature: voice-doctor - "Check voices": finds out which voices this PC really has, plays a sample per language, and says exactly what is missing.
// Ported (lean) from PDF_To_Voice_JSON_Translation V5_4_3 / voice-doctor.js. Plain logic: the browser parts (speech, navigator, timers) are injected.
// What a web page CAN do: list voices, play a sample, notice STARTED / ENDED / FAILED, show the shortest steps and one-click links.
// What no web page may do: install a Windows voice pack, a driver or a browser update by itself - the person is asked by Windows / Edge.
// FISH ADDA RULE (differs from the school prototype): a voice of ANOTHER country is never used (no Indian accent for Spanish / French, no
// foreign accent for the Indian languages). "Other accent only" is therefore reported as a problem, and the app shows text only.

export const SAMPLES = {
  kn: ['kn-IN', 'ನಮಸ್ಕಾರ, ನೀವು ಹೇಗಿದ್ದೀರಿ?'], ta: ['ta-IN', 'வணக்கம், நீங்கள் எப்படி இருக்கிறீர்கள்?'], te: ['te-IN', 'నమస్కారం, మీరు ఎలా ఉన్నారు?'],
  ml: ['ml-IN', 'നമസ്കാരം, സുഖമാണോ?'], hi: ['hi-IN', 'नमस्ते, आप कैसे हैं?'], ur: ['ur-IN', 'آداب، آپ کیسے ہیں؟'],
  en: ['en-IN', 'Hello, this is a voice check.'], es: ['es-ES', 'Hola, esta es una prueba de voz.'], fr: ['fr-FR', 'Bonjour, ceci est un test de la voix.'],
  it: ['it-IT', 'Buongiorno, questa è una prova della voce.'], pt: ['pt-BR', 'Olá, este é um teste de voz.'],   // V2.4
};
export const ORDER = ['kn', 'ta', 'te', 'ml', 'hi', 'ur', 'en', 'es', 'fr', 'it', 'pt'];
export const NAMES = { kn: 'Kannada', ta: 'Tamil', te: 'Telugu', ml: 'Malayalam', hi: 'Hindi', ur: 'Urdu', en: 'English', es: 'Spanish (Spain)', fr: 'French (France)', it: 'Italian (Italy)', pt: 'Portuguese (Brazil)' };
export const LINKS = { speech: 'ms-settings:speech', language: 'ms-settings:regionlanguage', sound: 'ms-settings:sound', newEdge: 'https://www.microsoft.com/edge/download' };

const norm = (l) => String(l || '').replace('_', '-').toLowerCase();

/** Facts about the browser from its user-agent string (Edge only is supported; Chrome / old Edge are named so the advice is right). */
export function browserInfo(nav) {
  const ua = (nav && nav.userAgent) || '';
  const edge = /\bEdg\//.test(ua), legacyEdge = /\bEdge\/\d+/.test(ua) && !edge;
  const chrome = /\bChrome\//.test(ua) && !edge && !/\bOPR\//.test(ua);
  const m = /\b(?:Edg|Chrome)\/(\d+)/.exec(ua);
  return { edge, legacyEdge, chrome, version: m ? parseInt(m[1], 10) : 0, windows: /Windows/.test(ua), online: nav ? nav.onLine !== false : true };
}

/** Voices that may speak `code`: `exact` = fits the rule (own country); `other` = same language, wrong country (listed, never used). */
export function voicesFor(voices, code, fits) {
  const want = norm((SAMPLES[code] || [code])[0]);
  const list = voices || [];
  const exact = list.filter((v) => fits(v, code));
  const other = list.filter((v) => exact.indexOf(v) < 0 && norm(v.lang).split('-')[0] === want.split('-')[0]);
  return { want, exact, other };
}

/** Pure diagnosis from facts only: [{ level: error|warn|info, text, fix, links }]. */
export function diagnose(facts) {
  const out = [], b = facts.browser, total = (facts.voices || []).length, langs = facts.languages || [];
  if (!facts.speechApi) out.push({ level: 'error', text: 'This browser cannot speak text aloud.', fix: 'Open the page in the new Microsoft Edge.', links: [['Get the new Edge', LINKS.newEdge]] });
  if (b.chrome) out.push({ level: 'warn', text: 'This is Google Chrome. This application is made for Microsoft Edge (its free Natural voices).', fix: 'Open the same address in the NEW Microsoft Edge (Run_All.bat opens it for you).', links: [['Get the new Edge', LINKS.newEdge]] });
  if (b.legacyEdge) out.push({ level: 'error', text: 'This is the OLD Microsoft Edge (Edge Legacy). It cannot run this page properly.', fix: 'Install / open the NEW Microsoft Edge (free, same Windows PC).', links: [['Get the new Edge', LINKS.newEdge]] });
  if (facts.speechApi && !total) out.push({ level: 'warn', text: 'The browser has not listed any voice yet.', fix: 'Press "Reload voices". Online Natural voices need internet once; Windows voices need a language pack.', links: b.windows ? [['Windows Speech settings', LINKS.speech]] : [] });
  if (!b.online) out.push({ level: 'warn', text: 'No internet connection: the free Natural voices of Edge are ONLINE voices.', fix: 'Connect to the internet once, then press "Reload voices". Voices already downloaded keep working offline.', links: [] });
  langs.forEach((r) => {
    const n = NAMES[r.code] || r.code;
    if (r.status === 'ok') return;
    if (r.status === 'no-voice') {
      out.push({ level: 'error', text: 'No ' + n + ' (' + r.want + ') voice is installed in this browser. The words are shown as text only.', links: b.windows ? [['Windows Speech settings', LINKS.speech], ['Language settings', LINKS.language]] : [],
        fix: b.windows ? 'Windows: Settings > Time & Language > Speech > Manage voices > Add voices > ' + n + '; or connect to the internet once so Edge gets its free Natural voice. Then press "Reload voices".' : 'Install the ' + n + ' voice in your system, or connect to the internet once in Edge. Then press "Reload voices".' });
    } else if (r.status === 'other-accent') {
      out.push({ level: 'warn', text: n + ': only a voice of another country exists (' + r.used + '). It is NOT used, so the original accent is never replaced.', fix: 'Add the ' + r.want + ' voice (same steps as above). Until then ' + n + ' is shown as text only.', links: b.windows ? [['Windows Speech settings', LINKS.speech]] : [] });
    } else if (r.status === 'silent') {
      out.push({ level: 'error', text: n + ': the voice "' + r.used + '" never started speaking.', fix: 'Check: 1) the volume is not muted and the right speakers are chosen; 2) the internet works (Natural voices are online); 3) press "Reload voices" and "Hear" again.', links: b.windows ? [['Sound settings', LINKS.sound]] : [] });
    } else if (r.status === 'error') {
      out.push({ level: 'error', text: n + ': the voice "' + r.used + '" reported "' + r.error + '".', fix: r.error === 'not-allowed' ? 'Click once anywhere on the page, then press "Hear" again (Edge allows sound only after a click).' : 'Press "Reload voices" and try again; if it repeats, install the voice again.', links: [] });
    }
  });
  return out;
}

/** Plays the sample of one language with the rule-fitting voice. Resolves { code, status: ok|no-voice|other-accent|silent|error, used, want, error }. */
export function audition(env, code, opts = {}) {
  const { synth, Utterance, fits } = env, setT = env.setTimeout || setTimeout, clearT = env.clearTimeout || clearTimeout;
  const sample = SAMPLES[code] || ['en-IN', 'Voice check.'];
  let found;
  try { found = voicesFor(synth.getVoices(), code, fits); } catch (e) { return Promise.resolve({ code, status: 'error', want: norm(sample[0]), error: 'voice-list-failed' }); }
  const v = found.exact[0] || null;
  return new Promise((resolve) => {
    if (!v) { resolve(found.other[0] ? { code, status: 'other-accent', want: found.want, used: found.other[0].name } : { code, status: 'no-voice', want: found.want }); return; }
    let done = false, started = false, timer;
    const fin = (status, error) => { if (done) return; done = true; clearT(timer); const r = { code, status, used: v.name, want: found.want }; if (error) r.error = error; resolve(r); };
    let u;
    try { u = new Utterance(sample[1]); u.voice = v; u.lang = v.lang; u.volume = opts.volume == null ? 1 : opts.volume; u.rate = 1; } catch (e) { fin('error', 'utterance-failed'); return; }
    u.onstart = () => { started = true; };
    u.onend = () => fin(started ? 'ok' : 'silent');
    u.onerror = (e) => { const c = e && e.error; if (c === 'canceled' || c === 'interrupted') fin(started ? 'ok' : 'silent'); else fin('error', c || 'synthesis-failed'); };
    timer = setT(() => { try { synth.cancel(); } catch (e) { /* ignore */ } fin(started ? 'ok' : 'silent'); }, opts.timeoutMs || 9000);   // a voice that never starts must not hang the panel
    try { synth.cancel(); synth.speak(u); } catch (e) { fin('error', 'synthesis-failed'); }
  });
}

/** Auditions the languages one after the other; `opts.stopped()` ends it early (panel closed). */
export async function run(env, codes, opts = {}) {
  const results = [];
  for (const c of codes) {
    if (opts.stopped && opts.stopped()) break;
    const r = await audition(env, c, opts);
    results.push(r);
    if (opts.onResult) opts.onResult(r);
  }
  return results;
}

/** One judged row per language: the audition result if there is one, else what the voice list shows. */
export function judge(voices, results, fits) {
  return ORDER.map((c) => {
    const r = (results || []).filter((x) => x.code === c)[0]; if (r) return r;
    const f = voicesFor(voices, c, fits);
    return { code: c, want: f.want, status: f.exact.length ? 'ok' : f.other.length ? 'other-accent' : 'no-voice', used: (f.exact[0] || f.other[0] || {}).name };
  });
}
