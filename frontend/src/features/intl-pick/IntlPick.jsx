import React from 'react';
import { LANGS } from '../../lib/i18n.js';
import './intl-pick.css';

/**
 * V2.4: the International narration languages as ONE small drop-down beside "Choose your language" (owner, Dec 10 2026: move the
 * shivering Español / Français links there and make them a drop-down with one or two more - Italian and Portuguese were added).
 * The header loses its third line, so its gold bottom line moved up. It still shivers and breathes so it gets noticed.
 * A pick sends the window event "fishadda:intl" {code}: Home switches language and plays the welcome (as the old links did).
 */
export default function IntlPick({ lang, label, onFly }) {
  const intl = LANGS.filter((l) => l.intl);
  const on = intl.some((l) => l.code === lang);
  const pick = (e) => {
    const code = e.target.value;
    if (!code) return;
    try { window.dispatchEvent(new CustomEvent('fishadda:log', { detail: { k: 'i', a: 'intl-pick', d: 'international language ' + code } })); } catch (x) { /* never */ }
    if (onFly) onFly(e.currentTarget, (intl.find((l) => l.code === code) || {}).label || code);
    window.dispatchEvent(new CustomEvent('fishadda:intl', { detail: { code } }));
  };
  return (
    <label className={'intl-pick2' + (on ? ' on' : '')} dir="ltr" title="Español · Français · Italiano · Português">
      <span className="intl-globe" aria-hidden="true">🌐</span>
      <select value={on ? lang : ''} onChange={pick} aria-label={label || 'International'}>
        <option value="">{label || 'International'}</option>
        {intl.map((l) => <option key={l.code} value={l.code} lang={l.code}>{l.label + ' - ' + l.english}</option>)}
      </select>
    </label>
  );
}
