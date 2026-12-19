// Feature: typewriter (V2.1) - the welcome text is typed character by character. Pure parts (testable with node).

/** Characters as a person sees them (a Kannada / Tamil letter with its vowel sign is ONE step, never half a letter). */
export function graphemes(text) {
  const s = String(text == null ? '' : text);
  try { if (typeof Intl !== 'undefined' && Intl.Segmenter) return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s), (x) => x.segment); } catch (e) { /* old Edge */ }
  return Array.from(s);                          // old Edge: code points (still never splits an emoji / surrogate pair)
}

/** Time per character: about the pace of the narrator (a little faster, so the text is never behind the voice). */
export function charDelay(count, perCharMs) {
  const base = perCharMs || 52;
  return count > 90 ? Math.max(28, Math.round(base * 0.7)) : base;
}

/** The part of the line shown after `elapsedMs`. */
export function shownAt(chars, elapsedMs, delay) { return chars.slice(0, Math.max(0, Math.min(chars.length, Math.floor(elapsedMs / delay) + 1))).join(''); }

/** Which characters make a key click: letters yes, the space a softer "bar", a full stop / comma nothing extra. */
export function clickKind(ch) { if (ch === ' ') return 'space'; if (/[.,;:!?।]/.test(ch)) return 'none'; return 'key'; }
