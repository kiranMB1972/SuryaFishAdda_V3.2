import React from 'react';
import { LANGS } from '../../lib/i18n.js';
import { getEnAccent, setEnAccent } from '../../lib/voice.js';
import { info as note } from '../../lib/notify.js';
import './order-lang.css';

/** The language dropdown (all languages + the International group Spanish / French) and, for English, the voice accent.
 *  V2.2: it lives at the top of the ORDER screen (it used to sit in the header); the first screen has its own language board. */
export default function OrderLang({ lang, setLang }) {
  return (
    <div className="order-lang" dir="ltr">
      <select className="intl" value={lang} aria-label="Language" title="Language" onChange={(e) => setLang(e.target.value)}>
        <optgroup label="Indian languages">
          {LANGS.filter((l) => !l.intl && !l.rtl).map((l) => <option key={l.code} value={l.code}>{l.label + ' - ' + l.english}</option>)}
        </optgroup>
        <optgroup label="Urdu, Arabic, Persian">
          {LANGS.filter((l) => l.rtl).map((l) => <option key={l.code} value={l.code}>{l.label + ' - ' + l.english}</option>)}
        </optgroup>
        <optgroup label="International">
          {LANGS.filter((l) => l.intl).map((l) => <option key={l.code} value={l.code}>{l.label + ' - ' + l.english}</option>)}
        </optgroup>
      </select>
      {lang === 'en' && (
        <select className="intl" defaultValue={getEnAccent()} aria-label="English voice" title="English voice accent"
          onChange={(e) => { setEnAccent(e.target.value); note('English voice changed.', null, { lang: 'en', silent: true }); }}>
          <option value="sobhana">English: Sobhana (host voice)</option>{/* V6.1: the default */}
          <option value="south">English: South Indian</option>
          <option value="ph">English: Philippines (female)</option>
        </select>
      )}
    </div>
  );
}
