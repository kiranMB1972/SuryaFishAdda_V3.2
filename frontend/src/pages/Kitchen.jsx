import React from 'react';
import { speak } from '../lib/voice.js';
import { error as fail, info as note } from '../lib/notify.js';
import { useDay, setStatus } from '../lib/useDay.js';
import { isBulkBooking } from '../features/bulk-order/bulk.js';   // V2.1

/** Kitchen board: new -> cooking -> ready. New orders and "ready" are announced by voice. */
export default function Kitchen({ session }) {
  const [list] = useDay(session, (type, b) => {
    if (type === 'booking-created' && b) note('New order: token ' + b.tokenNo);      // shown and spoken
  });
  const col = (st) => list.filter((b) => b.status === st);
  const move = (b, to) => setStatus(b, to).then(() => { if (to === 'READY') speak('Token ' + b.tokenNo + ' is ready', 'en'); }).catch((e) => fail(e.message));
  const Card = ({ b, next, label }) => (
    <div className={'kcard ' + (b.mode === 'ONLINE' ? 'k-online' : 'k-hotel')}>
      <div className="kcard-top"><b>{b.tokenNo}</b><span>{b.mode === 'ONLINE' ? 'Delivery' : 'At hotel'} {b.bookedAt.slice(12, 17)}</span></div>
      <ul>{b.items.map((i) => <li key={i.code}><b>{i.qty}</b> {i.nameEn}</li>)}</ul>
      {isBulkBooking(b) && !b.paid && <div className="muted"><b>BULK - unpaid.</b> Cooking starts after payment.</div>}{/* V2.1 */}
      {next && <button className="cta small" disabled={isBulkBooking(b) && !b.paid && b.status === 'CONFIRMED'} onClick={() => move(b, next)}>{label}</button>}
    </div>
  );
  return (
    <section className="staff">
      <h1>Kitchen</h1>
      <div className="kboard">
        <div><h2>New ({col('CONFIRMED').length})</h2>{col('CONFIRMED').map((b) => <Card key={b.tokenNo} b={b} next="PREPARING" label="Start cooking" />)}</div>
        <div><h2>Cooking ({col('PREPARING').length})</h2>{col('PREPARING').map((b) => <Card key={b.tokenNo} b={b} next="READY" label="Ready" />)}</div>
        <div><h2>Ready ({col('READY').length})</h2>{col('READY').map((b) => <Card key={b.tokenNo} b={b} />)}</div>
      </div>
    </section>
  );
}
