import { useEffect, useRef, useState } from 'react';
import { api, todayIso } from './api.js';
import { live } from './stream.js';
import { error as fail } from './notify.js';

/** Today's bookings for the admin screens, kept fresh by live events (SSE) or polling on old browsers. */
export function useDay(session, onEvent, path) {
  const [list, setList] = useState([]);
  const cb = useRef(onEvent);
  cb.current = onEvent;
  const url = path || ('/api/staff/bookings?date=' + todayIso());
  const load = () => api(url).then(setList).catch((e) => fail(e.message));
  useEffect(() => {
    load();
    let pending = null;
    const stop = live(session && session.token, (type, data) => {
      if (cb.current) cb.current(type, data);
      if (!pending) pending = setTimeout(() => { pending = null; load(); }, 300);   // many events -> one reload
    }, load);
    return () => { stop(); if (pending) clearTimeout(pending); };
  }, [url]);
  return [list, load, setList];
}

export async function setStatus(b, status) {
  const day = isoOf(b.businessDate);
  return api((b.mode === 'ONLINE' && (status === 'OUT_FOR_DELIVERY' || status === 'DELIVERED') ? '/api/delivery' : '/api/staff')
    + '/bookings/' + day + '/' + b.tokenNo + '/status', { method: 'POST', body: { status } });
}

export async function markPaid(b, method) {
  return api('/api/staff/bookings/' + isoOf(b.businessDate) + '/' + b.tokenNo + '/paid', { method: 'POST', body: { method } });
}

const MON = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
/** "07-Dec-2026" -> "2026-12-07" */
export function isoOf(d) { const p = String(d).split('-'); return p[2] + '-' + MON[p[1]] + '-' + p[0]; }
