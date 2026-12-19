// Feature: token-float (V4.0) - the small hovering token card at the top right, below the "Hotel admin" link. Pure logic.
import { net } from '../retest/retest.js';

/** Where the card sits: just under the header (px), never above 56. */
export const topFor = (headerBottom) => Math.max(56, Math.round(Number(headerBottom) || 0) + 8);

/** The one-line chip and the details shown on hover / tap. */
export function view(b, retestState, statusText, billBase) {
  if (!b) return null;
  const day = String(b.businessDate || '').slice(0, 10).split('-').reverse().join('-');
  return {
    chip: '#' + b.tokenNo, token: b.tokenNo, date: day, status: statusText || b.status,
    net: Number(net(b.grandTotal, retestState)).toFixed(0),
    paid: !!b.paid, billUrl: b.paid && b.customerKey ? (billBase || '') + '/api/v4/bill/' + b.customerKey : '',
  };
}
