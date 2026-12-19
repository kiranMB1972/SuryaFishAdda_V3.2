import React, { useEffect, useState } from 'react';
import { api, money } from '../lib/api.js';
import { info as note, error as fail } from '../lib/notify.js';
import { useDay, setStatus, markPaid, isoOf } from '../lib/useDay.js';
import TokenChit from '../components/TokenChit.jsx';
import RetestAdmin from '../features/retest/RetestAdmin.jsx';   // V4.0: Rs 1 UPI test answers
import { isBulkBooking } from '../features/bulk-order/bulk.js';   // V2.1

/** Counter at the hotel (offline orders, condition 4): tap dishes, give the token, serve and take payment. */
export default function Counter({ session }) {
  const [menu, setMenu] = useState([]);
  const [cart, setCart] = useState({});
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [payment, setPayment] = useState('CASH');
  const [last, setLast] = useState(null);
  const [busy, setBusy] = useState(false);
  const [list] = useDay(session);

  useEffect(() => { api('/api/menu?lang=en').then(setMenu).catch((e) => fail(e.message)); }, []);
  const lines = Object.keys(cart).filter((c) => cart[c] > 0).map((c) => ({ code: c, qty: cart[c] }));
  const total = lines.reduce((s, l) => { const m = menu.find((x) => x.code === l.code); return s + (m ? m.price * l.qty : 0); }, 0);
  const bump = (c, d) => setCart((x) => ({ ...x, [c]: Math.max(0, Math.min(50, (x[c] || 0) + d)) }));

  const book = async () => {
    setBusy(true);
    try {
      const b = await api('/api/staff/orders', { method: 'POST', body: { items: lines, phone: phone || null, customerName: name || null, payment, lang: 'en' } });
      setLast(b); setCart({}); setPhone(''); setName('');
      note('Token number ' + b.tokenNo + ' booked.');                                // shown and spoken
    } catch (e) { fail(e.message); } finally { setBusy(false); }
  };

  const open = list.filter((b) => b.status !== 'SERVED' && b.status !== 'DELIVERED' && b.status !== 'CANCELLED');
  return (
    <section className="staff">
      <h1>Counter</h1>
      <div className="counter-layout">
        <div className="card">
          <div className="tiles">
            {menu.map((m) => (
              <button key={m.code} className={cart[m.code] ? 'tile on' : 'tile'} onClick={() => bump(m.code, 1)} onContextMenu={(e) => { e.preventDefault(); bump(m.code, -1); }}>
                <span>{m.nameEn}</span><b>{money(m.price)}</b>{cart[m.code] ? <i>{cart[m.code]}</i> : null}
              </button>
            ))}
          </div>
          <p className="muted">Tap a dish to add one. Right-click a dish, or use −1 in the order list, to take one off.</p>
        </div>
        <aside className="card">
          <ul className="cart-lines">{lines.map((l) => <li key={l.code}><span>{l.qty} × {(menu.find((m) => m.code === l.code) || {}).nameEn}</span><button className="link" onClick={() => bump(l.code, -1)}>−1</button></li>)}</ul>
          <div className="sum"><div className="sum-total"><span>Total</span><span>{money(total)}</span></div></div>
          <label className="field"><span>Mobile number (optional)</span><input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" /></label>
          <label className="field"><span>Name (optional)</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="field"><span>Payment</span>
            <select value={payment} onChange={(e) => setPayment(e.target.value)}><option value="CASH">Cash</option><option value="UPI">UPI</option></select>
          </label>
          <button className="cta" disabled={busy || !lines.length} onClick={book}>Book and give token</button>
          {last && <TokenChit booking={last} label="Token" />}
        </aside>
      </div>

      <RetestAdmin />{/* V4.0 */}
      <div className="card">
        <h2>Open orders today ({open.length})</h2>
        <table className="tbl">
          <thead><tr><th>Token</th><th>Time</th><th>Type</th><th>Items</th><th>Total</th><th>Status</th><th>Paid</th><th /></tr></thead>
          <tbody>
            {open.map((b) => (
              <tr key={b.tokenNo}>
                <td className="tok">{b.tokenNo}</td><td>{b.bookedAt.slice(12, 20)}</td><td>{b.mode === 'ONLINE' ? 'Delivery' : 'At hotel'}</td>
                <td>{b.items.map((i) => i.qty + '× ' + i.nameEn).join(', ')}</td><td>{money(b.grandTotal)}</td><td>{b.status}{isBulkBooking(b) && !b.paid ? ' · BULK, pay first' : ''}</td>
                <td>{b.paid ? 'Yes' : b.paymentClaimed ? 'UPI claimed' + (b.upiRef ? ' (' + b.upiRef + ')' : '') : 'No'}</td>
                <td className="acts">
                  {b.paymentClaimed && !b.paid && <button className="small danger" onClick={() => api('/api/admin/v21/pay/' + isoOf(b.businessDate) + '/' + b.tokenNo + '/not-received', { method: 'POST' }).then(() => note('Marked: payment not received')).catch((e) => fail(e.message))}>Not received</button>}{/* V2.1 */}
                  {!b.paid && <button className="small" onClick={() => markPaid(b, b.paymentClaimed ? 'UPI' : b.paymentMethod).catch((e) => fail(e.message))}>Mark paid</button>}
                  {b.mode !== 'ONLINE' && b.status === 'READY' && <button className="small go" onClick={() => setStatus(b, 'SERVED').catch((e) => fail(e.message))}>Served</button>}
                  <button className="small danger" onClick={() => { if (window.confirm('Cancel token ' + b.tokenNo + '?')) setStatus(b, 'CANCELLED').catch((e) => fail(e.message)); }}>Cancel</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
