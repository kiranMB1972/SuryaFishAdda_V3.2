import React, { useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import { api, money } from '../lib/api.js';
import { info as note } from '../lib/notify.js';
import useRetest from '../features/retest/useRetest.js';          // V4.0: Rs 1 UPI test
import { eligible, net as netOf, text as rt } from '../features/retest/retest.js';

/**
 * Pay by UPI to either partner (Surya / Pradeep - same joint account).
 * With a partner's exact UPI ID set by the admin: an "Open UPI app" button + QR code.
 * Without it: the mobile number to pay in any UPI app (works in PhonePe / Google Pay / Paytm "pay to mobile number").
 * The app cannot see the bank, so the customer taps "I have paid" and the admin verifies.
 */
// Razorpay's own checkout window, loaded only when a customer chooses to pay online (needs internet).
let checkoutLoading = null;
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve(true);
  if (!checkoutLoading) {
    checkoutLoading = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = () => resolve(true);
      s.onerror = () => { checkoutLoading = null; resolve(false); };
      document.head.appendChild(s);
    });
  }
  return checkoutLoading;
}

export default function UpiPay({ booking, payees, L, onClaimed, onError, razorpay, testMode, lang }) {
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState(false);
  const rs1 = useRetest(booking.customerKey, !booking.paid && !booking.paymentClaimed);   // V4.0
  const [testing, setTesting] = useState(false);
  const rState = rs1.state;
  // V4.0: the QR is for the NET amount (bill minus the confirmed Rs 1); during the Rs 1 test it is exactly Rs 1.00
  // const amount = Number(booking.grandTotal || 0).toFixed(2);     // V3.2 (kept)
  // V7.3: while the Rs 1 test box is open the QR stays Rs 1.00 (it used to jump to the full bill as soon as the test was registered)
  const amount = testing && rState !== 'CONFIRMED' ? '1.00' : netOf(booking.grandTotal, rState);
  const note_ = 'Surya Fish Adda token ' + booking.tokenNo;

  if (booking.paid) return <div className="card pay"><p className="paid-ok">{booking.paymentMethod === 'RAZORPAY' ? L('paidOnline') : L('paidOk')} ✓</p></div>;
  if (booking.paymentClaimed) return <div className="card pay"><p>{L('paymentSent')}</p></div>;

  const claim = async (payee) => {
    setBusy(true);
    try { onClaimed(await api('/api/customer/bookings/' + booking.customerKey + '/upi-paid', { method: 'POST', body: { upiRef: ref || null, payee } })); note(L('paymentSent')); }
    catch (e) { onError(e); }
    finally { setBusy(false); }
  };

  // V1.1: Razorpay - the server makes the order and checks the signature, so a paid booking is marked paid by itself
  const payOnline = async () => {
    setBusy(true);
    try {
      if (!(await loadCheckout())) throw Object.assign(new Error('Razorpay could not load - check the internet'), { code: 'NETWORK' });
      const o = await api('/api/customer/bookings/' + booking.customerKey + '/razorpay/order', { method: 'POST' });
      const rz = new window.Razorpay({
        key: o.keyId, order_id: o.orderId, amount: o.amount, currency: o.currency, name: o.name, description: o.description,
        prefill: { contact: o.contact || '' }, theme: { color: '#4a1677' },
        handler: async (r) => {
          try { onClaimed(await api('/api/customer/bookings/' + booking.customerKey + '/razorpay/verify', { method: 'POST', body: r })); note(L('paidOnline')); }
          catch (e) { onError(e); }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rz.on('payment.failed', (r) => { setBusy(false); api('/api/v21/pay/' + booking.customerKey + '/failed', { method: 'POST' }).catch(() => {});   /* V2.1: failure SMS */ onError({ code: 'PAY_FAILED', message: (r && r.error && r.error.description) || 'Payment failed' }); });
      rz.open();
    } catch (e) { setBusy(false); onError(e); }
  };

  const showPayees = () => { const el = document.querySelector('.card.pay .payees'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  // V7.3 (owner): no "I paid Rs 1" button. Opening the Rs 1 test registers it for the hotel at once ("Rs 1 received / not received" in Hotel admin);
  // if the Rs 1 really arrived the hotel confirms it and Rs 1 is taken off the final bill. Not arrived = nothing is deducted.
  const startTest = async () => { setTesting(true); if (rState === 'NONE') { try { await rs1.claim(''); } catch (e) { /* the box stays; the hotel can still confirm by token */ } } };
  const canTest = eligible(booking.grandTotal) && rState === 'NONE';
  const testBoxOpen = testing && eligible(booking.grandTotal) && rState !== 'CONFIRMED';

  return (
    <div className="card pay">
      <button className="cta gold pay-now" type="button" onClick={showPayees}>{rt(lang, 'payNow')}</button>{/* V4.0 */}
      {/* V3.2: <h2>{L('payUpi')} <span className="pay-amount">{money(booking.grandTotal)}</span></h2> */}
      <h2>{L('payUpi')} <span className="pay-amount">{'₹' + Number(amount).toFixed(0)}</span></h2>
      {(rState === 'CONFIRMED') && (
        <div className="retest-sum" dir="ltr">
          <div><span>{rt(lang, 'bill')}</span><b>{money(booking.grandTotal)}</b></div>
          <div className="less"><span>{rt(lang, 'less')}</span><b>- ₹1</b></div>
          <div className="netl"><span>{rt(lang, 'netL')}</span><b>{'₹' + Number(amount).toFixed(0)}</b></div>
          <p className="muted">{rt(lang, 'ok')}</p>
        </div>
      )}
      {rState === 'CLAIMED' && !testing && <p className="muted retest-wait">{rt(lang, 'wait')}</p>}
      {canTest && !testing && <button className="ghost small" type="button" onClick={startTest}>{rt(lang, 'test')}</button>}
      {testBoxOpen && (
        <div className="retest-box">
          <p className="muted">{rt(lang, 'how')}</p>
          <button className="ghost small" type="button" onClick={() => setTesting(false)}>×</button>
        </div>
      )}
      {razorpay && <>
        <button className="cta wide-pay" disabled={busy} onClick={payOnline}>{L('payOnline')}</button>
        <p className="muted">{L('orPayUpi')}</p>
      </>}
      {!razorpay && <p className="muted">{L('payToMobile')}</p>}
      <div className={(payees || []).length > 1 ? 'payees' : 'payees one'}>
        {(payees || []).map((p) => <Payee key={p.mobile} p={p} amount={amount} tn={note_} L={L} />)}
      </div>
      <label className="field"><span>{L('upiRef')}</span><input inputMode="numeric" value={ref} onChange={(e) => setRef(e.target.value)} dir="ltr" /></label>
      <button className="cta go" disabled={busy} onClick={() => claim(null)}>{L('iHavePaid')}</button>
    </div>
  );
}

function Payee({ p, amount, tn, L }) {
  const link = p.vpa ? 'upi://pay?pa=' + encodeURIComponent(p.vpa) + '&pn=' + encodeURIComponent('Surya Fish Adda (' + p.name + ')')
    + '&am=' + amount + '&cu=INR&tn=' + encodeURIComponent(tn) : null;
  const svg = useMemo(() => {
    if (!link) return null;
    const q = qrcode(0, 'M');
    q.addData(link);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }, [link]);
  const digits = p.mobile.replace(/^\+91/, '');
  const copy = () => {
    try { navigator.clipboard.writeText(digits); } catch (e) { /* old browser */ }
    note(digits, null, { silent: true });
  };
  return (
    <div className="payee">
      <div className="payee-name">{p.name}</div>
      <div className="payee-mobile" dir="ltr">{digits.slice(0, 5)} {digits.slice(5)}</div>
      <button className="ghost small" onClick={copy}>{L('copy')}</button>
      {link && <a className="cta small" href={link}>{L('openUpiApp')}</a>}
      {svg && <div className="qr" dangerouslySetInnerHTML={{ __html: svg }} />}
    </div>
  );
}
