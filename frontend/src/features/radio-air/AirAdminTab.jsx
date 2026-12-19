import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { info as note, error as fail } from '../../lib/notify.js';
import { LANGS } from '../../lib/i18n.js';

/**
 * V3.1 Admin tab "AIR & songs" (owner, Dec 11 2026):
 *  - AIR (All India Radio) stations state by state: Karnataka (Mysuru, Bengaluru ...) also comes from the free radio directory; every other state
 *    holds only what is pasted here, one station per line:  Name | https://stream-address   ("Find from the directory" fills the box to review).
 *  - Free YouTube songs: pasted YouTube links per language (YouTube's own player shows them); with a free YOUTUBE_API_KEY the radio also searches "<Language> songs" once a day.
 */
export default function AirAdminTab() {
  const [air, setAir] = useState(null);
  const [state, setState] = useState('Karnataka');
  const [text, setText] = useState('');
  const [songs, setSongs] = useState(null);
  const [lang, setLang] = useState('kn');
  const [stext, setStext] = useState('');
  const [learn, setLearn] = useState(null);
  const [ll, setLl] = useState('es');
  const [ltext, setLtext] = useState('');

  const loadAir = () => api('/api/admin/v30/radio/air').then((r) => { setAir(r); setText((r.texts && r.texts[state]) || ''); }).catch((e) => fail(e.message));
  const loadSongs = () => api('/api/admin/v30/radio/songs').then((r) => { setSongs(r); setStext((r.texts && r.texts[lang]) || ''); }).catch((e) => fail(e.message));
  const loadLearn = () => api('/api/admin/v30/radio/learn').then((r) => { setLearn(r); setLtext((r.texts && r.texts[ll]) || ''); }).catch((e) => fail(e.message));
  useEffect(() => { loadAir(); loadSongs(); loadLearn(); }, []);
  useEffect(() => { if (learn) setLtext((learn.texts && learn.texts[ll]) || ''); }, [ll]);
  useEffect(() => { if (air) setText((air.texts && air.texts[state]) || ''); }, [state]);
  useEffect(() => { if (songs) setStext((songs.texts && songs.texts[lang]) || ''); }, [lang]);

  const saveAir = () => api('/api/admin/v30/radio/air/' + encodeURIComponent(state), { method: 'PUT', body: { text } })
    .then((r) => { note(state + ': ' + r.count + ' AIR station(s) saved.'); loadAir(); }).catch((e) => fail(e.message));
  const find = () => api('/api/admin/v30/radio/air/' + encodeURIComponent(state) + '/find', { method: 'POST' })
    .then((r) => { setText(r.text || ''); note(r.count + ' station(s) found - check them, then press Save.'); }).catch((e) => fail(e.message));
  const saveSongs = () => api('/api/admin/v30/radio/songs/' + lang, { method: 'PUT', body: { text: stext } })
    .then((r) => { note(r.count + ' YouTube link(s) saved.'); loadSongs(); }).catch((e) => fail(e.message));

  const saveLearn = () => api('/api/admin/v30/radio/learn/' + ll, { method: 'PUT', body: { text: ltext } })
    .then((r) => { note(r.count + ' lesson link(s) saved.'); loadLearn(); }).catch((e) => fail(e.message));

  return (
    <section className="admin-sec">
      <h2>AIR - All India Radio, state by state</h2>
      <p className="hint">Customers see this under <b>AIR</b> in the radio's channel list, with a state box. <b>Karnataka</b> (AIR Mysuru, Bengaluru ...) is looked up by itself; you can add to it.
        Other states show only the stations you save here. One per line: <code>Name | https://stream-address</code> (up to 12 per state, MP3 / AAC streams; .m3u8 does not play in old Edge).</p>
      <label className="field inline"><span>State</span>
        <select value={state} onChange={(e) => setState(e.target.value)}>
          {((air && air.states) || ['Karnataka']).map((s) => <option key={s} value={s}>{s}{air && air.texts && air.texts[s] ? ' (' + air.texts[s].split('\n').length + ')' : ''}</option>)}
        </select></label>
      <textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder={'AIR Mysuru | https://example.org/mysuru.mp3'} style={{ width: '100%' }} />
      <p><button className="cta small" onClick={saveAir}>Save</button> <button className="ghost small" onClick={find}>Find from the directory</button></p>
      <h2>YouTube songs (free), per language</h2>
      <p className="hint">Customers see this under <b>YouTube songs</b>. Paste YouTube video or playlist links (one per line); YouTube's own player is shown, as YouTube requires.
        {songs && (songs.keySet ? ' A YouTube API key is set: the radio also searches "<Language> songs" once a day.' : ' No YOUTUBE_API_KEY is set: only the links you paste here are played.')}</p>
      <label className="field inline"><span>Language</span>
        <select value={lang} onChange={(e) => setLang(e.target.value)}>
          {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label || l.name || l.code}</option>)}
        </select></label>
      <textarea rows={5} value={stext} onChange={(e) => setStext(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." style={{ width: '100%' }} />
      <p><button className="cta small" onClick={saveSongs}>Save</button></p>
      <h2>Learn a language (free YouTube lessons)</h2>
      <p className="hint">Customers see this under the gold <b>Learn</b> button at the top. Paste YouTube video or playlist links (one per line) for each language.
        French starts with two free playlists until you save your own; the other languages stay empty until you add links{learn && (learn.keySet ? ' (a YouTube API key is set, so the radio also searches "Learn <Language> for beginners" once a day).' : ' or set a free YOUTUBE_API_KEY.')}</p>
      <label className="field inline"><span>Language</span>
        <select value={ll} onChange={(e) => setLl(e.target.value)}>
          {[['es', 'Spanish'], ['fr', 'French'], ['ru', 'Russian'], ['zh', 'Mandarin Chinese'], ['ja', 'Japanese'], ['ko', 'Korean']].map(([c, n]) => <option key={c} value={c}>{n}</option>)}
        </select></label>
      <textarea rows={5} value={ltext} onChange={(e) => setLtext(e.target.value)} placeholder="https://www.youtube.com/playlist?list=..." style={{ width: '100%' }} />
      <p><button className="cta small" onClick={saveLearn}>Save</button></p>
    </section>
  );
}
