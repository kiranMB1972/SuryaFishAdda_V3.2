import React, { useEffect, useState } from 'react';
import { sharedMute } from '../narration-mute/state.js';
import './mute-glow.css';

/**
 * V3.0: while the narration is MUTED a red, glowing speaker pill stays in the header on every customer screen; one tap turns the voice
 * back on. Owner, Dec 11 2026: "when the mute button is on, its appearance should be red and glowing. Users may / will forget vocal muted."
 */
export default function MutedPill({ label }) {
  const mute = sharedMute();
  const [muted, setMuted] = useState(mute.isMuted());
  useEffect(() => mute.subscribe((m) => setMuted(m)), []);
  if (!muted) return null;
  return (
    <button type="button" className="muted-pill" onClick={() => mute.set(false, 'header-pill')} title={label} aria-label={label}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3Zm13 0-1.4 1.4L16.2 12l-1.6 1.6L16 15l1.6-1.6L19.2 15l1.4-1.4L19 12l1.6-1.6L19.2 9l-1.6 1.6L16 9Z" /></svg>
    </button>
  );
}
