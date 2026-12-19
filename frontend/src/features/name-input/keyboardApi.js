// Feature: name-input - fetches (once per language) the typing map from the Java keyboard service.
import { api } from '../../lib/api.js';

const cache = {};
export function loadLayout(lang) {
  if (!cache[lang]) cache[lang] = api('/api/v2/keyboard/' + encodeURIComponent(lang)).catch((e) => { delete cache[lang]; throw e; });
  return cache[lang];
}
