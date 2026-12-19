import React, { useMemo } from 'react';
import qrcode from 'qrcode-generator';
import { upiLink } from './logic.js';
import { info as note } from '../../lib/notify.js';
import './bulk-pay.css';

/** One payee: name, number, copy, "open UPI app" and the QR code for `amount` (the standard UPI link, readable by every UPI app). */
export default function UpiQr({ payee, amount, tn, L }) {
  const link = useMemo(() => upiLink(payee.vpa, 'Surya Fish Adda (' + payee.name + ')', amount, tn), [payee.vpa, payee.name, amount, tn]);
  const svg = useMemo(() => {
    if (!link) return null;
    const q = qrcode(0, 'M');
    q.addData(link);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }, [link]);
  const d = String(payee.mobile || '').replace(/^\+91/, '').replace(/[^0-9]/g, '');
  const copy = () => { try { navigator.clipboard.writeText(d); } catch (e) { /* old browser */ } note(d, null, { silent: true }); };
  return (
    <div className="payee upiqr">
      <div className="payee-name">{payee.name}</div>
      <div className="payee-mobile" dir="ltr">{d.slice(0, 5)} {d.slice(5)}</div>
      {payee.vpa && <div className="upiqr-id" dir="ltr">{payee.vpa}</div>}
      <button className="ghost small" onClick={copy}>{L('copy')}</button>
      {link && <a className="cta small" href={link}>{L('openUpiApp')}</a>}
      {svg && <div className="qr" aria-label={L('scanQr')} dangerouslySetInnerHTML={{ __html: svg }} />}
      {svg && <div className="muted upiqr-amt" dir="ltr">₹{Number(amount).toFixed(Number(amount) % 1 ? 2 : 0)}</div>}
    </div>
  );
}
