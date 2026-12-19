import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';

/** Hotel admin: Rs 1 UPI tests waiting for "received" / "not received". Polls every 8 s, only while the tab is visible. */
const todayIN = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export default function RetestAdmin({ day: dayProp }) {
  const day = dayProp || todayIN();
  const [list, setList] = useState([]);
  const load = () => api('/api/staff/v4/retest?date=' + day).then(setList).catch(() => {});
  useEffect(() => { load(); const t = setInterval(() => { if (!document.hidden) load(); }, 8000); return () => clearInterval(t); }, [day]);   // eslint-disable-line react-hooks/exhaustive-deps
  const answer = (t, yes) => api('/api/staff/v4/retest/' + day + '/' + t + (yes ? '/confirm' : '/reject'), { method: 'POST' }).then(load).catch(() => {});
  if (!list.length) return null;
  return (
    <div className="card retest-admin">
      <h3>Rs 1 UPI test - check your bank</h3>
      {list.map((r) => (
        <p key={r.tokenNo}>Token <b>{r.tokenNo}</b> {r.upiRef ? '(ref ' + r.upiRef + ') ' : ''}
          <button className="small" onClick={() => answer(r.tokenNo, true)}>Rs 1 received</button>{' '}
          <button className="small danger" onClick={() => answer(r.tokenNo, false)}>Not received</button></p>
      ))}
    </div>
  );
}
