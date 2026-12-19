import React, { useEffect, useState } from 'react';
import { watchMic, NO_MIC_TEXT } from './micCheck.js';
import './no-mic.css';

/** V7.3: a flashing sticker in the bottom-left corner while this PC has no microphone (voice listening is switched off meanwhile). */
export function useMicState() {
  const [s, setS] = useState('unknown');
  useEffect(() => watchMic(setS), []);
  return s;
}

export default function NoMicSticker() {
  const s = useMicState();
  if (s !== 'none') return null;
  return <div className="no-mic-sticker" role="status" aria-live="polite"><span aria-hidden="true">🎤⃠</span> {NO_MIC_TEXT}</div>;
}
