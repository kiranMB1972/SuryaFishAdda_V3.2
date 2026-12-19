import React, { useEffect, useState } from 'react';
import { langInfo } from '../../lib/i18n.js';
import RadioButton from '../devotional-radio/RadioButton.jsx';
import { monthShort } from '../header-words/words.js';   // V5.0
import { dateTextLocal, dateText, timeText, dayText, needleAngle } from './clockText.js';
import './clock-compass.css';

/**
 * V2.4: compass + live clock (DD-Mon-YYYY HH:MI:SS, day name in the chosen language) + the devotional radio switch beside it.
 * Cheap on old PCs: one text update a second, nothing while the tab is hidden. The compass turns with a phone / tablet that has a
 * compass sensor; on a desktop PC (no sensor) it simply shows north up.
 */
export default function ClockCompass({ lang }) {
  const [now, setNow] = useState(() => new Date());
  const [heading, setHeading] = useState(null);
  useEffect(() => {
    const id = setInterval(() => { if (!document.hidden) setNow(new Date()); }, 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const on = (e) => {
      const h = e.webkitCompassHeading != null ? e.webkitCompassHeading : (e.absolute && e.alpha != null ? 360 - e.alpha : null);
      if (h != null) setHeading(Math.round(h));
    };
    const ev = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    window.addEventListener(ev, on);
    return () => window.removeEventListener(ev, on);
  }, []);
  const locale = langInfo(lang).locale;
  return (
    <div className="clock-panel" dir="ltr">
      <svg className="compass" viewBox="0 0 64 64" role="img" aria-label={heading == null ? 'Compass (north up)' : 'Compass ' + heading + '°'}>
        <defs>
          <radialGradient id="cmpFace" cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#fffbea" /><stop offset="1" stopColor="#e9d49a" /></radialGradient>
          <linearGradient id="cmpRim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1b8" /><stop offset="0.5" stopColor="#d4a017" /><stop offset="1" stopColor="#7a5803" /></linearGradient>
        </defs>
        <circle cx="32" cy="32" r="30" fill="url(#cmpRim)" />
        <circle cx="32" cy="32" r="25.5" fill="url(#cmpFace)" stroke="#a97c06" strokeWidth="0.8" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <line key={a} x1="32" y1="9" x2="32" y2={a % 90 ? 12 : 14} stroke="#7a5803" strokeWidth={a % 90 ? 0.8 : 1.4} transform={'rotate(' + a + ' 32 32)'} />)}
        <text x="32" y="20.5" textAnchor="middle" fontSize="7" fontWeight="900" fill="#b3261e">N</text>
        <text x="32" y="50" textAnchor="middle" fontSize="6" fontWeight="800" fill="#4a2a6e">S</text>
        <text x="47" y="34.2" textAnchor="middle" fontSize="6" fontWeight="800" fill="#4a2a6e">E</text>
        <text x="17" y="34.2" textAnchor="middle" fontSize="6" fontWeight="800" fill="#4a2a6e">W</text>
        <g className={heading == null ? 'needle idle' : 'needle'} style={{ transform: 'rotate(' + needleAngle(heading) + 'deg)' }}>
          <g className="needle-quiver">{/* V3.0: the needle quivers like a real compass (features/header-clock) */}
            <path d="M32 13 L36 32 L32 30 L28 32 Z" fill="#c62828" />
            <path d="M32 51 L36 32 L32 34 L28 32 Z" fill="#37474f" />
          </g>
          <circle cx="32" cy="32" r="2.4" fill="#d4a017" stroke="#5f4402" strokeWidth="0.6" />
        </g>
      </svg>
      <div className="clock-text">
        <div className="clock-time">{timeText(now)}</div>
        <div className="clock-date">{dateTextLocal(now, monthShort(now, locale, null))}, <span lang={lang}>{dayText(now, locale)}</span></div>
      </div>
      <RadioButton lang={lang} />
    </div>
  );
}
