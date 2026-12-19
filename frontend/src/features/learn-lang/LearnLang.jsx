import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { t, langHint } from '../../lib/i18n.js';
import { LEARN_LANGS, embedUrl, embeddedLearn, learnSearchUrl } from './words.js';
import './learn-lang.css';

/**
 * V3.1 "Learn" button (owner, Dec 11 2026). V5.0 (owner, Dec 17 2026): the panel FOLLOWS the language chosen to speak - Kannada chosen shows
 * Kannada lessons, Tamil chosen switches to Tamil, and so on for the 12 spoken + 4 international languages. Spanish and French play inside the
 * app (YouTube's own visible player); every other language opens a free beginner-lesson search on YouTube. Nothing is asked of the server or
 * YouTube until the button is pressed - no cost on slow school PCs.
 */
export default function LearnLang({ lang }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState(lang);
  const [items, setItems] = useState(null);
  const [cur, setCur] = useState(0);
  const L = (k, v) => t(lang, k, v);
  useEffect(() => { setCode(lang); }, [lang]);                       // the chosen language switches the lessons at once
  const inApp = embeddedLearn(code);
  useEffect(() => {
    if (!open || !inApp) return undefined;
    let dead = false;
    setItems(null); setCur(0);
    api('/api/v30/radio/channels?lang=' + encodeURIComponent(lang) + '&group=learn&state=' + code)
      .then((r) => { if (!dead) setItems((r && r.items) || []); }).catch(() => { if (!dead) setItems([]); });
    return () => { dead = true; };
  }, [open, code]);                                                  // eslint-disable-line react-hooks/exhaustive-deps
  const item = items && items[cur];
  const english = langHint(code);
  const choices = [[lang, english], ...LEARN_LANGS.filter(([c]) => c !== lang).map(([c, n]) => [c, n])];   // the chosen language first, then Spanish / French
  return (
    <span className="learn-wrap">
      <button type="button" className="learn-btn" onClick={() => setOpen(!open)} title={L('learnTitle')} aria-expanded={open}>🎓 {L('learn')}</button>
      {open && (
        <div className="learn-panel" role="dialog" aria-label={L('learnTitle')}>
          <div className="learn-row">
            <select value={code} onChange={(e) => setCode(e.target.value)} aria-label={L('learnPick')} title={L('learnPick')}>
              {choices.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
            </select>
            {inApp && items && items.length > 1 && (
              <select value={cur} onChange={(e) => setCur(Number(e.target.value))} aria-label={L('learnLesson')} title={L('learnLesson')}>
                {items.map((i, k) => <option key={i.id + k} value={k}>{i.title}</option>)}
              </select>
            )}
            <button type="button" className="learn-x" onClick={() => setOpen(false)} aria-label={L('learnClose')} title={L('learnClose')}>✕</button>
          </div>
          {!inApp && <a className="learn-go cta" href={learnSearchUrl(english)} target="_blank" rel="noreferrer noopener">▶ {L('learnGo', { name: english })}</a>}
          {inApp && items === null && <p className="learn-note">…</p>}
          {inApp && items && !item && <p className="learn-note">{L('learnNone')}</p>}
          {inApp && item && <iframe key={item.id} className="learn-player" title={item.title} src={embedUrl(item)} width="360" height="220"
            allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen />}
          {inApp && <p className="learn-note">{L('learnNote')}</p>}
        </div>
      )}
    </span>
  );
}
