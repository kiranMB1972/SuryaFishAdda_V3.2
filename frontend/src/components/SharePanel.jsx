import React, { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { info as note, warn } from '../lib/notify.js';

/**
 * V1.2 Share for youngsters: WhatsApp, Telegram, Instagram (+ the phone's own share sheet).
 * The app never sees anyone's social login. On a computer the share opens in its OWN window, which closes by itself
 * after the admin's auto-close time (default 3 minutes; 30-second warning, "more time" possible) or on "Done".
 */
export default function SharePanel({ L, lang }) {
  const [open, setOpen] = useState(false);
  const [cfg, setCfg] = useState(null);
  const [win, setWin] = useState(null);
  const timers = useRef([]);

  useEffect(() => { if (open) api('/api/social?lang=' + lang).then(setCfg).catch(() => setCfg({})); }, [open, lang]);
  useEffect(() => () => clearTimers(), []);

  const link = () => (cfg && cfg.siteUrl) || window.location.origin + '/';
  const text = () => ((cfg && cfg.message) || 'Surya Fish Adda, Kollegala: {link}').split('{link}').join(link());
  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  const closeShare = (w, spoken) => {
    clearTimers();
    try { if (w && !w.closed) w.close(); } catch (e) { /* already closed */ }
    setWin(null);
    if (spoken) note(L('shareClosed'), 12000);
  };

  const arm = (w) => {
    clearTimers();
    const mins = Math.max(1, Math.min(30, (cfg && cfg.autoCloseMinutes) || 3));
    timers.current.push(setTimeout(() => warn(L('shareClosingSoon')), (mins * 60 - 30) * 1000));
    timers.current.push(setTimeout(() => closeShare(w, true), mins * 60 * 1000));
    const watch = setInterval(() => { if (w.closed) { clearInterval(watch); setWin(null); clearTimers(); } }, 1500);
    timers.current.push(watch);
  };

  const openShare = (url) => {
    const w = window.open(url, 'sfa_share', 'width=980,height=760,noopener=no');
    if (!w) { window.location.href = url; return; }       // pop-ups blocked: go there directly (phones)
    setWin(w);
    arm(w);
    note(L('shareSafety'), 9000);
  };

  const isPhone = /Android|iPhone|iPad/i.test(navigator.userAgent);
  const nativeShare = () => navigator.share({ title: 'Surya Fish Adda', text: text(), url: link() }).catch(() => {});
  const whatsapp = () => openShare((isPhone ? 'whatsapp://send?text=' : 'https://web.whatsapp.com/send?text=') + encodeURIComponent(text()));
  const telegram = () => openShare('https://t.me/share/url?url=' + encodeURIComponent(link()) + '&text=' + encodeURIComponent(text().split(link()).join('').trim()));
  const instagram = () => {
    try { navigator.clipboard.writeText(text()); note(L('shareCopied')); } catch (e) { /* old browser */ }
    openShare(cfg && cfg.instagram ? 'https://www.instagram.com/' + cfg.instagram + '/' : 'https://www.instagram.com/');
  };

  return (
    <div className="share-wrap">
      <button className="share-btn share-icon" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={L('share')} title={L('share')}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="shGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff3b0" /><stop offset="0.45" stopColor="#f0c445" /><stop offset="1" stopColor="#a8780c" /></linearGradient></defs><path fill="url(#shGold)" stroke="#7a5803" strokeWidth="0.6" d="M18 16a3 3 0 0 0-2.4 1.2l-6.7-3.4a3 3 0 0 0 0-1.6l6.7-3.4A3 3 0 1 0 15 7a3 3 0 0 0 .1.8L8.4 11.2a3 3 0 1 0 0 1.6l6.7 3.4A3 3 0 1 0 18 16Z" /></svg>
        {/* V3.1: the word "Share" is gone - the gold 3D icon only (the word stays as its hover hint and screen-reader name) */}
      </button>
      {open && (
        <div className="share-pop" role="menu">
          <button className="sh sh-wa" onClick={whatsapp}>{L('shareWhatsApp')}</button>
          <button className="sh sh-tg" onClick={telegram}>{L('shareTelegram')}</button>
          <button className="sh sh-ig" onClick={instagram}>{L('shareInstagram')}</button>
          {navigator.share && <button className="sh" onClick={nativeShare}>{L('shareMore')}</button>}
          {cfg && (cfg.whatsapp || cfg.instagram || cfg.telegram) && <div className="sh-follow">
            <span>{L('followUs')}</span>
            {cfg.whatsapp && <a href={'https://wa.me/' + cfg.whatsapp.replace(/[^0-9]/g, '')} target="_blank" rel="noreferrer">WhatsApp</a>}
            {cfg.instagram && <a href={'https://www.instagram.com/' + cfg.instagram + '/'} target="_blank" rel="noreferrer">Instagram</a>}
            {cfg.telegram && <a href={cfg.telegram.indexOf('http') === 0 ? cfg.telegram : 'https://t.me/' + cfg.telegram.replace(/^@/, '')} target="_blank" rel="noreferrer">Telegram</a>}
          </div>}
          {win && <button className="cta small sh-done" onClick={() => closeShare(win, true)}>{L('shareDone')}</button>}
          {win && <button className="ghost small" onClick={() => arm(win)}>{L('shareMoreTime')}</button>}
        </div>
      )}
    </div>
  );
}
