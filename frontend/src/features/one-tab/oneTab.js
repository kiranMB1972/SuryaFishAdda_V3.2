// Feature: one-tab (V4.0) - only ONE Surya Fish Adda tab stays active. The newest tab wins; older ones show a "moved to the other tab" card
// and try to close themselves. Pure decision logic; the channel lives in OneTab.jsx.
export const CHANNEL = 'fishadda-one-tab';
export const newId = (rnd = Math.random, now = Date.now) => now().toString(36) + '-' + Math.floor(rnd() * 1e6).toString(36);
/** A message {type:'hello', id, at} from another tab: an older tab must yield to a newer one. */
export function decide(myId, myStart, msg) {
  if (!msg || msg.type !== 'hello' || msg.id === myId) return 'stay';
  return Number(msg.at) > myStart || (Number(msg.at) === myStart && String(msg.id) > String(myId)) ? 'yield' : 'stay';
}
