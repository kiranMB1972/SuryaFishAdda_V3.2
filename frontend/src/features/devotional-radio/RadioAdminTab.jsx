import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { info as note, warn } from '../../lib/notify.js';
import { langHint } from '../../lib/i18n.js';

/**
 * V2.4 Admin tab "Radio": per language, the admin's own YouTube links (one per line) and the songs found by the daily search
 * "Holy devotional songs in <language>" - tick the ones to play. Nothing ticked and no links = the found songs play by themselves.
 * Tip from the owner's plan: Suprabhatam (morning) suits Kannada, Tamil, Telugu, Malayalam, Hindi, Sanskrit, Tulu and Konkani;
 * for Urdu, Arabic and Persian choose what fits your guests - or leave them empty (no radio for that language).
 */
export default function RadioAdminTab() {
  const [all, setAll] = useState(null);
  const [lang, setLang] = useState('kn');
  const [links, setLinks] = useState('');
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState(false);
  const cur = all ? all.languages.find((l) => l.lang === lang) : null;
  const load = () => api('/api/admin/v24/radio').then(setAll).catch(() => warn('The server is not answering.', null, { lang: 'en' }));
  useEffect(() => { load(); }, []);
  useEffect(() => { if (cur) { setLinks(cur.links.map((i) => (i.kind === 'stream' ? i.url : (i.kind === 'playlist' ? 'https://www.youtube.com/playlist?list=' : 'https://youtu.be/') + i.id)).join('\n')); setPicked(cur.picked || []); } }, [lang, all]);
  const save = async () => {
    setBusy(true);
    try { await api('/api/admin/v24/radio/' + lang, { method: 'PUT', body: { links, picked } }); note('Radio saved for ' + langHint(lang) + '.', null, { lang: 'en' }); await load(); }
    catch (x) { warn(x.message, null, { lang: 'en' }); }
    setBusy(false);
  };
  const findLive = async () => {                                                                   // V2.4 live radio (free directory, no key)
    setBusy(true);
    try { await api('/api/admin/v24/radio/' + lang + '/live', { method: 'POST' }); note('Live stations looked up for ' + langHint(lang) + '.', null, { lang: 'en' }); await load(); }
    catch (x) { warn(x.message, null, { lang: 'en' }); }
    setBusy(false);
  };
  const search = async () => {
    setBusy(true);
    try { await api('/api/admin/v24/radio/' + lang + '/search', { method: 'POST' }); note('YouTube searched for ' + langHint(lang) + '.', null, { lang: 'en' }); await load(); }
    catch (x) { warn(x.message, null, { lang: 'en' }); }
    setBusy(false);
  };
  const toggle = (id) => setPicked((p) => (p.indexOf(id) >= 0 ? p.filter((x) => x !== id) : p.concat(id)));
  if (!all) return <div className="card"><h2>Radio</h2><p className="muted">Loading...</p></div>;
  return (
    <div className="card">
      <h2>Devotional radio</h2>
      <p className="muted"><b>LIVE radio first:</b> live devotional stations from Radio Browser (free, open directory of internet radio - no key), sound only. <b>YouTube second:</b> your YouTube links / search results, through YouTube's own small player (YouTube's rules: visible player, nothing downloaded). Songs dip to about 10% while the app speaks and pause while a customer speaks an order. Morning 6-9 AM: it switches itself on at the first tap.</p>
      {!all.keySet && <p className="clog-err">Automatic search is OFF: add YOUTUBE_API_KEY to %USERPROFILE%\SuryaFishAdda\secrets.properties (see HELPME). Pasted links still play.</p>}
      <div className="row wrap">
        <label className="field inline"><span>Language</span>
          <select value={lang} onChange={(e) => setLang(e.target.value)}>{all.languages.map((l) => <option key={l.lang} value={l.lang}>{langHint(l.lang)}</option>)}</select>
        </label>
        <button className="ghost" disabled={busy || !all.keySet} onClick={search}>Search YouTube now</button>
        <span className="muted">{cur && cur.searchedOn ? 'Last search: ' + cur.searchedOn : 'Not searched yet'} - "{cur && cur.query}"</span>
      </div>
      <h3>Live stations found ({cur ? cur.live.length : 0}) {cur && cur.liveOn ? '- looked up ' + cur.liveOn : ''}</h3>
      {cur && cur.live.length ? (
        <ul className="radio-found">{cur.live.map((s) => <li key={s.id}>{s.title} <a href={s.url} target="_blank" rel="noopener noreferrer">listen</a></li>)}</ul>
      ) : <p className="muted">None yet (looked up by itself once a day when the radio is used, or press the button).</p>}
      <button className="ghost" disabled={busy} onClick={findLive}>Find live stations now</button>
      <label className="field"><span>Your links (one per line): a live station's stream address (https://...mp3 / aac), or YouTube video / youtu.be / playlist links from OFFICIAL devotional channels</span>
        <textarea rows="4" value={links} onChange={(e) => setLinks(e.target.value)} placeholder="https://www.youtube.com/playlist?list=..." />
      </label>
      <h3>Found by the search ({cur ? cur.found.length : 0}) - tick to play</h3>
      {cur && cur.found.length ? (
        <ul className="radio-found">
          {cur.found.map((f) => (
            <li key={f.id}><label><input type="checkbox" checked={picked.indexOf(f.id) >= 0} onChange={() => toggle(f.id)} /> {f.title || f.id}</label>
              {' '}<a href={'https://youtu.be/' + f.id} target="_blank" rel="noopener noreferrer">listen</a></li>
          ))}
        </ul>
      ) : <p className="muted">Nothing found yet.</p>}
      <button className="cta" disabled={busy} onClick={save}>Save for {langHint(lang)}</button>
    </div>
  );
}
