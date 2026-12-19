import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api.js';
import { pollMs, stateOf } from './retest.js';

/** The Rs 1 test of one booking: state + net from the server, re-asked every few seconds only while the hotel has to answer. */
export default function useRetest(key, enabled) {
  const [v, setV] = useState(null);
  const timer = useRef(null);
  const load = useCallback(() => api('/api/v4/retest/' + key).then(setV).catch(() => {}), [key]);
  useEffect(() => { if (enabled && key) load(); }, [enabled, key, load]);
  useEffect(() => {
    clearInterval(timer.current);
    const ms = enabled && v ? pollMs(v.state) : 0;
    if (ms) timer.current = setInterval(() => { if (!document.hidden) load(); }, ms);
    return () => clearInterval(timer.current);
  }, [enabled, v && v.state, load]);   // eslint-disable-line react-hooks/exhaustive-deps
  const claim = (upiRef) => api('/api/v4/retest/' + key + '/claim', { method: 'POST', body: { upiRef: upiRef || null } }).then((r) => { setV(r); return r; });
  return { v, state: stateOf(v && v.state), claim, reload: load };
}
