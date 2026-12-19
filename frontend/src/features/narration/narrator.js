// Feature: narration - reads the menu aloud on the Order screen: intro, every dish (name + price), how to order.
// The sentences come from the Java narration service (GET /api/v2/narration/menu). The speaking itself is injected
// (fetchScript / speak / stopSpeaking), so this file is plain logic and the node tests need no browser.

export function createNarrator(deps) {
  const { fetchScript, speak, stopSpeaking } = deps;
  let run = 0;
  let playing = false;
  const listeners = new Set();
  const set = (p) => { if (playing !== p) { playing = p; listeners.forEach((fn) => fn(p)); } };

  return {
    /** Starts (or restarts) the narration in `lang`. Resolves true when it was read to the end. */
    async start(lang, opts) {
      const mine = ++run;
      stopSpeaking();
      set(true);
      let script;
      try { script = await fetchScript(lang); } catch (e) { if (mine === run) set(false); return false; }
      if (mine !== run) return false;
      const parts = [script.intro].concat((script.items || []).map((i) => i.text), [script.outro]).filter(Boolean);
      for (let i = 0; i < parts.length; i++) {
        if (mine !== run) return false;
        if (opts && opts.onLine) opts.onLine(i, parts[i]);
        const ok = await speak(parts[i], lang);
        if (ok === false) { if (mine === run) { set(false); } return false; }   // interrupted by something newer, or no voice on this PC
      }
      if (mine === run) set(false);
      return true;
    },
    /** Stops at once (Esc twice, leaving the screen, a language switch). */
    stop() { run++; stopSpeaking(); set(false); },
    isPlaying() { return playing; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}
