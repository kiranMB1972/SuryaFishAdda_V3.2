// Feature: voice-pick, V6.1 "voice host" - pure rules (tested with node). Like the 8089 app: the app SPEAKS what you can say,
// LISTENS, and answers out loud + with a confetti flash of what it heard. The voice is Sobhana (Malayalam Edge voice) reading English.
import { matchLang, norm, cleanHeard } from './words.js';

const has = (alts, words) => (alts || []).slice(0, 2).some((a) => { const t = ' ' + norm(a) + ' '; return words.some((w) => t.indexOf(' ' + norm(w) + ' ') >= 0); });
export const INTL_WORDS = ['international', 'foreign', 'other languages', 'videsh'];
export const ORDER_WORDS = ['order', 'order now', 'menu', 'show menu', 'i want to order', 'food'];
export const GAMES_WORDS2 = ['games', 'game', 'show games', 'play games', 'play game', 'play'];
export const HELP_WORDS = ['help', 'what can i say', 'what to say', 'repeat', 'say again', 'hello', 'hi'];
export const QUIET_WORDS = ['stop', 'quiet', 'silence', 'be quiet', 'stop talking'];

/** What was heard on the Home screen -> one command (or null). A language name wins over everything else. */
export function homeCommand(alts) {
  const code = matchLang(alts);
  if (code) return { type: 'lang', code };
  if (has(alts, QUIET_WORDS)) return { type: 'quiet' };
  if (has(alts, GAMES_WORDS2)) return { type: 'games' };
  if (has(alts, INTL_WORDS)) return { type: 'intl' };
  if (has(alts, ORDER_WORDS)) return { type: 'order' };
  if (has(alts, HELP_WORDS)) return { type: 'help' };
  return null;
}

/** The spoken guide (English, read by Sobhana). Short sentences = clear on a hotel PC speaker. */
export const GUIDE_HOME = [
  'Welcome to Surya Fish Adda.',
  'Just say your language. Kannada, English, Tamil, Hindi, or any language on the screen.',
  'Say International, for Spanish or French.',
  'Say Games, to play. Say Order, to order now.',
];
export const GUIDE_GAMES = ['Say a game name, like Kollegala Grand Prix, or Kaveri Superbike. Say Exit, to come back.'];
export const SAY_INTL = 'International. Say Spanish, French, Italian or Portuguese.';
export const SAY_GAMES = 'Opening games.';
export const SAY_ORDER = 'Opening the order screen.';
export const sayGame = (name) => 'Starting ' + name + '.';
export const sayExit = 'Back to Surya Fish Adda.';
export const sayNotUnderstood = 'Sorry. Please say a language name, like Kannada, or Tamil.';

/** The confetti flash text: what was heard, shown big for 2 seconds (no notice panel). */
export function flashText(cmd, said, langName) {
  if (!cmd) return '“' + cleanHeard(String(said || '').trim()).slice(0, 28) + '” ?';
  if (cmd.type === 'lang') return langName || cmd.code;
  return { games: 'Games', intl: 'International', order: 'Order now', help: 'Help', quiet: 'Quiet' }[cmd.type] || '';
}

/** The guide is spoken on arriving at Home, at most once every few minutes (a hotel PC sits on Home all day). */
export function guideDue(lastAt, now, gapMs = 180000) { return !lastAt || now - lastAt >= gapMs; }

/** A short, unclear phrase gets "Sorry, say a language" - but at most once every 30 s, and never for long chatter in the room. */
export function shouldSaySorry(said, lastSorryAt, now) {
  const words = norm(said).split(' ').filter(Boolean).length;
  return words > 0 && words <= 4 && (!lastSorryAt || now - lastSorryAt > 30000);
}
