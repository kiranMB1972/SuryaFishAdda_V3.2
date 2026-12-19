import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { summary, tone, actionLabel, approvable } from './dispatchAdmin.js';

/** V4.1 Hotel admin "Messages": how SMS / e-mail / WhatsApp are going, failed ones, and advice that the admin approves with one tap. Polls every 10 s while visible. */
export default function DispatchAdmin() {
  const [s, setS] = useState(null);
  const [note, setNote] = useState('');
  const load = () => api('/api/staff/v41/dispatch').then(setS).catch(() => {});
  useEffect(() => { load(); const t = setInterval(() => { if (!document.hidden) load(); }, 10000); return () => clearInterval(t); }, []);
  const apply = (action) => api('/api/staff/v41/dispatch/apply', { method: 'POST', body: { action } }).then((r) => { setNote(r.result); load(); }).catch(() => {});
  if (!s || !s.enabled) return null;
  return (
    <div className={'card dispatch-admin tone-' + tone(s.counts)}>
      <h3>Messages (SMS / e-mail / WhatsApp)</h3>
      <p>{summary(s.counts)} <span className="muted">- ready: {(s.ready || []).join(', ') || 'none (log only)'}</span></p>
      {(s.advice || []).map((a) => <p key={a.action}>💡 {a.text} {approvable(a.action) && <button className="small" onClick={() => apply(a.action)}>{actionLabel(a.action)}</button>}</p>)}
      {(s.recent || []).slice(0, 6).map((m) => <p key={m.id} className="muted">{m.status} {m.to} ({m.kind}, {m.tries} tries) {m.error} <button className="small" onClick={() => apply('resend:' + m.id)}>Resend</button></p>)}
      {note && <p className="muted">{note}</p>}
    </div>
  );
}
