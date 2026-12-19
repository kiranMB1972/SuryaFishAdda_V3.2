// Feature: voice-pick (V6.0) - pure rules: which spoken words mean which language / game / exit, and the "first voice wins" lock.
// Testable with node. The listening itself is in listener.js (Edge's own online speech service - nothing added to the zip).

/** Each language: its English name, its own name and the common ways Indian speakers say it (what Edge's en-IN listener writes down). */
export const LANG_WORDS = {
  kn: ['kannada', 'kannad', 'kannadam', 'canada', 'ಕನ್ನಡ'],
  ta: ['tamil', 'tamizh', 'thamizh', 'tamilu', 'தமிழ்'],
  te: ['telugu', 'telgu', 'thelugu', 'తెలుగు'],
  ml: ['malayalam', 'malayalum', 'മലയാളം'],
  hi: ['hindi', 'hindee', 'हिन्दी', 'हिंदी'],
  ur: ['urdu', 'urudu', 'اردو'],
  ar: ['arabic', 'arbi', 'arabi', 'العربية'],
  fa: ['persian', 'farsi', 'parsi', 'فارسی'],
  sa: ['sanskrit', 'samskrit', 'samskritam', 'sanskritam', 'संस्कृतम्', 'संस्कृत'],
  tcy: ['tulu', 'thulu', 'tullu', 'thullu', 'toolu', 'tulunadu', 'ತುಳು'],   // V7.1: Edge writes "Tullu" - the owner's word is Tulu
  kok: ['konkani', 'kokani', 'ಕೊಂಕಣಿ', 'कोंकणी'],
  en: ['english', 'inglish', 'inglis', 'englis', 'ingles', 'ingleesh', 'angrezi', 'angrej', 'इंग्लिश', 'ಇಂಗ್ಲಿಷ್', 'ಇಂಗ್ಲೀಷ್'],
  es: ['spanish', 'espanol', 'español'],
  fr: ['french', 'francais', 'français'],
  it: ['italian', 'italiano'],
  pt: ['portuguese', 'portugues', 'português', 'brazilian'],
};
export const EXIT_WORDS = ['exit', 'escape', 'close', 'quit', 'go back', 'back', 'stop game', 'band karo', 'bas'];
export const GAMES_WORDS = ['games', 'game', 'play game', 'play games'];

/** lower case, accents off, punctuation off, single spaces (Indian scripts are kept as they are). */
export function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')
    .replace(/[.,!?;:"'()\-]/g, ' ').replace(/\s+/g, ' ').trim();
}
const hasWord = (text, w) => { const t = ' ' + norm(text) + ' ', x = norm(w); return x && t.indexOf(' ' + x + ' ') >= 0; };

/** The heard alternatives (best first) -> a language code, or null. Exactly ONE language must be in the best line that names any. */
/** V7.1: one letter off is still the word ("Tullu" = Tulu, "Tamill" = Tamil): Latin single words of 4+ letters, distance 1 (2 for 8+ letters). */
export function near(a, b) {
  if (a === b) return true;
  const n = a.length, m = b.length, lim = Math.max(n, m) >= 8 ? 2 : 1;
  if (Math.abs(n - m) > lim || Math.min(n, m) < 4) return false;
  let prev = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const cur = [i];
    for (let j = 1; j <= m; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[m] <= lim;
}
const LATIN = /^[a-z]+$/;
const fuzzyHas = (text, w) => { const x = norm(w); return LATIN.test(x) && norm(text).split(' ').some((t) => LATIN.test(t) && near(t, x)); };
export function matchLang(alternatives, words = LANG_WORDS) {
  for (const alt of alternatives || []) {
    let found = Object.keys(words).filter((code) => words[code].some((w) => hasWord(alt, w)));
    if (!found.length && norm(alt).split(' ').length <= 3) found = Object.keys(words).filter((code) => words[code].some((w) => fuzzyHas(alt, w)));   // V7.1: a short line only
    if (found.length === 1) return found[0];
    if (found.length > 1) return null;                       // two languages in one breath (two people talking): ignore it
  }
  return null;
}
/** V7.1: what the screen shows of a heard line - the owner's spelling of Tulu, always. */
export const cleanHeard = (s) => String(s || '').replace(/\b(t|th)ull?u\b/gi, 'Tulu');

/** Game names -> the word(s) that call each one: the full name, plus its first word when no other game shares it ("jungle", "formula"). */
export function gameCalls(defs) {
  const first = (n) => norm(n).split(' ')[0];
  const count = {};
  defs.forEach((d) => { const f = first(d.name); count[f] = (count[f] || 0) + 1; });
  return defs.map((d) => ({ id: d.id, calls: [norm(d.name)].concat(count[first(d.name)] === 1 ? [first(d.name)] : []).concat(d.say || []) }));
}
export function matchGame(alternatives, defs) {
  const calls = gameCalls(defs);
  for (const alt of alternatives || []) {
    const hit = calls.filter((c) => c.calls.some((w) => hasWord(alt, w)));
    if (hit.length === 1) return hit[0].id;
    if (hit.length > 1) return null;
  }
  return null;
}
export const isExit = (alternatives) => (alternatives || []).slice(0, 2).some((a) => EXIT_WORDS.some((w) => hasWord(a, w)));
export const isGames = (alternatives) => (alternatives || []).slice(0, 2).some((a) => GAMES_WORDS.some((w) => hasWord(a, w)));

/** "First clear voice wins": after a pick, everything heard is ignored for lockMs (somebody behind saying another language). */
export function createLock(lockMs, now = () => Date.now()) {
  let until = 0;
  return {
    take() { const t = now(); if (t < until) return false; until = t + lockMs; return true; },
    busy() { return now() < until; },
  };
}
