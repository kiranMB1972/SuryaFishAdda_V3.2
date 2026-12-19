// Feature: name-input - the short label of the language button: its first two letters (as a person reads them).
// Kannada ಕನ್ನಡ -> ಕನ್ , Tamil தமிழ் -> தமி , Hindi हिन्दी -> हिन् , English -> En.
const isMark = (cp) => (cp >= 0x300 && cp <= 0x36f) || (cp >= 0x64b && cp <= 0x65f) ||
  (cp >= 0x900 && cp <= 0xd7f && ([0x01, 0x02, 0x03, 0x04].includes(cp & 0x7f) || ((cp & 0x7f) >= 0x3a && (cp & 0x7f) <= 0x4d) || [0x55, 0x56, 0x57, 0x62, 0x63].includes(cp & 0x7f)));

/** One rule in every browser (the built-in grapheme splitter differs between engines): a letter plus the signs attached to it, twice. */
export function firstTwo(label) {
  const cps = Array.from(String(label || ''));
  const out = [];
  for (let i = 0; i < cps.length && out.length < 2; i++) {
    let g = cps[i];
    while (i + 1 < cps.length && isMark(cps[i + 1].codePointAt(0))) { g += cps[++i]; }
    out.push(g);
  }
  return out.join('');
}
