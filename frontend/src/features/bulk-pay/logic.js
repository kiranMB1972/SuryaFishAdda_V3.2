// Feature: bulk-pay (V2.1) - pure rules for the payment screen of bulk orders and for the UPI QR codes (testable with node).
// The UPI ids, the Rs 1 check state and the limits come from the Java service (GET /api/v21/upi).

export const TEST_AMOUNT = 1;

/**
 * Which payment step the customer sees:
 *   PAID    - money confirmed
 *   CLAIMED - "I have paid" sent, waiting for the hotel to confirm
 *   TEST    - a bulk order and the Rs 1 check has not passed yet: only Rs 1 is asked
 *   PAY     - the real amount
 */
export function phaseOf(o) {
  if (o.paid) return 'PAID';
  if (o.claimed) return 'CLAIMED';
  if (o.bulk && !o.verified) return 'TEST';
  return 'PAY';
}

/** The amount a QR code asks for. */
export const qrAmount = (phase, bill) => (phase === 'TEST' ? TEST_AMOUNT : Number(bill || 0));

/** Standard UPI deep link (the same text is inside the QR). */
export function upiLink(vpa, payeeName, amount, note) {
  if (!vpa) return null;
  const e = (s) => encodeURIComponent(s == null ? '' : s).replace(/%20/g, '%20');
  const am = amount > 0 ? '&am=' + Number(amount).toFixed(2) : '';
  return 'upi://pay?pa=' + e(vpa) + '&pn=' + e(payeeName) + am + '&cu=INR' + (note ? '&tn=' + e(note) : '');
}

const digits = (m) => String(m || '').replace(/[^0-9]/g, '').slice(-10);

/** The payees of /api/info with the UPI id the Java service worked out for each mobile number. */
export function mergePayees(infoPayees, upiStatus) {
  const known = (upiStatus && upiStatus.payees) || [];
  return (infoPayees || []).map((p) => {
    const k = known.filter((x) => digits(x.mobile) === digits(p.mobile))[0];
    return { ...p, vpa: p.vpa || (k && k.vpa) || null, source: k ? k.source : null, verified: !!(k && k.verified) };
  });
}

/** True when the Rs 1 check has passed for every payee that is offered to customers. */
export const allVerified = (upiStatus) => { const p = (upiStatus && upiStatus.payees) || []; return p.length > 0 && p.every((x) => x.verified); };
