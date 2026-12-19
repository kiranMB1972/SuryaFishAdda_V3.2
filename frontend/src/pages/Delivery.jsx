import React, { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { money } from '../lib/api.js';
import { error as fail, info as note } from '../lib/notify.js';
import DeliveryMap from '../features/locator/DeliveryMap.jsx';   // V4.2
import { useDay, setStatus, markPaid } from '../lib/useDay.js';

/** Online orders to deliver: address, map, call, picked up, delivered (cash collected). */
export default function Delivery({ session, hotel }) {
  // V4.2.2: a customer confirmed / corrected the door-step -> flash it here and mark the order
  const [tick, setTick] = useState(0), [doors, setDoors] = useState({});
  const [list] = useDay(session, (type, data) => { if (type === 'doorstep-confirmed') { setTick((n) => n + 1); if (data && data.text) note(data.text, 10000, { lang: 'en' }); } }, '/api/delivery/bookings');
  const keys = list.map((b) => b.customerKey).filter(Boolean).join(',');
  useEffect(() => { if (keys) api('/api/staff/v42/doorstep?keys=' + keys).then(setDoors).catch(() => {}); }, [keys, tick]);
  return (
    <section className="staff">
      <h1>Delivery</h1>
      {list.length > 0 && <DeliveryMap orders={list} hotel={hotel} />}   {/* V4.2 */}
      {list.length === 0 && <div className="card"><p className="muted">No online orders to deliver right now.</p></div>}
      <div className="dlist">
        {list.map((b) => (
          <div key={b.tokenNo} className="card dcard">
            <div className="kcard-top"><b>{b.tokenNo}</b><span>{b.status}</span></div>
            <p>{b.customerName ? b.customerName + ', ' : ''}<a href={'tel:' + b.phone}>{b.phone}</a></p>
            <p>{b.addressText}{b.landmark ? ' (near ' + b.landmark + ')' : ''}</p>
            {doors[b.customerKey] && <p className={'door-' + doors[b.customerKey]}>{doors[b.customerKey] === 'CONFIRMED' ? '📍 Door confirmed by the customer' : doors[b.customerKey] === 'CORRECTED' ? '📍 Door pin corrected by the customer - use this pin' : '📍 Door confirmation asked'}</p>}
            {b.mapsLink && <p><a href={b.mapsLink} target="_blank" rel="noreferrer">Open in Google Maps{b.distanceKm != null ? ' (' + b.distanceKm + ' km)' : ''}</a></p>}
            <p>{b.items.map((i) => i.qty + '× ' + i.nameEn).join(', ')}</p>
            <p><b>{money(b.grandTotal)}</b> {b.paid ? 'paid' : b.paymentClaimed ? 'UPI claimed - check bank' : 'collect cash'}</p>
            <div className="row">
              {b.status === 'READY' && <button className="cta small" onClick={() => setStatus(b, 'OUT_FOR_DELIVERY').catch((e) => fail(e.message))}>Picked up</button>}
              {b.status === 'OUT_FOR_DELIVERY' && <button className="cta small go" onClick={() => setStatus(b, 'DELIVERED').catch((e) => fail(e.message))}>Delivered</button>}
              {!b.paid && <button className="ghost small" onClick={() => markPaid(b, b.paymentClaimed ? 'UPI' : 'CASH_ON_DELIVERY').catch((e) => fail(e.message))}>Mark paid</button>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
