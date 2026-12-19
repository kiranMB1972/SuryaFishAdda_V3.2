import React, { useState } from 'react';
import { api } from '../../lib/api.js';
import { complaintQuery, todayText, verdict } from './query.js';
import './complaint-log.css';

/**
 * V2.4 Admin tab "Complaint log" (owner: "add a log link to the admin panel for complaint analysis").
 * Type the token (and / or words: a dish, the last digits of a mobile) and the day: the order's own log lines, every problem logged
 * within N minutes of it, and the day's totals. Read-only; from logs\suryafishadda.log and the "Run Anomolies" folder.
 */
export default function ComplaintLogTab() {
  const [day, setDay] = useState(todayText());
  const [token, setToken] = useState('');
  const [words, setWords] = useState('');
  const [win, setWin] = useState(15);
  const [r, setR] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const run = async (e) => {
    if (e) e.preventDefault();
    setBusy(true); setErr('');
    try { setR(await api(complaintQuery(day, token, words, win))); } catch (x) { setErr(x.message || 'The server did not answer.'); setR(null); }
    setBusy(false);
  };
  const rows = (ls) => (
    <table className="tbl clog-tbl"><thead><tr><th>Time</th><th>Level</th><th>File</th><th>Line</th></tr></thead>
      <tbody>{ls.map((l, i) => <tr key={i} className={'clog-' + (l.level || 'INFO').toLowerCase()}><td>{l.time}</td><td>{l.level}</td><td>{l.file}:{l.no}</td><td className="clog-text">{l.text}</td></tr>)}</tbody></table>
  );
  return (
    <div className="card clog">
      <h2>Complaint log</h2>
      <p className="muted">A customer complains? Type the token number (from the bill or SMS) and the day. Leave the token empty to see every problem of that day.</p>
      <form className="row wrap clog-form" onSubmit={run}>
        <label className="field inline"><span>Day</span><input value={day} onChange={(e) => setDay(e.target.value)} placeholder="10-Dec-2026" size="11" /></label>
        <label className="field inline"><span>Token</span><input value={token} onChange={(e) => setToken(e.target.value)} inputMode="numeric" size="5" placeholder="14" /></label>
        <label className="field inline"><span>Words (optional)</span><input value={words} onChange={(e) => setWords(e.target.value)} placeholder="fish fry / 4576" size="16" /></label>
        <label className="field inline"><span>Minutes around</span><input type="number" min="1" max="120" value={win} onChange={(e) => setWin(e.target.value)} style={{ width: '5em' }} /></label>
        <button className="cta" disabled={busy}>{busy ? 'Looking...' : 'Analyse'}</button>
      </form>
      {err && <p className="clog-err">{err}</p>}
      {r && (
        <>
          <p className="clog-verdict">{verdict(r, token)}</p>
          <p className="muted">That day: {r.totals.INFO} info, {r.totals.WARN} warning(s), {r.totals.ERROR} error(s) - {r.scanned} line(s) read. {r.note}</p>
          {r.order.length > 0 && <><h3>The order's own lines ({r.order.length})</h3>{rows(r.order)}</>}
          <h3>Problems around it ({r.problems.length})</h3>
          {r.problems.length ? rows(r.problems) : <p className="muted">None.</p>}
        </>
      )}
    </div>
  );
}
