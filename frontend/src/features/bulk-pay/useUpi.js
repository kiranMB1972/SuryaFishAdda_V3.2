import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { DEFAULT_LIMITS } from '../bulk-order/bulk.js';

/** The UPI ids / Rs 1 check state / bulk limits from the Java service. poll = ask again every 4 s (only while the tab is visible). */
export function useUpi(poll) {
  const [state, setState] = useState({ upi: null, limits: DEFAULT_LIMITS });
  useEffect(() => {
    let live = true;
    const load = () => api('/api/v21/upi').then((r) => {
      if (live && r) setState({ upi: r.upi, limits: { normalMax: r.normalMax, bulkFrom: r.bulkFrom, maxQty: r.maxQty } });
    }).catch(() => {});
    load();
    const id = poll ? setInterval(() => { if (!document.hidden) load(); }, 4000) : null;
    return () => { live = false; if (id) clearInterval(id); };
  }, [!!poll]);
  return { ...state, reload: () => api('/api/v21/upi').then((r) => r && setState({ upi: r.upi, limits: { normalMax: r.normalMax, bulkFrom: r.bulkFrom, maxQty: r.maxQty } })).catch(() => {}) };
}
