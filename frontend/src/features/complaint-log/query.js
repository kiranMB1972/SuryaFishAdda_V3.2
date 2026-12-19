// Feature: complaint-log (V2.4) - pure helpers (tested): the request address and the words of the summary.
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const todayText = (d) => { const x = d || new Date(); return (x.getDate() < 10 ? '0' : '') + x.getDate() + '-' + MON[x.getMonth()] + '-' + x.getFullYear(); };

export function complaintQuery(day, token, words, window) {
  const p = ['day=' + encodeURIComponent(String(day || '').trim())];
  const tk = String(token == null ? '' : token).replace(/[^0-9]/g, '');
  if (tk) p.push('token=' + tk);
  const w = String(words || '').trim();
  if (w) p.push('words=' + encodeURIComponent(w.slice(0, 80)));
  p.push('window=' + (Number(window) > 0 ? Math.min(120, Math.round(Number(window))) : 15));
  return '/api/admin/v24/complaint?' + p.join('&');
}

/** One sentence the admin can read out to the customer / the owner. */
export function verdict(r, token) {
  if (!r) return '';
  const e = (r.problems || []).filter((l) => l.level === 'ERROR').length, w = (r.problems || []).length - e;
  const who = token ? 'Token ' + token : 'This search';
  if (token && (!r.order || r.order.length === 0)) return who + ' is not in the logs of that day. Check the day and the token number (or try the customer\'s words).';
  if (e === 0 && w === 0) return who + ': no problem was logged around it. The app worked normally - the complaint is probably about the kitchen or the delivery.';
  return who + ': ' + e + ' error(s) and ' + w + ' warning(s) were logged around it - see "Problems around it" below.';
}
