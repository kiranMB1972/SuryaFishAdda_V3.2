// Feature: devotional-radio (V2.4) - the radio's tiny shared switch (the button beside the clock and the player card both read it).
const KEY_OFF = 'fishadda.radioOffDay';
let on = false;
const subs = new Set();
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

export const radio = {
  isOn: () => on,
  /** why = 'button' | 'morning' | 'staff' | 'offline' | 'empty' | 'error' - logged, and a manual OFF in the morning is remembered for today. */
  set(v, why) {
    const next = !!v;
    if (next === on) return;
    on = next;
    if (!on && why === 'button') { try { localStorage.setItem(KEY_OFF, today()); } catch (e) { /* private mode */ } }
    if (on && why === 'button') { try { localStorage.removeItem(KEY_OFF); } catch (e) { /* ignore */ } }
    try { window.dispatchEvent(new CustomEvent('fishadda:log', { detail: { k: 'i', a: 'radio', d: (on ? 'on' : 'off') + ' (' + why + ')' } })); } catch (e) { /* never */ }
    subs.forEach((f) => { try { f(on); } catch (e) { /* a listener's own problem */ } });
  },
  offToday() { try { return localStorage.getItem(KEY_OFF) === today(); } catch (e) { return false; } },
  subscribe(f) { subs.add(f); return () => subs.delete(f); },
};
