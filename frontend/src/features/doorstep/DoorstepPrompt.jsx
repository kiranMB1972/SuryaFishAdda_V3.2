import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { info as note } from '../../lib/notify.js';
import { needsPrompt, words, DONE } from './doorstep.js';
import './doorstep.css';

/** V4.2.2: under the token card - once the order is paid, a glowing button asks the customer to confirm the exact door. */
export default function DoorstepPrompt({ booking, lang }) {
  const w = words(lang);
  const [state, setState] = useState('NONE');
  const key = booking && booking.customerKey, paid = !!(booking && booking.paid);
  useEffect(() => {
    if (!key || !paid || booking.mode !== 'ONLINE') return undefined;
    let dead = false;
    api('/api/v42/doorstep/' + key).then((v) => { if (!dead) setState(v.state); }).catch(() => {});
    return () => { dead = true; };
  }, [key, paid]);                                                      // eslint-disable-line react-hooks/exhaustive-deps
  const ask = needsPrompt(booking, state);
  useEffect(() => { if (ask) note(w.paid, 8000); }, [ask]);              // eslint-disable-line react-hooks/exhaustive-deps
  if (booking && paid && DONE.indexOf(state) >= 0) return <p className="door-ok">📍 {w.ok}</p>;
  if (!ask) return null;
  return <button type="button" className="cta door-ask" onClick={() => { window.location.hash = '#/where/' + key; }}>📍 {w.btn}</button>;
}
