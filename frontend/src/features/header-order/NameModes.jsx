import React, { useSyncExternalStore } from 'react';
import { langInfo } from '../../lib/i18n.js';
import { firstTwo } from '../name-input/firstTwo.js';
import { get, set, subscribe } from './modeStore.js';
import '../name-input/name-input.css';

/** V5.2: [En] [ಕನ್] [keyboard] - the name-typing buttons, shown in the header strip on the order screen. */
export default function NameModes({ lang }) {
  const s = useSyncExternalStore(subscribe, get);
  const info = langInfo(lang);
  const native = s.mode === 'native' && lang !== 'en';
  return (
    <span className="ni-modes in-head" dir="ltr">
      <button type="button" className={!native ? 'ni-mode on' : 'ni-mode'} onClick={() => set({ mode: 'en', kb: false })} aria-pressed={!native}>En</button>
      {lang !== 'en' && <button type="button" className={native ? 'ni-mode on' : 'ni-mode'} onClick={() => set({ mode: 'native' })} aria-pressed={native} lang={lang} title={info.english}>{firstTwo(info.label)}</button>}
      {native && s.ready && <button type="button" className={s.kb ? 'ni-mode ni-kb on' : 'ni-mode ni-kb'} onClick={() => set({ kb: !s.kb })} aria-label="On-screen keyboard" title="Keyboard">⌨</button>}
    </span>
  );
}
