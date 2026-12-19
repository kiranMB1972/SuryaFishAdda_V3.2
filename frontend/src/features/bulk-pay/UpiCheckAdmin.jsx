import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { info as note, error as fail } from '../../lib/notify.js';
import UpiQr from './UpiQr.jsx';
import './bulk-pay.css';

const L = (k) => ({ copy: 'Copy number', openUpiApp: 'Open UPI app', scanQr: 'Scan with any UPI app' }[k] || k);

/** Admin tab "UPI check": the UPI id of each payee, the one-time Rs 1 test, and what it means. */
export default function UpiCheckAdmin() {
  const [st, setSt] = useState(null);
  const [edit, setEdit] = useState({});
  const load = () => api('/api/v21/upi').then((r) => setSt(r.upi)).catch((e) => fail(e.message));
  useEffect(() => { load(); const id = setInterval(() => { if (!document.hidden) load(); }, 5000); return () => clearInterval(id); }, []);
  const act = (path, body, msg) => api(path, { method: 'POST', body }).then((r) => { setSt(r); note(msg, null, { lang: 'en' }); }).catch((e) => fail(e.message, null, { lang: 'en' }));
  if (!st) return <div className="card"><p className="muted">Loading...</p></div>;
  return (
    <div className="card upi-admin">
      <h2>UPI check (Rs 1, once)</h2>
      <p className="muted">A QR code needs a UPI ID (like 9986100110@ybl), not just a mobile number. Open your UPI app, look at your profile for the exact ID, type it below and press Save.
        Then pay Rs 1 from another phone with the QR. When the Rs 1 is in your bank, press "Rs 1 arrived". Bulk orders then show the real amount.</p>
      {st.payees.map((p) => (
        <div key={p.mobile} className="upi-row">
          <div className="upi-info">
            <b>{p.name}</b> <span dir="ltr">{p.mobile}</span>
            <span className={p.verified ? 'upi-badge ok' : 'upi-badge'}>{p.verified ? 'Rs 1 check PASSED' : 'Rs 1 check pending'}</span>
            <div className="muted">UPI ID source: {p.source === 'ADMIN' ? 'typed here' : p.source === 'SECRETS' ? 'secrets file' : p.source === 'GUESS' ? 'first guess (mobile@upi) - please type the exact one' : 'none'}</div>
            <div className="row wrap">
              <label className="field inline grow"><span>UPI ID</span>
                <input dir="ltr" value={edit[p.mobile] != null ? edit[p.mobile] : (p.vpa || '')} onChange={(e) => setEdit({ ...edit, [p.mobile]: e.target.value })} placeholder="name@bank" />
              </label>
              <button className="small" onClick={() => act('/api/admin/v21/upi/vpa', { mobile: p.mobile, vpa: edit[p.mobile] != null ? edit[p.mobile] : (p.vpa || '') }, 'UPI ID saved.')}>Save</button>
            </div>
            <div className="row">
              <button className="small go" disabled={!p.vpa} onClick={() => act('/api/admin/v21/upi/verified', { mobile: p.mobile, ok: true }, 'Rs 1 check passed. SMS sent.')}>Rs 1 arrived</button>
              <button className="small danger" disabled={!p.vpa} onClick={() => act('/api/admin/v21/upi/verified', { mobile: p.mobile, ok: false }, 'Marked: Rs 1 did not arrive. SMS sent.')}>Rs 1 did not arrive</button>
            </div>
          </div>
          {p.vpa && <UpiQr payee={p} amount={1} tn="Surya Fish Adda UPI check" L={L} />}
        </div>
      ))}
    </div>
  );
}
