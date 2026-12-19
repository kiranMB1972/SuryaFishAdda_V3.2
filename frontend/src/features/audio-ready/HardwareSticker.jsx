import React, { useEffect, useState } from 'react';
import { watchHardware, stickers } from './hardware.js';
import '../mic-ready/no-mic.css';

/** V8.0: corner notes about the PC's sound hardware - speaker first, microphone optional. A note flashes for 8 s, then stays steady and calm;
 *  tapping the greyed mic orb makes the microphone note flash again. Never blocks a tap (pointer-events: none). */
export default function HardwareSticker() {
  const [hw, setHw] = useState({ speaker: 'unknown', mic: 'unknown' });
  const [flash, setFlash] = useState(true);
  useEffect(() => watchHardware(setHw), []);
  useEffect(() => { setFlash(true); const t = setTimeout(() => setFlash(false), 8000); return () => clearTimeout(t); }, [hw.speaker, hw.mic]);
  useEffect(() => { let t; const on = () => { setFlash(true); clearTimeout(t); t = setTimeout(() => setFlash(false), 8000); }; window.addEventListener('fishadda:mic-nudge', on); return () => { window.removeEventListener('fishadda:mic-nudge', on); clearTimeout(t); }; }, []);
  const list = stickers(hw.speaker, hw.mic);
  if (!list.length) return null;
  return (
    <div className="hw-stack" role="status" aria-live="polite">
      {list.map((s) => <div key={s.id} className={'hw-sticker hw-' + s.id + (flash ? ' hw-flash' : ' hw-calm')}><span aria-hidden="true">{s.id === 'speaker' ? '🔇' : '🎤⃠'}</span> {s.text}</div>)}
    </div>
  );
}
