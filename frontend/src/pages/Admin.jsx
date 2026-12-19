import React, { useEffect, useState } from 'react';
import { api, money, todayIso, loadSession } from '../lib/api.js';
import { info as note, warn, error as fail } from '../lib/notify.js';
import { useDay, setStatus, markPaid } from '../lib/useDay.js';
import { LANGS } from '../lib/i18n.js';
import { speak, welcomeVoice, stopSpeaking } from '../lib/voice.js';
import ProcessLogTab from '../features/process-log/ProcessLogTab.jsx';   // V2.0
import UpiCheckAdmin from '../features/bulk-pay/UpiCheckAdmin.jsx';       // V2.1
import ComplaintLogTab from '../features/complaint-log/ComplaintLogTab.jsx';   // V2.4
import RadioAdminTab from '../features/devotional-radio/RadioAdminTab.jsx';   // V2.4
import AirAdminTab from '../features/radio-air/AirAdminTab.jsx';             // V3.1: AIR by state + YouTube songs links
import DispatchAdmin from '../features/dispatch-admin/DispatchAdmin.jsx';   // V4.1: message delivery panel
import RetestAdmin from '../features/retest/RetestAdmin.jsx';   // V4.0: Rs 1 UPI test answers
import PronounceAdminTab from '../features/pronounce/PronounceAdminTab.jsx';   // V3.0

const TABS = [['today', 'Today'], ['menu', 'Menu and prices'], ['welcome', 'Welcome speech'], ['social', 'Share and social'],
  ['expenses', 'Expenses'], ['report', 'Profit / loss'], ['logins', 'Admin logins'], ['plog', 'Process log'], ['upi', 'UPI check'], ['complaint', 'Complaint log'], ['radio', 'Radio'], ['pronounce', 'Pronunciation'], ['air', 'AIR & songs']];   // V3.1: AIR (state-wise) and YouTube songs   // V3.0: pronunciation   // V2.1: 'UPI check'; V2.4: complaint log, radio

export default function Admin({ session }) {
  // V2.4: the header link "Complaint log" opens its tab directly (sessionStorage + window event)
  const [tab, setTab] = useState(() => { try { const t0 = sessionStorage.getItem('fishadda.adminTab'); sessionStorage.removeItem('fishadda.adminTab'); return t0 || 'today'; } catch (e) { return 'today'; } });
  useEffect(() => { const on = (e) => { if (e.detail) setTab(e.detail); }; window.addEventListener('fishadda:admin-tab', on); return () => window.removeEventListener('fishadda:admin-tab', on); }, []);
  return (
    <section className="staff">
      <h1>Admin</h1>
      <div className="tabs" role="tablist">
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'tab on' : 'tab'} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === 'today' && <Today session={session} />}
      {tab === 'menu' && <Menu />}
      {tab === 'welcome' && <WelcomeEditor />}
      {tab === 'social' && <Social />}
      {tab === 'expenses' && <Expenses />}
      {tab === 'report' && <Report />}
      {tab === 'logins' && <Logins />}
      {tab === 'plog' && <ProcessLogTab />}
      {tab === 'upi' && <UpiCheckAdmin />}                {/* V2.1 */}
      {tab === 'complaint' && <ComplaintLogTab />}        {/* V2.4 */}
      {tab === 'air' && <AirAdminTab />}                  {/* V3.1 */}
      {tab === 'radio' && <RadioAdminTab />}              {/* V2.4 */}
      {tab === 'pronounce' && <PronounceAdminTab />}      {/* V3.0 */}
    </section>
  );
}

