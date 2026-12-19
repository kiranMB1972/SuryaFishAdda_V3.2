// Feature: bulk-order (V2.1) - more than 10 plates is a BULK order: a small box asks for the number, and the order is paid FIRST.
// Pure (testable with node). The numbers come from the Java service (GET /api/v21/upi: normalMax, bulkFrom, maxQty).

export const DEFAULT_LIMITS = { normalMax: 10, bulkFrom: 11, maxQty: 500 };

/** Another + on a dish that already has the normal maximum: open the bulk box instead of adding one more. */
export const needsBulkBox = (current, delta, limits) => delta > 0 && current >= (limits || DEFAULT_LIMITS).normalMax;

const ZEROS = [0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66];   // Arabic-Indic, Persian, Devanagari, ... Malayalam digits
/** "٢٥" / "೨೫" / "25" -> "25" (customers type in their own digits). */
export function asciiDigits(text) {
  return Array.from(String(text == null ? '' : text), (ch) => {
    const c = ch.charCodeAt(0);
    const z = ZEROS.filter((base) => c >= base && c <= base + 9)[0];
    return z != null ? String(c - z) : ch;
  }).join('');
}

/** What was typed in the bulk box -> {ok, value} or {ok:false, reason:'EMPTY'|'SMALL'|'BIG'}. */
export function parseBulk(text, limits) {
  const l = limits || DEFAULT_LIMITS;
  const digits = asciiDigits(text).replace(/[^0-9]/g, '');
  if (!digits) return { ok: false, reason: 'EMPTY' };
  const n = parseInt(digits.slice(0, 6), 10);
  if (n < l.bulkFrom) return { ok: false, reason: 'SMALL' };
  if (n > l.maxQty) return { ok: false, reason: 'BIG' };
  return { ok: true, value: n };
}

/** Total plates in the cart ({code: qty}). */
export const totalPlates = (cart) => Object.keys(cart || {}).map((k) => cart[k]).filter((q) => q > 0).reduce((a, b) => a + b, 0);

/** The whole order is bulk when all dishes together are more than the normal maximum (it is then paid first). */
export const isBulkCart = (cart, limits) => totalPlates(cart) > (limits || DEFAULT_LIMITS).normalMax;
export const isBulkBooking = (booking, limits) => !!booking && (booking.items || []).map((i) => i.qty).reduce((a, b) => a + b, 0) > (limits || DEFAULT_LIMITS).normalMax;

/** Spoken quantities (voice orders): the first dish above the normal maximum opens the box with that number, the rest are added at once. */
export function splitVoiceLines(found, limits) {
  const max = (limits || DEFAULT_LIMITS).normalMax;
  return { plain: found.filter((f) => f.qty <= max), big: found.filter((f) => f.qty > max) };
}
