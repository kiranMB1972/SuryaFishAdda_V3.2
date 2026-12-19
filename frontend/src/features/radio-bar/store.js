// Feature: radio-bar (V3.0) - the radio's small remembered choices: muted?, where it sits (docked at the top or floating), channel group.
// Owner, Dec 11 2026: "Provide a mute button to the live Radio ... reduce the height of the radio panel and fit it at the top most panel
// when played. The Move button should make the radio panel hover / be dragged to any corner / side of the screen - unrestricted."
// Plain logic with injected storage (node tests need no browser). Same subscribe pattern as devotional-radio/state.js.

export const GROUPS = ['dev', 'all', 'world', 'air', 'songs'];   // V3.1: air = All India Radio by state, songs = free YouTube songs of the language

export function createRadioBarStore(storage) {
  const read = (k, d) => { try { const v = storage ? storage.getItem(k) : null; return v == null ? d : v; } catch (e) { return d; } };
  const write = (k, v) => { try { if (storage) storage.setItem(k, v); } catch (e) { /* private mode: works for this visit */ } };
  let muted = read('fishadda.radioMuted', '0') === '1';
  let group = GROUPS.indexOf(read('fishadda.radioGroup', 'dev')) >= 0 ? read('fishadda.radioGroup', 'dev') : 'dev';
  let airState = read('fishadda.radioAirState', 'Karnataka').slice(0, 40);       // V3.1: the AIR sub-option
  let float = null;                                                   // null = docked at the top; { fx, fy } = floating (fractions of the window)
  try { const f = JSON.parse(read('fishadda.radioFloat', 'null')); if (f && isFinite(f.fx) && isFinite(f.fy)) float = { fx: clamp01(f.fx), fy: clamp01(f.fy) }; } catch (e) { float = null; }
  const subs = new Set();
  const emit = () => subs.forEach((f) => { try { f(); } catch (e) { /* a listener's own problem */ } });
  return {
    isMuted: () => muted,
    setMuted(v) { muted = !!v; write('fishadda.radioMuted', muted ? '1' : '0'); emit(); },
    group: () => group,
    setGroup(g) { if (GROUPS.indexOf(g) < 0) return; group = g; write('fishadda.radioGroup', g); emit(); },
    airState: () => airState,
    setAirState(v) { if (typeof v !== 'string' || !v || v.length > 40) return; airState = v; write('fishadda.radioAirState', v); emit(); },
    float: () => float,
    docked: () => float == null,
    setFloat(f) { float = f ? { fx: clamp01(f.fx), fy: clamp01(f.fy) } : null; write('fishadda.radioFloat', JSON.stringify(float)); emit(); },
    dock() { this.setFloat(null); },
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
  };
}

function clamp01(n) { const v = Number(n); return isFinite(v) ? Math.max(0, Math.min(1, v)) : 0; }

/** The volume the player really gets: 0 while muted, else the conductor's (dips under the narration). */
export const playVolume = (conductorVolume, muted) => (muted ? 0 : conductorVolume);

/** Does a language change need a new channel list? Devotional, "all" and the YouTube songs follow the language; the international and AIR (state) lists do not. */
export const followsLanguage = (group) => group !== 'world' && group !== 'air';

let shared = null;
export function radioBar() {
  if (!shared) { let s = null; try { s = typeof window !== 'undefined' ? window.localStorage : null; } catch (e) { s = null; } shared = createRadioBarStore(s); }
  return shared;
}
