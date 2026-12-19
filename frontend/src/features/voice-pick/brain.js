// Feature: voice-pick V6.1 "brain" - pure rules (no AI model, no server, tested with node). What the 8093 voice host understands
// beyond language names: "Hey Surya", world languages it cannot speak yet, dish prices, the menu, opening hours, "who made you".
import { norm } from './words.js';
import { homeCommand } from './host.js';

/** Languages of the world the host RECOGNISES by name but cannot speak (yet). The 16 it speaks are in words.js (LANG_WORDS). */
export const WORLD = {
  Swahili: ['swahili', 'kiswahili'], Zulu: ['zulu', 'isizulu'], Xhosa: ['xhosa'], Amharic: ['amharic'], Yoruba: ['yoruba'], Igbo: ['igbo'],
  Hausa: ['hausa'], Somali: ['somali'], Afrikaans: ['afrikaans'], Oromo: ['oromo'], Tigrinya: ['tigrinya'], Shona: ['shona'],
  Kinyarwanda: ['kinyarwanda'], Wolof: ['wolof'], Lingala: ['lingala'], Twi: ['twi', 'akan'],
  Chinese: ['chinese', 'mandarin', 'cantonese'], Japanese: ['japanese'], Korean: ['korean'], German: ['german', 'deutsch'], Russian: ['russian'],
  Turkish: ['turkish'], Thai: ['thai'], Vietnamese: ['vietnamese'], Indonesian: ['indonesian', 'bahasa'], Malay: ['malay'], Tagalog: ['tagalog', 'filipino'],
  Dutch: ['dutch'], Greek: ['greek'], Hebrew: ['hebrew'], Polish: ['polish language'], Ukrainian: ['ukrainian'], Swedish: ['swedish'],
  Norwegian: ['norwegian'], Danish: ['danish'], Finnish: ['finnish'], Czech: ['czech'], Hungarian: ['hungarian'], Romanian: ['romanian'],
  Bengali: ['bengali', 'bangla'], Marathi: ['marathi'], Gujarati: ['gujarati'], Punjabi: ['punjabi'], Odia: ['odia', 'oriya'], Assamese: ['assamese'],
  Nepali: ['nepali'], Sinhala: ['sinhala', 'sinhalese'], Kashmiri: ['kashmiri'], Sindhi: ['sindhi'], Maithili: ['maithili'], Burmese: ['burmese'],
  Khmer: ['khmer', 'cambodian'], Lao: ['lao', 'laotian'], Mongolian: ['mongolian'], Tibetan: ['tibetan'], Pashto: ['pashto'],
};
/** Writing systems the 16 do not use: if the listener ever writes one down, the speech was in that language family. */
const SCRIPTS = [[/[\u1200-\u137F]/, 'Amharic'], [/[\u4E00-\u9FFF]/, 'Chinese'], [/[\u3040-\u30FF]/, 'Japanese'], [/[\uAC00-\uD7AF]/, 'Korean'],
  [/[\u0E00-\u0E7F]/, 'Thai'], [/[\u0400-\u04FF]/, 'Russian'], [/[\u0370-\u03FF]/, 'Greek'], [/[\u0590-\u05FF]/, 'Hebrew'], [/[\u0980-\u09FF]/, 'Bengali'],
  [/[\u0A80-\u0AFF]/, 'Gujarati'], [/[\u0A00-\u0A7F]/, 'Punjabi'], [/[\u0B00-\u0B7F]/, 'Odia'], [/[\u0D80-\u0DFF]/, 'Sinhala'], [/[\u1000-\u109F]/, 'Burmese']];