const STATUSES = ['CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'SERVED', 'CANCELLED'];

function Today({ session }) {
  const [day, setDay] = useState(todayIso());
  const [list] = useDay(session, null, '/api/staff/bookings?date=' + day);
  const live = list.filter((b) => b.status !== 'CANCELLED');
  const sales = live.reduce((s, b) => s + Number(b.grandTotal), 0);
  const claimed = list.filter((b) => b.paymentClaimed && !b.paid);
  const [insights, setInsights] = useState([]);
  useEffect(() => {
    const load = () => api('/api/admin/insights').then(setInsights).catch(() => {});
    load();
    const id = setInterval(load, 60000);
    return () => clearInterval(id);
  }, [list.length]);
  return (
    <>
      <DispatchAdmin />{/* V4.1 */}
      <RetestAdmin day={day} />{/* V4.0 */}
    {insights.length > 0 && (
      <div className="card insights">
        <h2>Needs attention ({insights.length})</h2>
        <ul>{insights.map((a, i) => <li key={i} className={'ins-' + a.level}>{a.text}</li>)}</ul>
      </div>
    )}
    <div className="card">
      <div className="row between">
        <label className="field inline"><span>Date</span><input type="date" value={day} onChange={(e) => setDay(e.target.value)} /></label>
        <div className="kpis"><span><b>{live.length}</b> bookings</span><span><b>{money(sales)}</b> sales</span><span><b>{claimed.length}</b> UPI to verify</span></div>
      </div>
      <table className="tbl">
        <thead><tr><th>Token</th><th>Booked at</th><th>Type</th><th>Mobile</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
        <tbody>
          {list.map((b) => (
            <tr key={b.tokenNo} className={b.status === 'CANCELLED' ? 'row-off' : ''}>
              <td className="tok">{b.tokenNo}</td><td>{b.bookedAt}</td><td>{b.mode === 'ONLINE' ? 'Delivery' : 'At hotel'}</td><td>{b.phone || ''}</td>
              <td>{b.items.map((i) => i.qty + '× ' + i.nameEn).join(', ')}</td><td>{money(b.grandTotal)}</td>
              <td>
                {b.paid ? (b.paymentMethod || '') + ' paid'
                  : <>{b.paymentClaimed ? 'UPI claimed ' + (b.upiRef || '') : b.paymentMethod}{' '}
                    <button className="small" onClick={() => markPaid(b, b.paymentClaimed ? 'UPI' : b.paymentMethod).catch((e) => fail(e.message))}>Verified, mark paid</button></>}
              </td>
              <td>
                <select value={b.status} onChange={(e) => setStatus(b, e.target.value).catch((x) => fail(x.message))}>
                  {STATUSES.filter((s) => (b.mode === 'ONLINE' ? s !== 'SERVED' : s !== 'OUT_FOR_DELIVERY' && s !== 'DELIVERED')).map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}

function Menu() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(null);
  const load = () => api('/api/admin/menu').then(setItems).catch((e) => fail(e.message));
  useEffect(() => { load(); }, []);
  const edit = (code, patch) => setItems((xs) => xs.map((x) => (x.code === code ? { ...x, ...patch } : x)));
  const save = (m) => {
    if (Number(m.price) <= Number(m.cost)) warn((m.nameEn || m.code) + ': the price is not above the cost - this dish would sell at a loss.', 12000, { lang: 'en' });
    return api('/api/admin/menu', { method: 'POST', body: m }).then(() => { note(m.nameEn + ' saved.'); load(); }).catch((e) => fail(e.message));
  };
  const addNew = () => {
    const code = (window.prompt('Code for the new fish dish (capital letters, e.g. POMFRET_FRY)') || '').trim().toUpperCase();
    if (!code) return;
    setItems((xs) => xs.concat([{ code, name: code, nameEn: code, names: { en: code }, price: 100, cost: 50, available: true, sortOrder: xs.length + 1 }]));
    setOpen(code);
  };
  return (
    <div className="card">
      <p className="muted">Names: the first name is shown; more names separated by | are what customers may say (voice ordering).</p>
      <table className="tbl">
        <thead><tr><th>Dish</th><th>Price ₹</th><th>Cost ₹</th><th>On menu</th><th /></tr></thead>
        <tbody>
          {items.map((m) => (
            <React.Fragment key={m.code}>
              <tr>
                <td><button className="link" onClick={() => setOpen(open === m.code ? null : m.code)}>{m.nameEn}</button></td>
                <td><input className="num" type="number" min="1" value={m.price} onChange={(e) => edit(m.code, { price: e.target.value })} /></td>
                <td><input className="num" type="number" min="0" value={m.cost} onChange={(e) => edit(m.code, { cost: e.target.value })} /></td>
                <td><input type="checkbox" checked={m.available} onChange={(e) => edit(m.code, { available: e.target.checked })} /></td>
                <td><button className="small" onClick={() => save(m)}>Save</button></td>
              </tr>
              {open === m.code && (
                <tr><td colSpan="5">
                  <div className="names-grid">
                    {LANGS.filter((l) => !l.shares).map((l) => (
                      <label key={l.code} className="field"><span>{l.label}</span>
                        <input dir={l.rtl ? 'rtl' : 'ltr'} value={(m.names && m.names[l.code]) || ''} onChange={(e) => edit(m.code, { names: { ...m.names, [l.code]: e.target.value } })} />
                      </label>
                    ))}
                  </div>
                </td></tr>
              )}
            </React.Fragment>
          ))}
        </tbody>
      </table>
      <button className="ghost" onClick={addNew}>Add a fish dish</button>
    </div>
  );
}

const CATS = ['Fish purchase', 'Vegetables and spices', 'Oil', 'Gas', 'Salaries', 'Rent', 'Electricity', 'Delivery fuel', 'Other'];

function Expenses() {
  const [day, setDay] = useState(todayIso());
  const [list, setList] = useState([]);
  const [f, setF] = useState({ category: CATS[0], amount: '', note: '' });
  const load = () => api('/api/admin/expenses?date=' + day).then(setList).catch((e) => fail(e.message));
  useEffect(() => { load(); }, [day]);
  const add = () => api('/api/admin/expenses', { method: 'POST', body: { date: day, category: f.category, amount: f.amount, note: f.note } })
    .then(() => { setF({ ...f, amount: '', note: '' }); load(); }).catch((e) => fail(e.message));
  const del = (id) => api('/api/admin/expenses/' + id, { method: 'DELETE' }).then(load).catch((e) => fail(e.message));
  return (
    <div className="card">
      <div className="row wrap">
        <label className="field inline"><span>Date</span><input type="date" value={day} onChange={(e) => setDay(e.target.value)} /></label>
        <label className="field inline"><span>Category</span><select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="field inline"><span>Amount ₹</span><input className="num" type="number" min="1" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></label>
        <label className="field inline grow"><span>Note</span><input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        <button className="cta small" onClick={add}>Add expense</button>
      </div>
      <table className="tbl">
        <thead><tr><th>Category</th><th>Amount</th><th>Note</th><th>By</th><th /></tr></thead>
        <tbody>{list.map((x) => <tr key={x.id}><td>{x.category}</td><td>{money(x.amount)}</td><td>{x.note}</td><td>{x.createdBy}</td><td><button className="small danger" onClick={() => del(x.id)}>Remove</button></td></tr>)}</tbody>
      </table>
    </div>
  );
}

function Report() {
  const [day, setDay] = useState(todayIso());
  const [r, setR] = useState(null);
  const [run, setRun] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setRun(null); api('/api/admin/reports/eod?date=' + day).then(setR).catch((e) => fail(e.message)); }, [day]);
  const make = async () => {
    setBusy(true);
    try { const x = await api('/api/admin/reports/eod/run?date=' + day, { method: 'POST' }); setRun(x); setR(x.eod); note(x.note); }
    catch (e) { fail(e.message); } finally { setBusy(false); }
  };
  const token = (loadSession() || {}).token;
  const fileUrl = (name) => '/api/admin/reports/file?date=' + day + '&name=' + name + '&token=' + encodeURIComponent(token || '');
  return (
    <div className="card">
      <div className="row between">
        <label className="field inline"><span>Date</span><input type="date" value={day} onChange={(e) => setDay(e.target.value)} /></label>
        <button className="cta small" disabled={busy} onClick={make}>Make report (R)</button>
      </div>
      {r && (
        <div className="eod">
          <p className={'eod-result ' + (Number(r.netProfit) >= 0 ? 'pos' : 'neg')}>{r.result}: {money(r.netProfit)}</p>
          <table className="tbl narrow-tbl"><tbody>
            <tr><td>Bookings (at hotel / delivery / cancelled)</td><td>{r.bookings} ({r.atHotel} / {r.online} / {r.cancelled})</td></tr>
            <tr><td>Food sales</td><td>{money(r.itemSales)}</td></tr>
            <tr><td>Delivery charges</td><td>{money(r.deliveryCharges)}</td></tr>
            <tr><td><b>Total sales</b></td><td><b>{money(r.totalSales)}</b></td></tr>
            <tr><td>Cost of food sold</td><td>{money(r.costOfFood)}</td></tr>
            <tr><td>Gross profit</td><td>{money(r.grossProfit)}</td></tr>
            <tr><td>Expenses</td><td>{money(r.expenses)}</td></tr>
            <tr><td><b>Net profit / loss</b></td><td><b>{money(r.netProfit)}</b></td></tr>
            <tr><td>Not yet paid</td><td>{money(r.unpaid)}</td></tr>
          </tbody></table>
          <h2>Items sold</h2>
          <table className="tbl narrow-tbl"><thead><tr><th>Dish</th><th>Qty</th><th>Sales</th><th>Cost</th></tr></thead>
            <tbody>{r.items.map((i) => <tr key={i.code}><td>{i.nameEn}</td><td>{i.qty}</td><td>{money(i.sales)}</td><td>{money(i.cost)}</td></tr>)}</tbody></table>
        </div>
      )}
      {run && (
        <p className="files">{run.files.map((f) => <a key={f} href={fileUrl(f)} target="_blank" rel="noreferrer">{f}</a>)}</p>
      )}
      <p className="muted">The report is also made automatically every day at 10:15 PM into the reports folder.</p>
    </div>
  );
}

function Logins() {
  const [list, setList] = useState([]);
  const [f, setF] = useState({ username: '', password: '', displayName: '', phone: '' });
  const load = () => api('/api/admin/users').then(setList).catch((e) => fail(e.message));
  useEffect(() => { load(); }, []);
  const save = (body) => api('/api/admin/users', { method: 'POST', body: { role: 'ADMIN', ...body } }).then(() => { note('Login saved.'); setF({ username: '', password: '', displayName: '', phone: '' }); load(); }).catch((e) => fail(e.message));
  return (
    <div className="card">
      <p className="muted">Only the hotel admin logs in. Change the first password (admin123) now.</p>
      <table className="tbl"><thead><tr><th>User</th><th>Name</th><th>Mobile</th><th>Active</th><th /></tr></thead>
        <tbody>{list.map((u) => (
          <tr key={u.username}><td>{u.username}</td><td>{u.displayName}</td><td>{u.phone}</td><td>{u.active ? 'Yes' : 'No'}</td>
            <td><button className="small" onClick={() => { const p = window.prompt('New password for ' + u.username + ' (6 or more characters)'); if (p) save({ username: u.username, password: p, displayName: u.displayName, phone: u.phone, active: u.active }); }}>Change password</button></td></tr>
        ))}</tbody></table>
      <div className="row wrap">
        <label className="field inline"><span>User name</span><input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></label>
        <label className="field inline"><span>Password</span><input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        <label className="field inline"><span>Name</span><input value={f.displayName} onChange={(e) => setF({ ...f, displayName: e.target.value })} /></label>
        <label className="field inline"><span>Mobile</span><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
        <button className="cta small" onClick={() => save({ ...f, active: true })}>Add admin login</button>
      </div>
    </div>
  );
}

/** V1.2: the admin writes the welcome speech per language, hears it, saves it; "Reset" brings back the default. */
function WelcomeEditor() {
  const [lang, setLang] = useState('en');
  const [w, setW] = useState(null);
  const [text, setText] = useState('');
  const info = LANGS.find((l) => l.code === lang) || LANGS[0];
  const load = (l) => api('/api/admin/welcome?lang=' + l).then((x) => { setW(x); setText(x.lines.join('\n')); }).catch((e) => fail(e.message));
  useEffect(() => { load(lang); }, [lang]);
  const lines = () => text.split('\n').map((x) => x.trim()).filter(Boolean);
  const play = async () => {
    stopSpeaking();
    const v = await welcomeVoice(lang);
    for (const l of lines()) await speak(l, lang, { voice: v || undefined });
  };
  const save = () => api('/api/admin/welcome', { method: 'POST', body: { lang, lines: lines() } })
    .then((x) => { setW(x); setText(x.lines.join('\n')); note('Welcome speech saved for ' + info.label + '.', null, { lang: 'en' }); }).catch((e) => fail(e.message));
  const reset = () => { if (window.confirm('Bring back the default welcome for ' + info.label + '?'))
    api('/api/admin/welcome?lang=' + lang, { method: 'DELETE' }).then((x) => { setW(x); setText(x.lines.join('\n')); note('Default welcome restored.', null, { lang: 'en' }); }).catch((e) => fail(e.message)); };
  return (
    <div className="card">
      <div className="row wrap">
        <label className="field inline"><span>Language</span>
          <select value={lang} onChange={(e) => setLang(e.target.value)}>{LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}</select>
        </label>
        <span className="muted">{w && w.custom ? 'Your own words' : 'Default words'} - one line per row, at most 10 lines. Spoken by {lang === 'ml' ? 'Sobhana' : lang === 'en' ? 'the English voice (Neerja or Rosa)' : 'this language\'s soft female voice'}.</span>
      </div>
      <label className="field"><span>Welcome lines</span>
        <textarea rows={7} value={text} dir={info.rtl ? 'rtl' : 'ltr'} lang={lang} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="row">
        <button className="ghost small" onClick={play}>Play</button>
        <button className="cta small" onClick={save}>Save</button>
        <button className="small danger" onClick={reset}>Reset to default</button>
      </div>
    </div>
  );
}

/** V1.2: hotel social handles, the public link to share, auto-close time and the share message per language. */
function Social() {
  const [s, setS] = useState(null);
  useEffect(() => { api('/api/admin/settings').then(setS).catch((e) => fail(e.message)); }, []);
  if (!s) return <div className="card"><p className="muted">Loading...</p></div>;
  const set = (k, v) => setS({ ...s, [k]: v });
  const save = () => api('/api/admin/settings', { method: 'POST', body: s }).then((x) => { setS(x); note('Share and social settings saved.', null, { lang: 'en' }); }).catch((e) => fail(e.message));
  const local = !s['share.siteUrl'] || /localhost|127\.0\.0\.1/.test(s['share.siteUrl']);
  return (
    <div className="card">
      <div className="names-grid">
        <label className="field"><span>Instagram handle</span><input value={s['social.instagram']} placeholder="suryafishadda" onChange={(e) => set('social.instagram', e.target.value)} /></label>
        <label className="field"><span>WhatsApp Business number</span><input value={s['social.whatsapp']} placeholder="98xxxxxxxx" onChange={(e) => set('social.whatsapp', e.target.value)} /></label>
        <label className="field"><span>Telegram channel / link</span><input value={s['social.telegram']} placeholder="@suryafishadda" onChange={(e) => set('social.telegram', e.target.value)} /></label>
        <label className="field"><span>Public link to share</span><input value={s['share.siteUrl']} placeholder="https://suryafishadda.example.com/" onChange={(e) => set('share.siteUrl', e.target.value)} /></label>
        <label className="field"><span>Share window auto-close (minutes)</span><input className="num" type="number" min="1" max="30" value={s['share.autoCloseMinutes']} onChange={(e) => set('share.autoCloseMinutes', e.target.value)} /></label>
      </div>
      {local && <p className="muted">Set the public link: a localhost link works only on this PC, not for the people you share with.</p>}
      <h2>Share message ({'{link}'} becomes the public link)</h2>
      <div className="names-grid">
        {LANGS.map((l) => (
          <label key={l.code} className="field"><span>{l.label}</span>
            <textarea rows={3} dir={l.rtl ? 'rtl' : 'ltr'} value={s['share.message.' + l.code] || ''} onChange={(e) => set('share.message.' + l.code, e.target.value)} />
          </label>
        ))}
      </div>
      <button className="cta small" onClick={save}>Save</button>
    </div>
  );
}
