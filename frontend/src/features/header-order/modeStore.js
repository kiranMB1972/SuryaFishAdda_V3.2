// V5.2 - the name-typing mode (English / the language's letters / on-screen keyboard) lives here so its buttons can sit in the header strip
// while the name box itself stays in the order panel. Tiny external store, no library.
let state = { mode: 'en', kb: false, ready: false };
const subs = new Set();
const emit = () => subs.forEach((f) => f());
export const get = () => state;
export const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const set = (patch) => { const n = { ...state, ...patch }; if (n.mode !== state.mode || n.kb !== state.kb || n.ready !== state.ready) { state = n; emit(); } };
export const reset = () => set({ mode: 'en', kb: false, ready: false });