const hasAny = (text, words) => { const t = ' ' + norm(text) + ' '; return words.some((w) => t.indexOf(' ' + norm(w) + ' ') >= 0); };
const WAKE = ['hey surya', 'hi surya', 'hello surya', 'ok surya', 'surya', 'excuse me', 'are you listening'];
const WHO = ['who made you', 'who built you', 'who created you', 'who are you', 'webnine', 'web nine', 'who developed'];
const HOURS = ['timing', 'timings', 'are you open', 'open now', 'when do you open', 'when do you close', 'opening time', 'closing time', 'hours'];
const PRICE = ['price', 'cost', 'how much', 'rate', 'rupees'];
const MENU = ['menu', "what's on the menu", 'what is on the menu', 'what do you have', 'what food', 'dishes', 'items', 'specials', 'special'];

export function worldLanguage(alts) {
  for (const a of (alts || []).slice(0, 2)) {
    for (const [name, words] of Object.entries(WORLD)) if (hasAny(a, words)) return name;
    for (const [re, name] of SCRIPTS) if (re.test(String(a))) return name;
  }
  return null;
}
/** The dish named in what was heard (menu = [{nameEn, price}]); the longest matching name wins ("seer fish tawa fry" over "fish fry"). */
export function findDish(alts, menu) {
  const best = []; const said = (alts || []).slice(0, 2).map(norm).join(' | ');
  (menu || []).forEach((m) => { const n = norm(m.nameEn || m.name); if (n && (' ' + said + ' ').indexOf(' ' + n + ' ') >= 0) best.push(m); });
  return best.sort((a, b) => norm(b.nameEn || b.name).length - norm(a.nameEn || a.name).length)[0] || null;
}
export const greeting = (hour) => (hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening');
const ampm = (hhmm) => { const [h] = String(hhmm || '06:00').split(':').map(Number); return (h % 12 || 12) + (h < 12 ? ' A M' : ' P M'); };

/**
 * Everything heard on the Home screen -> { cmd, say, flash, icon }. cmd = what the screen does (lang / games / intl / order / quiet / null).
 * ctx = { menu, openNow, opens, closes, hour }.
 */
export function understand(alts, ctx = {}) {
  const first = homeCommand(alts);
  if (first && first.type === 'lang') return { cmd: first };                                    // the welcome in that language is the answer
  const t = (alts || [])[0] || '';
  const world = worldLanguage(alts);
  if (world) return { cmd: null, icon: '🌍', flash: world + ' - not yet', say: 'I heard ' + world + '. Sorry, I cannot speak ' + world + ' yet. I speak sixteen languages. Please say Kannada, English, Tamil, or Hindi.' };
  if (hasAny(t, WHO)) return { cmd: null, icon: '✨', flash: 'WebNine Technology', say: 'I am the voice of Surya Fish Adda, Kollegala. I was built by WebNine Technology, Kollegala.' };
  if (hasAny(t, HOURS)) return { cmd: null, icon: '🕕', flash: (ctx.openNow ? 'Open now' : 'Closed now'), say: ctx.openNow ? 'Yes, we are open now, from ' + ampm(ctx.opens) + ' to ' + ampm(ctx.closes) + '.' : 'We are closed now. We open at ' + ampm(ctx.opens) + '.' };
  const dish = findDish(alts, ctx.menu);
  if (dish && (hasAny(t, PRICE) || norm(t).split(' ').length <= 5)) return { cmd: null, icon: '🐟', flash: dish.nameEn + '  ₹' + dish.price, say: dish.nameEn + ' is ' + dish.price + ' rupees. Say Order, to order it.' };
  if (hasAny(t, MENU) && !hasAny(t, ['order now'])) {
    const top = (ctx.menu || []).filter((m) => m.price != null).slice(0, 4);
    return { cmd: null, icon: '📜', flash: 'Menu', say: top.length ? 'Today we have ' + top.map((m) => m.nameEn + ', ' + m.price + ' rupees').join('; ') + '; and more. Say Order, to see them all.' : 'Say Order, to see our menu.' };
  }
  if (hasAny(t, WAKE)) return { cmd: null, icon: '👋', flash: 'Hello!', say: greeting(ctx.hour == null ? 12 : ctx.hour) + '! I am listening. Say your language, or ask me a price, like, how much is fish fry.' };
  if (first) return { cmd: first };
  return null;
}
