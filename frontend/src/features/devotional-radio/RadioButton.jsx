import React, { useEffect, useState } from 'react';
import { t } from '../../lib/i18n.js';
import { hw } from '../header-words/words.js';   // V5.0
import { radio } from './state.js';
import { radioBar } from '../radio-bar/store.js';   // V3.0: a muted radio makes this button red and glowing

/** V2.4: the round radio icon beside the clock - one tap on, one tap off (quick stop). Glows while the radio plays. */
export default function RadioButton({ lang }) {
  const [on, setOn] = useState(radio.isOn());
  useEffect(() => radio.subscribe(setOn), []);
  const bar = radioBar();
  const [muted, setMuted] = useState(bar.isMuted());
  useEffect(() => bar.subscribe(() => setMuted(bar.isMuted())), []);
  const label = on ? t(lang, 'radioOff') : t(lang, 'radioOn');
  return (
    <button type="button" className={'radio-btn' + (on ? ' on' : '') + (on && muted ? ' muted' : '')} aria-pressed={on} title={t(lang, 'radio') + ' - ' + label} aria-label={t(lang, 'radio') + ' - ' + label}
      onClick={() => radio.set(!on, 'button')}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 9h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Zm3 3.2A2.8 2.8 0 1 0 7 17.8a2.8 2.8 0 0 0 0-5.6ZM13 13v1.6h7V13h-7Zm0 3v1.6h5V16h-5ZM6.2 8 17 3.6l.6 1.5L10.4 8H6.2Z" /></svg>
      <span className="radio-onoff">{on ? (muted ? hw(lang, 'mute') : hw(lang, 'on')) : hw(lang, 'off')}</span>
    </button>
  );
}
