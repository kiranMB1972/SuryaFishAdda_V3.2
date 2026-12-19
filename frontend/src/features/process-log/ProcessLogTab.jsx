import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { VIEWS, SOURCES, queryFor, durationText, levelClass, emptyText } from './view.js';
import './process-log.css';

/**
 * Admin tab "Process log": what R, Kong, Camel, Spring AI and the Java services did. Opens on Failures only.
 * The same lines are in logs\suryafishadda.log (everything) and logs\suryafishadda-errors.log (failures only).
 */
export default function ProcessLogTab() {
  const [view, setView] = useState('failures');
  const [source, setSource] = useState('');
  const [data, setData] = useState({ entries: [], totals: {} });
  const [err, setErr] = useState(false);

  useEffect(() => {
    let live = true;
    const load = () => api(queryFor(view, source, 200)).then((d) => { if (live) { setData(d); setErr(false); } }).catch(() => { if (live) setErr(true); });
    load();
    const id = setInterval(() => { if (!document.hidden) load(); }, 5000);
    return () => { live = false; clearInterval(id); };
  }, [view, source]);

  return (
    <div className="card plog">
      <h2>Process log</h2>
      <div className="row wrap">
        <span className="tabs">
          {VIEWS.map((v) => <button key={v.key} className={view === v.key ? 'tab on' : 'tab'} onClick={() => setView(v.key)}>{v.label}</button>)}
        </span>
        <label className="field inline"><span>Process</span>
          <select value={source} onChange={(e) => setSource(e.target.value)}>{SOURCES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </label>
      </div>
      {err && <p className="muted">The server is not answering right now. This list refreshes by itself.</p>}
      {!err && data.entries.length === 0 && <p className="muted">{emptyText(view)}</p>}
      {data.entries.length > 0 && (
        <table className="tbl plog-tbl">
          <thead><tr><th>Time</th><th>Process</th><th>Action</th><th>Took</th><th>Details</th></tr></thead>
          <tbody>
            {data.entries.map((e) => (
              <tr key={e.seq} className={levelClass(e.level)}>
                <td>{e.time}</td><td>{e.source}</td><td>{e.action}</td><td>{durationText(e.ms)}</td><td className="plog-detail">{e.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="muted">Full log: logs\suryafishadda.log (look for "PROCESS ["). Failures only: logs\suryafishadda-errors.log.</p>
    </div>
  );
}
