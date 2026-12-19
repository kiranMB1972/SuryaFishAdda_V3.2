// Feature: name-input - the phonetic typing engine. Type "suresh" on the English keys, get the letters of the chosen language.
// It reads the map built by the Java keyboard service (GET /api/v2/keyboard/{lang}); nothing here is language specific.
// Pure functions only (no DOM, no network) - tested with node (translit.test.mjs).
//
// A "buffer" is {committed, raw}: committed = native text already final, raw = the English letters of the word being typed.
// The screen always shows committed + transliterate(raw), so Backspace and re-typing work naturally.

const cache = new WeakMap();

function tables(layout) {
  let t = cache.get(layout);
  if (!t) {
    const keys = Object.keys(layout.consonants || {}).concat(Object.keys(layout.vowels || {}), Object.keys(layout.marks || {}));
    t = { max: keys.reduce((m, k) => Math.max(m, k.length), 1) };
    cache.set(layout, t);
  }
  return t;
}

/** English letters -> native letters for one word (or phrase without spaces). */
export function transliterate(raw, layout, opts) {
  if (!raw || !layout || layout.mode === 'latin') return raw || '';
  const final = !opts || opts.final !== false;
  const { max } = tables(layout);
  const cons = layout.consonants || {}, vow = layout.vowels || {}, marks = layout.marks || {};
  let out = '', open = false, i = 0;                                  // open = the last letter is a consonant still waiting for its vowel
  while (i < raw.length) {
    let tok = null, kind = null;
    for (let len = Math.min(max, raw.length - i); len >= 1 && !tok; len--) {
      const c = raw.substr(i, len);
      if (Object.prototype.hasOwnProperty.call(cons, c)) { tok = c; kind = 'c'; }
      else if (Object.prototype.hasOwnProperty.call(vow, c)) { tok = c; kind = 'v'; }
      else if (Object.prototype.hasOwnProperty.call(marks, c)) { tok = c; kind = 'm'; }
    }
    if (!tok) { out += raw[i]; open = false; i++; continue; }          // not a letter of the map: keep as typed
    i += tok.length;
    if (layout.mode === 'letters') { out += cons[tok] || (vow[tok] && vow[tok][0]) || marks[tok]; continue; }
    if (kind === 'c') { if (open) out += layout.virama; out += cons[tok]; open = true; }
    else if (kind === 'v') {
      const v = vow[tok];
      if (open) { out += v[1]; open = false; }                          // vowel sign (empty for "a": the consonant already says a)
      else out += v[0];
    } else { out += marks[tok]; open = false; }
  }
  if (open && final && layout.finalVirama) out += layout.virama;
  return out;
}

export const emptyBuf = () => ({ committed: '', raw: '' });
export const show = (buf, layout) => buf.committed + transliterate(buf.raw, layout);

const lastCodePointCut = (s) => { const a = Array.from(s); a.pop(); return a.join(''); };

function backspace(buf) {
  if (buf.raw) return { committed: buf.committed, raw: buf.raw.slice(0, -1) };
  return { committed: lastCodePointCut(buf.committed), raw: '' };
}

/** One typed character (from the keyboard). English letters build the word; anything else ends the word. */
export function feedChar(buf, ch, layout) {
  if (/[A-Za-z]/.test(ch)) return { committed: buf.committed, raw: buf.raw + ch };
  return { committed: buf.committed + transliterate(buf.raw, layout) + ch, raw: '' };
}

/** A key of the on-screen keyboard: ends the current word, then adds the key's letter as it is. */
export function pressKey(buf, key, layout) {
  return { committed: buf.committed + transliterate(buf.raw, layout) + key, raw: '' };
}

export function backspaceKey(buf) { return backspace(buf); }

/** The text box now holds `typed`. Works out what the person did (typed, deleted, pasted) and returns the new buffer. */
export function applyInput(buf, typed, layout) {
  const shown = show(buf, layout);
  if (typed === shown) return buf;
  if (typed.startsWith(shown)) {
    let b = buf;
    for (const ch of typed.slice(shown.length)) b = feedChar(b, ch, layout);
    return b;
  }
  if (shown.startsWith(typed)) {
    let b = buf;
    for (let n = shown.length - typed.length; n > 0; n--) b = backspace(b);
    return b;
  }
  return { committed: typed, raw: '' };                                // pasted over / edited in the middle: take it as it is
}
