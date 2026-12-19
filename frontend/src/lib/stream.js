// Live updates: Server-Sent Events where the browser has them, otherwise polling (old browsers).
// onEvent(type, data) is called for each event; onTick() every pollMs when polling.
export function live(token, onEvent, onTick, pollMs = 5000, types) {
  let es = null;
  let timer = null;
  let closed = false;
  const poll = () => { if (!timer && onTick) timer = setInterval(() => onTick(), pollMs); };
  if (typeof window.EventSource === 'function' && token) {
    try {
      es = new EventSource('/api/stream?token=' + encodeURIComponent(token));
      (types || ['booking-created', 'booking-status', 'upi-claimed', 'booking-paid', 'pending-cancelled', 'watch-alert', 'db-status', 'doorstep-confirmed']).forEach((type) =>
        es.addEventListener(type, (e) => { try { onEvent(type, JSON.parse(e.data)); } catch (x) { onEvent(type, null); } }));
      es.onerror = () => { if (!closed && es && es.readyState === 2) poll(); }; // closed for good -> poll
    } catch (e) { poll(); }
  } else poll();
  // safety net: a slow poll even with SSE (missed events after a sleep / network blip)
  const slow = onTick ? setInterval(() => onTick(), Math.max(pollMs * 6, 30000)) : null;
  return () => { closed = true; if (es) es.close(); if (timer) clearInterval(timer); if (slow) clearInterval(slow); };
}
