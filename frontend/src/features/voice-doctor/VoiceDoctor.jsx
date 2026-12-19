import React, { useEffect, useRef, useState } from 'react';
import { ORDER, NAMES, browserInfo, voicesFor, diagnose, run, judge } from './logic.js';
import { voiceFits, stopSpeaking, hasSpeech } from '../../lib/voice.js';
import './voice-doctor.css';

const log = (k, a, d) => { try { window.dispatchEvent(new CustomEvent('fishadda:log', { detail: { k, a, d } })); } catch (e) { /* never */ } };

/** "Check voices" link in the header + the panel it opens. Never opens by itself; it only glows when a language has no fitting voice. */
export default function VoiceDoctor({ label }) {
  const [open, setOpen] = useState(false);
  const [attn, setAttn] = useState(false);
  const [voices, setVoices] = useState([]);
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  const read = () => { try { const v = synth ? synth.getVoices() || [] : []; setVoices(v); return v; } catch (e) { log('e', 'voice-doctor', 'voice list failed: ' + e.message); return []; } };

  useEffect(() => {
    alive.current = true;
    const update = () => { const v = read(); if (v.length) setAttn(judge(v, [], voiceFits).some((r) => r.status !== 'ok')); };
    update();
    if (synth && synth.addEventListener) synth.addEventListener('voiceschanged', update);
    return () => { alive.current = false; if (synth && synth.removeEventListener) synth.removeEventListener('voiceschanged', update); };
  }, []);

  const start = async (codes) => {
    if (busy || !hasSpeech()) return;
    setBusy(true); stopSpeaking();                                   // the page's own narration steps aside while a sample plays
    setResults((rs) => rs.filter((r) => codes.indexOf(r.code) < 0));
    try {
      await run({ synth, Utterance: window.SpeechSynthesisUtterance, fits: voiceFits }, codes, { stopped: () => !alive.current, onResult: (r) => { if (alive.current) setResults((rs) => rs.concat(r)); log(r.status === 'ok' ? 'i' : 'w', 'voice-check', r.code + ': ' + r.status + (r.used ? ' (' + r.used + ')' : '')); } });
    } catch (e) { log('e', 'voice-doctor', 'audition failed: ' + e.message); }
    if (alive.current) setBusy(false);
  };
  // V2.4: a click anywhere outside the panel (and outside its button) also closes it
  useEffect(() => {
    if (!open) return undefined;
    const out = (e) => { const el = e.target; if (el && el.closest && !el.closest('.vdoc') && !el.closest('.vdoc-btn')) close(); };
    document.addEventListener('pointerdown', out, true);
    return () => document.removeEventListener('pointerdown', out, true);
  }, [open]);
  const close = () => { if (busy) { try { synth.cancel(); } catch (e) { /* ignore */ } } setOpen(false); setBusy(false); };
  const info = browserInfo(typeof navigator !== 'undefined' ? navigator : null);
  const langs = judge(voices, results, voiceFits);
  const items = open ? diagnose({ browser: info, speechApi: hasSpeech(), voices, languages: langs }) : [];
  const text = (r) => { const f = voicesFor(voices, r.code, voiceFits); return ({ ok: 'OK' + (r.used ? ' - ' + r.used : ''), 'other-accent': 'only another country\'s voice - not used', silent: 'did NOT start', error: 'error: ' + r.error, 'no-voice': 'no voice found' })[r.status] || f.want; };

  return (
    <>
      <button className={'vdoc-btn' + (attn ? ' vdoc-attn' : '')} onClick={() => { if (open) { close(); log('i', 'voice-doctor', 'panel closed (button)'); return; } read(); setOpen(true); log('i', 'voice-doctor', 'panel opened'); }} aria-expanded={open} title={label}>{/* V2.4 BUG FIX: a second click CLOSES the panel (it only opened before) */}{attn ? label + ' !' : label}</button>
      {open && (
        <div className="vdoc" role="dialog" aria-label={label} onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
          <div className="vdoc-head"><b>{label}</b> - {info.legacyEdge ? 'old Edge' : info.edge ? 'Microsoft Edge ' + info.version : info.chrome ? 'Chrome ' + info.version : 'this browser'}</div>
          <div className="vdoc-small">{voices.length} voice(s) listed. The page cannot hear your speakers: after a sample, YOU confirm by ear.</div>
          <div className="vdoc-row">
            <button disabled={busy} onClick={() => start(ORDER)}>{busy ? 'Auditioning...' : 'Audition all languages'}</button>
            <button onClick={() => { read(); setTimeout(read, 700); }}>Reload voices</button>
            <button onClick={close}>Close</button>
          </div>
          {langs.map((r) => (
            <div className="vdoc-line" key={r.code}>
              <span className={r.status === 'ok' ? 'vdoc-ok' : 'vdoc-bad'}>{(r.status === 'ok' ? '✔ ' : '✖ ') + NAMES[r.code]}</span>
              <span className="vdoc-st">{text(r)}</span>
              <button disabled={busy} onClick={() => start([r.code])}>Hear</button>
            </div>
          ))}
          {items.length > 0 ? (
            <>
              <div className="vdoc-todo">What to do</div>
              {items.map((it, i) => (
                <div className={'vdoc-card vdoc-' + it.level} key={i}>
                  <div className="vdoc-t">{it.text}</div><div className="vdoc-small">{it.fix}</div>
                  {it.links.map((l) => <a key={l[1]} href={l[1]} target="_blank" rel="noopener noreferrer">{l[0]}</a>)}
                </div>
              ))}
              <div className="vdoc-small">Windows and Edge must ask you before installing a voice pack or an update - this page cannot do that silently.</div>
            </>
          ) : <div className="vdoc-small">Everything looks fine. If you still hear nothing: raise the volume and choose the right speakers.</div>}
        </div>
      )}
    </>
  );
}
