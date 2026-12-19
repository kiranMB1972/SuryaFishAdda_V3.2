import React, { useEffect, useMemo, useRef, useState } from 'react';
import { langInfo } from '../../lib/i18n.js';
import { loadLayout } from './keyboardApi.js';
import { applyInput, backspaceKey, emptyBuf, pressKey, show } from './translit.js';
import { firstTwo } from './firstTwo.js';
import { createDoubleEsc } from '../esc-twice/doubleEsc.js';
import { get as modeGet, set as modeSet, subscribe as modeSub, reset as modeReset } from '../header-order/modeStore.js';   // V5.2
import './name-input.css';

/**
 * "Your name" box that can be typed in English or in the chosen language.
 *   [En] [ಕನ್]  - two small buttons: English typing, or the language's letters (typed phonetically: suresh -> ಸುರೆಶ್).
 *   Esc pressed twice -> back to English.   [keyboard icon] -> an on-screen keyboard of the language's letters.
 */
export default function NameInput({ value, onChange, lang, label, removeLabel }) {
  const info = langInfo(lang);
  const shared = React.useSyncExternalStore(modeSub, modeGet);   // V5.2: the En / native / keyboard buttons are in the header strip
  const mode = shared.mode; const kb = shared.kb;
  const setMode = (m) => modeSet({ mode: m });
  const setKb = (v) => modeSet({ kb: v });
  const [layout, setLayout] = useState(null);
  const [buf, setBuf] = useState(() => ({ committed: value || '', raw: '' }));
  const esc = useRef(createDoubleEsc());
  const native = mode === 'native' && lang !== 'en';
  const phonetic = native && layout && layout.mode !== 'latin';
  const tag = useMemo(() => firstTwo(info.label), [info.label]);

  // a new language: back to English typing, fresh map
  useEffect(() => { modeReset(); setLayout(null); }, [lang]);
  useEffect(() => { modeSet({ ready: !!(layout && layout.rows && layout.rows.length) }); }, [layout]);
  useEffect(() => () => modeReset(), []);
  useEffect(() => {
    if (!native || layout) return undefined;
    let live = true;
    loadLayout(lang).then((l) => { if (live) setLayout(l); }).catch(() => { if (live) setMode('en'); });
    return () => { live = false; };
  }, [native, lang]);

  // the parent changed the value (e.g. cleared after an order): follow it
  useEffect(() => { if ((value || '') !== show(buf, phonetic ? layout : null)) setBuf({ committed: value || '', raw: '' }); }, [value]);

  const push = (b) => { setBuf(b); onChange(show(b, phonetic ? layout : null)); };
  const onText = (e) => {
    const typed = e.target.value;
    if (phonetic) push(applyInput(buf, typed, layout));
    else { setBuf({ committed: typed, raw: '' }); onChange(typed); }
  };
  const onKeyDown = (e) => { if (e.key === 'Escape' && esc.current.press()) { setMode('en'); setKb(false); } };
  const key = (k) => push(pressKey(buf, k, layout));
  const rows = layout && layout.rows ? layout.rows : [];
  const dir = native && info.rtl ? 'rtl' : 'ltr';

  return (
    <div className="name-input">
      <div className="ni-head">
        <span>{label}</span>
      </div>
      <input value={phonetic ? show(buf, layout) : value} onChange={onText} onKeyDown={onKeyDown} dir={dir} lang={native ? lang : 'en'} autoComplete="off" />
      {native && kb && rows.length > 0 && (
        <div className="ni-board" dir="ltr" lang={lang}>
          {rows.map((r, i) => <div className="ni-row" key={i}>{r.map((k) => <button type="button" key={k} onClick={() => key(k)}>{k}</button>)}</div>)}
          <div className="ni-row">
            <button type="button" className="ni-wide" onClick={() => key(' ')}>␣</button>
            <button type="button" className="ni-wide" onClick={() => push(backspaceKey(buf))} aria-label={removeLabel || 'Backspace'}>⌫</button>
          </div>
        </div>
      )}
    </div>
  );
}
