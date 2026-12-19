import React, { useEffect, useState } from 'react';
import { view, topFor } from './tokenFloat.js';
import useRetest from '../retest/useRetest.js';
import './token-float.css';

/**
 * V4.0: the small hovering token card (replaces the big TokenChit slip on the token screen; TokenChit stays for the counter).
 * Top right, below the Hotel admin link. A round chip "#7"; hover / focus / tap opens the details. The Pay panel moves up under it.
 */
export default function TokenFloat({ booking, label, statusText, billText, dateText, netText }) {
  const [open, setOpen] = useState(false);
  const [top, setTop] = useState(64);
  useEffect(() => {
    const h = document.querySelector('header.top');
    const place = () => setTop(topFor(h ? h.getBoundingClientRect().bottom : 0));
    place(); window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, []);
  const rs = useRetest(booking && booking.customerKey, !!booking && !booking.paid);   // net amount follows the confirmed Rs 1
  const v = view(booking, rs.state, statusText, '');
  if (!v) return null;
  return (
    <aside className={'token-float' + (open ? ' open' : '')} style={{ top }} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" className="tf-chip" aria-expanded={open} aria-label={label + ' ' + v.token} onClick={() => setOpen((o) => !o)} onFocus={() => setOpen(true)}>
        <small>{label}</small><b>{v.chip}</b>
      </button>
      <div className="tf-box" role="status">
        <div className="tf-row"><span>{label}</span><b>{v.token}</b></div>
        <div className="tf-row"><span>{dateText}</span><b>{v.date}</b></div>
        <div className="tf-row"><span>Status</span><b>{v.status}</b></div>
        <div className="tf-row"><span>{netText}</span><b>₹{v.net}</b></div>
        {v.billUrl && <a className="tf-bill" href={v.billUrl} target="_blank" rel="noopener noreferrer">{billText}</a>}
      </div>
    </aside>
  );
}
