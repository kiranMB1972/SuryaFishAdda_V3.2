import React, { useEffect, useRef, useState } from 'react';
import { api, money } from '../../lib/api.js';
import { info as note, warn } from '../../lib/notify.js';
import UpiPay from '../../components/UpiPay.jsx';
import UpiQr from './UpiQr.jsx';
import { phaseOf, qrAmount, mergePayees, allVerified } from './logic.js';
import './bulk-pay.css';

/**
 * Payment screen of a BULK order (more than 10 plates) - the order is paid FIRST.
 *   TEST: only Rs 1 is asked (QR + number). The hotel confirms that the Rs 1 arrived (Admin > UPI check) - once for ever.
 *   PAY : the real bulk bill is flashed and the full-amount QR / online payment (UpiPay) is shown.
 */
export default function BulkPay({ booking, info, upi, L, onClaimed, onError }) {
  const [sent, setSent] = useState(false);
  const [ref, setRef] = useState('');
  const verified = allVerified(upi);
  const phase = phaseOf({ bulk: true, paid: booking.paid, claimed: booking.paymentClaimed, verified });
  const payees = mergePayees(info && info.upiPayees, upi);
  const was = useRef(null);
  const box = useRef(null);

  // the screen comes into view by itself, and the voice says what to do
  useEffect(() => { if (box.current && box.current.scrollIntoView) box.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, []);
  // the Rs 1 check passed while the customer is looking: say so and flash the real bill
  useEffect(() => {
    if (was.current === 'TEST' && phase === 'PAY') note(L('bulkVerified'));
    was.current = phase;
  }, [phase]);

  const claimTest = async () => {
    try {
      await api('/api/v21/upi/test-claim', { method: 'POST', body: { mobile: payees[0] ? payees[0].mobile : null, ref: ref || null } });
      setSent(true);
      note(L('bulkWait'));
    } catch (e) { onError(e); }
  };

  if (phase === 'TEST') {
    return (
      <div className="card pay bulk-pay" ref={box}>
        <h2>{L('bulkTestTitle')}</h2>
        <p className="muted">{L('bulkTestHelp')}</p>
        <div className={payees.length > 1 ? 'payees' : 'payees one'}>
          {payees.map((p) => <UpiQr key={p.mobile} payee={p} amount={qrAmount('TEST')} tn={'Surya Fish Adda test token ' + booking.tokenNo} L={L} />)}
        </div>
        <label className="field"><span>{L('upiRef')}</span><input inputMode="numeric" value={ref} onChange={(e) => setRef(e.target.value)} dir="ltr" /></label>
        <button className="cta go" disabled={sent} onClick={claimTest}>{sent ? <span className="spinner" aria-hidden="true" /> : L('bulkTestDone')}</button>
      </div>
    );
  }
  return (
    <div ref={box}>
      {!booking.paid && !booking.paymentClaimed && (
        <div className="card bulk-total flash">
          <span>{L('bulkTotal')}</span><b dir="ltr">{money(booking.grandTotal)}</b>
        </div>
      )}
      <UpiPay booking={booking} payees={payees} L={L} onClaimed={onClaimed} onError={onError} razorpay={!!(info && info.razorpayEnabled)} testMode={!!(info && info.razorpayTestMode)} showQr />
    </div>
  );
}
