// Small fetch wrapper: adds the login token, turns server errors into {code, message}.
const KEY = 'fishadda.session';

export function loadSession() {
  try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; }
}
export function saveSession(s) {
  try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch (e) { /* private mode */ }
}

// V2.2 run-log: the page reports failed calls (the server logs every call itself)
const ui = (k, a, d, ms) => { try { window.dispatchEvent(new CustomEvent('fishadda:log', { detail: { k, a, d, ms } })); } catch (e) { /* logging never breaks the page */ } };   // V2.2 run-log

export class ApiError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

export async function api(path, { method = 'GET', body, token } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const s = token !== undefined ? token : (loadSession() || {}).token;
  if (s) headers['X-Auth-Token'] = s;
  let res;
  try {
    res = await fetch(path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch (e) {
    ui('w', 'api-network', method + ' ' + String(path).split('?')[0] + ' - no connection');
    throw new ApiError(0, 'NETWORK', 'No connection to the hotel server');
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
  if (!res.ok) {
    ui(res.status >= 500 ? 'e' : 'w', 'api-refused', method + ' ' + String(path).split('?')[0] + ' -> ' + res.status + ' ' + ((data && data.code) || ''));   // V2.2
    if (res.status === 401) saveSession(null);
    throw new ApiError(res.status, (data && data.code) || 'HTTP_' + res.status, (data && data.message) || res.statusText);
  }
  return data;
}

export const money = (v) => '₹' + Number(v || 0).toFixed(0);
export const todayIso = () => {
  const d = new Date(Date.now() + (330 + new Date().getTimezoneOffset()) * 60000); // India date on any PC clock zone
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
