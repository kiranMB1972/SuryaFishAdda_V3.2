import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { info as note, warn } from '../../lib/notify.js';
import { langHint } from '../../lib/i18n.js';
import { speak, noticeVoice } from '../../lib/voice.js';
import { loadPronounce } from './pronounce.js';

/**
 * V3.0 Admin tab "Pronunciation": how the English / Spanish / French / Italian / Portuguese voices SAY local names.
 * One rule per line:  Kollegala = Kollay-gaala . "Test" speaks a sentence with the rules of the box (saved or not).
 * Empty box + Save = back to the built-in defaults.
 */
export default function PronounceAdminTab() {
  const [texts, setTexts] = useState(null);
  const [lang, setLang] = useState('en');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => api('/api/admin/v30/pronounce').then((t) => { setTexts(t); return t; }).catch(() => warn('The server is not answering.', null, { lang: 'en' }));
  useEffect(() => { load(); }, []);
  useEffect(() => { if (texts) setText(texts[lang] || ''); }, [lang, texts]);
  const save = async () => {
    setBusy(true);
    try { const t = await api('/api/admin/v30/pronounce/' + lang, { method: 'PUT', body: { text } }); setTexts(t); await loadPronounce(); note('Pronunciation saved for ' + langHint(lang) + '.', null, { lang: 'en', silent: true }); }
    catch (x) { warn(x.message, null, { lang: 'en' }); }
    setBusy(false);
  };
  const test = async () => {
    const first = (text.split('\n').find((l) => l.indexOf('=') > 0) || 'Kollegala').split('=')[0].trim();
    const sample = { en: 'Welcome to Surya Fish Adda, ' + first + '.', es: 'Bienvenido a Surya Fish Adda, ' + first + '.', fr: 'Bienvenue à Surya Fish Adda, ' + first + '.',
      it: 'Benvenuti da Surya Fish Adda, ' + first + '.', pt: 'Bem-vindos ao Surya Fish Adda, ' + first + '.' }[lang];
    const rules = {};
    text.split('\n').forEach((l) => { const i = l.indexOf('='); if (i > 0) rules[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
    let said = sample;
    Object.keys(rules).sort((a, b) => b.length - a.length).forEach((w) => { said = said.split(w).join(rules[w]); });
    const v = await noticeVoice(lang);
    speak(said, lang, { voice: v || undefined, interrupt: true });            // the box's rules are already applied (the saved ones find nothing left to change)
  };
  if (!texts) return <div className="card"><h2>Pronunciation</h2><p className="muted">Loading...</p></div>;
  return (
    <div className="card">
      <h2>Pronunciation of local names</h2>
      <p className="muted">How the English, Spanish, French, Italian and Portuguese voices <b>say</b> local names. The screen always shows the real spelling.
        One rule per line: <code>Kollegala = Kollay-gaala</code> (Kannada ಕೊಳ್ಳೇಗಾಲ = Ko-llay-gaa-la). Write the sound with hyphens between the parts. Press <b>Test</b> to hear it, then <b>Save</b>. Empty box + Save = the built-in rules.</p>
      <div className="row wrap">
        <label className="field inline"><span>Voice language</span>
          <select value={lang} onChange={(e) => setLang(e.target.value)}>{Object.keys(texts).map((l) => <option key={l} value={l}>{langHint(l)}</option>)}</select>
        </label>
        <button className="ghost" disabled={busy} onClick={test}>Test (speak)</button>
      </div>
      <label className="field"><span>Rules for {langHint(lang)} (written word = sounds like)</span>
        <textarea rows="6" value={text} onChange={(e) => setText(e.target.value)} placeholder="Kollegala = Kollay-gaala" />
      </label>
      <button className="cta" disabled={busy} onClick={save}>Save for {langHint(lang)}</button>
    </div>
  );
}
