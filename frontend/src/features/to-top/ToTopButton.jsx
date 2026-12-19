import React, { useEffect, useState } from 'react';
import { glideTo } from '../glide-scroll/glide.js';
import { shouldShow, glideMs } from './logic.js';
import './to-top.css';

/** A floating "back to top" pill (arrow + the words in the customer's language). The page glides up slowly with an ease-in-out. */
export default function ToTopButton({ label }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let raf = 0;
    const read = () => { raf = 0; setShow(shouldShow(window.scrollY || 0, window.innerHeight)); };
    const on = () => { if (!raf) raf = requestAnimationFrame(read); };
    window.addEventListener('scroll', on, { passive: true });
    read();
    return () => { window.removeEventListener('scroll', on); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return (
    <button className={'totop' + (show ? ' totop-on' : '')} onClick={() => { try { window.dispatchEvent(new CustomEvent('fishadda:log', { detail: { k: 'i', a: 'to-top', d: 'back to top from ' + Math.round(window.scrollY || 0) + ' px' } })); } catch (e) { /* never */ } glideTo(0, glideMs(window.scrollY || 0)); }} aria-label={label} title={label} tabIndex={show ? 0 : -1} aria-hidden={!show}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 5.5 4.5 13l1.6 1.6L12 8.7l5.9 5.9 1.6-1.6L12 5.5Zm0 6.2L4.5 19.2l1.6 1.6L12 14.9l5.9 5.9 1.6-1.6L12 11.7Z" /></svg>
      <span>{label}</span>
    </button>
  );
}
