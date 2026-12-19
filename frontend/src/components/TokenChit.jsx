import React from 'react';
import { money } from '../lib/api.js';

/** The token slip - the one big, bold thing in the app. */
export default function TokenChit({ booking, label, statusText, names, totalLabel, hideTotal }) {
  if (!booking) return null;
  return (
    <div className="chit">
      <div className="chit-label">{label}</div>
      <div className="chit-number">{booking.tokenNo}</div>
      <div className="chit-stamp">{booking.bookedAt}</div>
      {statusText && <div className="chit-status">{statusText}</div>}
      <ul className="chit-items">
        {booking.items.map((i) => (
          <li key={i.code}><span>{i.qty} × {(names && names[i.code]) || i.nameEn}</span><span>{money(i.lineTotal)}</span></li>
        ))}
      </ul>
      {!hideTotal && <div className="chit-total"><span>{totalLabel || 'Total'}</span><span>{money(booking.grandTotal)}</span></div>}
    </div>
  );
}
