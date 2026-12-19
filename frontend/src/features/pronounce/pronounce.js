// Feature: pronounce (V3.0) - how the Latin-letter voices SAY local names. The screen always shows the real spelling; only the voice
// gets a sound-alike. Owner, Dec 11 2026: "Kollegala ... currently sounds like spelling: Kolegla. Make it sound more human, a local
// Kollegala accent." Kannada ಕೊಳ್ಳೇಗಾಲ = Ko-llay-gaa-la. The rules come from GET /api/v30/pronounce (the admin can change them:
// Admin > Pronunciation); these defaults are used until then, and offline. Same replacement as Java PronounceRules.apply.

export const DEFAULTS = {
  en: { Kollegala: 'Kollay-gaala', Kollegal: 'Kollay-gaal', Chamarajanagara: 'Chaamaraaja-nagara', Chamarajanagar: 'Chaamaraaja-nagar', Bangda: 'Bung-daa' },
  es: { Kollegala: 'Kolle-gaala', Chamarajanagara: 'Chamaraja-nagara' },
  fr: { Kollegala: 'Kollé-gaala', Chamarajanagara: 'Tchamaradja-nagara' },
  it: { Kollegala: 'Kollé-gaala', Chamarajanagara: 'Ciamaragia-nagara' },
  pt: { Kollegala: 'Kollê-gaala', Chamarajanagara: 'Tchamaradja-nagara' },
};

let rules = DEFAULTS;
const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LETTER = 'A-Za-z\\u00C0-\\u024F';                             // old Edge has no \p{L}: Latin letters are enough for these voices

/** Pure: the text as the voice should say it. Whole words only, any letter case, longest word first. */
export function sayAs(text, lang, table) {
  const r = (table || rules)[lang];
  if (!r || text == null) return text;
  let s = String(text);
  Object.keys(r).sort((a, b) => b.length - a.length).forEach((w) => {
    s = s.replace(new RegExp('(^|[^' + LETTER + '])' + esc(w) + '(?![' + LETTER + '])', 'gi'), (m, pre) => pre + r[w]);
  });
  return s;
}

/** Called once by App.jsx: the admin's rules replace the defaults (a missing / broken answer keeps the defaults). */
export async function loadPronounce(fetcher) {
  try {
    const f = fetcher || ((u) => fetch(u).then((x) => (x.ok ? x.json() : null)));
    const got = await f('/api/v30/pronounce');
    if (got && typeof got === 'object') { const next = { ...DEFAULTS }; Object.keys(got).forEach((l) => { if (got[l] && typeof got[l] === 'object' && Object.keys(got[l]).length) next[l] = got[l]; }); rules = next; }
  } catch (e) { /* offline: the defaults stay */ }
  return rules;
}

export function setPronounceRules(next) { rules = next || DEFAULTS; }
