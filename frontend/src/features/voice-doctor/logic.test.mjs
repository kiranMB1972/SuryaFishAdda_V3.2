import test from 'node:test';
import assert from 'node:assert/strict';
import { browserInfo, voicesFor, diagnose, audition, run, judge, ORDER } from './logic.js';

// the real rule of the app (lib/voice.js voiceFits) in miniature: a voice fits only its OWN country
const fits = (v, lang) => ({ es: 'es-es', fr: 'fr-fr', kn: 'kn-in', ta: 'ta-in', te: 'te-in', ml: 'ml-in', hi: 'hi-in', ur: 'ur-in' }[lang] === String(v.lang).toLowerCase() || (lang === 'en' && /^en-(in|ph)$/i.test(v.lang)));
const V = (name, lang) => ({ name, lang });
const UA_EDGE = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36 Edg/120.0.0.0';
const UA_CHROME = 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/120.0 Safari/537.36';
const UA_LEGACY = 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/70.0 Safari/537.36 Edge/18.19041';

// WHY: advice must differ for Edge / Chrome / old Edge, otherwise a school PC is told the wrong fix.
test('browserInfo tells Edge, Chrome and legacy Edge apart', () => {
  assert.equal(browserInfo({ userAgent: UA_EDGE }).edge, true);
  assert.equal(browserInfo({ userAgent: UA_CHROME }).chrome, true);
  assert.equal(browserInfo({ userAgent: UA_LEGACY }).legacyEdge, true);
  assert.equal(browserInfo(null).online, true, 'no navigator (node / blocked) must not crash');
});
// WHY (owner rule): original accents only - a Hindi / Indian voice must never be offered for Spanish or French.
test('an Indian voice is never "exact" for Spanish or French; a Mexican voice is listed as "other", not used', () => {
  const f = voicesFor([V('Heera', 'hi-IN'), V('Jorge', 'es-MX'), V('Alvaro', 'es-ES')], 'es', fits);
  assert.deepEqual(f.exact.map((v) => v.name), ['Alvaro']); assert.deepEqual(f.other.map((v) => v.name), ['Jorge']);
});
// SHOW-STOPPER: no voice at all (old school PC, offline) must produce a clear fix, never a blank panel or a crash.
test('no voices at all: every language is reported, with steps and Windows links', () => {
  const langs = judge([], [], fits); assert.equal(langs.length, ORDER.length); assert.ok(langs.every((r) => r.status === 'no-voice'));
  const items = diagnose({ browser: browserInfo({ userAgent: UA_EDGE }), speechApi: true, voices: [], languages: langs });
  assert.ok(items.some((i) => /not listed any voice/.test(i.text))); assert.ok(items.filter((i) => i.level === 'error').length >= ORDER.length);
  assert.ok(items.every((i) => i.fix && Array.isArray(i.links)));
});
test('no speech API at all is an error with the Edge link', () => {
  const items = diagnose({ browser: browserInfo({ userAgent: UA_EDGE }), speechApi: false, voices: [], languages: [] });
  assert.equal(items[0].level, 'error'); assert.ok(items[0].links.length);
});
test('Chrome, legacy Edge and offline each get their own advice', () => {
  const t = (ua, online) => diagnose({ browser: Object.assign(browserInfo({ userAgent: ua }), { online }), speechApi: true, voices: [V('a', 'en-IN')], languages: [] }).map((i) => i.text).join('|');
  assert.match(t(UA_CHROME, true), /Google Chrome/); assert.match(t(UA_LEGACY, true), /OLD Microsoft Edge/); assert.match(t(UA_EDGE, false), /No internet/);
  assert.equal(t(UA_EDGE, true), '', 'a healthy Edge gets no warning');
});
test('other-accent is a warning that says it is NOT used (text only)', () => {
  const langs = judge([V('Jorge', 'es-MX')], [], fits);
  const es = langs.filter((r) => r.code === 'es')[0]; assert.equal(es.status, 'other-accent');
  const it = diagnose({ browser: browserInfo({ userAgent: UA_EDGE }), speechApi: true, voices: [V('Jorge', 'es-MX')], languages: [es] })[0];
  assert.equal(it.level, 'warn'); assert.match(it.text, /NOT used/);
});

// a minimal fake speech engine: behaviour = 'ok' | 'silent' | 'error' | 'throw'
const fake = (behaviour, voices) => {
  const timers = [];
  const synth = { getVoices: () => voices, cancel() {}, speak(u) {
    if (behaviour === 'throw') throw new Error('boom');
    if (behaviour === 'ok') { u.onstart(); u.onend(); }
    if (behaviour === 'error') u.onerror({ error: 'not-allowed' });
  } };
  function Utterance(t) { this.text = t; }
  return { synth, Utterance, fits, setTimeout: (fn) => { timers.push(fn); return timers.length; }, clearTimeout() {}, fire: () => timers.forEach((f) => f()) };
};
test('audition: ok when the voice starts and ends', async () => { assert.equal((await audition(fake('ok', [V('Elvira', 'es-ES')]), 'es')).status, 'ok'); });
test('audition: a voice that never starts is "silent" after the timeout (never hangs the panel)', async () => {
  const env = fake('silent', [V('Elvira', 'es-ES')]); const p = audition(env, 'es'); env.fire(); assert.equal((await p).status, 'silent');
});
// ERROR: Edge blocks sound before the first click ("not-allowed") - must be reported, not thrown.
test('audition: engine error is reported with its code', async () => { const r = await audition(fake('error', [V('Elvira', 'es-ES')]), 'es'); assert.equal(r.status, 'error'); assert.equal(r.error, 'not-allowed'); });
// EXCEPTION: speak() itself throws (broken driver) - must resolve, never reject.
test('audition: a throwing engine resolves as error', async () => { assert.equal((await audition(fake('throw', [V('Elvira', 'es-ES')]), 'es')).error, 'synthesis-failed'); });
test('audition: a throwing voice list resolves as error', async () => {
  const env = fake('ok', []); env.synth.getVoices = () => { throw new Error('x'); }; assert.equal((await audition(env, 'es')).error, 'voice-list-failed');
});
test('audition: only a foreign-accent voice means other-accent and NOTHING is spoken', async () => {
  let spoke = false; const env = fake('ok', [V('Jorge', 'es-MX')]); const sp = env.synth.speak; env.synth.speak = (u) => { spoke = true; sp(u); };
  assert.equal((await audition(env, 'es')).status, 'other-accent'); assert.equal(spoke, false);
});
test('run stops early when the panel is closed', async () => {
  const env = fake('ok', [V('Elvira', 'es-ES'), V('Denise', 'fr-FR')]); let n = 0;
  const rs = await run(env, ['es', 'fr'], { stopped: () => n++ >= 1 }); assert.equal(rs.length, 1);
});
