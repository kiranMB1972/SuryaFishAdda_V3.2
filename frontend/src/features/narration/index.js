// Feature: narration - wires the narrator to the real voice and the Java service.
import { createNarrator } from './narrator.js';
import { api } from '../../lib/api.js';
import { speak, stopSpeaking } from '../../lib/voice.js';

export const narrator = createNarrator({
  fetchScript: (lang) => api('/api/v2/narration/menu?lang=' + encodeURIComponent(lang)),
  speak: (text, lang) => speak(text, lang),
  stopSpeaking,
});
