import React, { useEffect, useRef, useState } from 'react';
import { graphemes, charDelay, clickKind } from './typewriter.js';
import { tick } from './clicks.js';
import './typewriter.css';

/**
 * One welcome line typed character by character (with a soft typewriter click). instant = show it complete at once.
 * onProgress(count) is called while typing (the page uses it to glide the new text into view); onDone() at the end.
 */
export default function TypedLine({ text, instant, onProgress, onDone, className }) {
  const chars = useRef(graphemes(text));
  const [n, setN] = useState(instant ? chars.current.length : 0);
  const cb = useRef({ onProgress, onDone });
  cb.current = { onProgress, onDone };

  useEffect(() => {
    chars.current = graphemes(text);
    if (instant) { setN(chars.current.length); return undefined; }
    let i = 0, timer = 0, stopped = false;
    const delay = charDelay(chars.current.length);
    tick('return');
    const step = () => {
      if (stopped) return;
      i++;
      setN(i);
      tick(clickKind(chars.current[i - 1]));
      if (cb.current.onProgress) cb.current.onProgress(i);
      if (i < chars.current.length) timer = setTimeout(step, delay);
      else if (cb.current.onDone) cb.current.onDone();
    };
    timer = setTimeout(step, 120);
    return () => { stopped = true; clearTimeout(timer); };
  }, [text, instant]);

  const done = n >= chars.current.length;
  return <span className={className}>{chars.current.slice(0, n).join('')}{!done && <i className="typed-caret" aria-hidden="true" />}</span>;
}
