import { sharedLocator } from '../features/locator/locator.js';   // V4.2
import DoorstepPrompt from '../features/doorstep/DoorstepPrompt.jsx';   // V4.2.2
import PinMap from '../features/locator/PinMap.jsx';               // V4.2: drag-the-pin map
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LANGS, t, errorText, langInfo } from '../lib/i18n.js';
import { api, money } from '../lib/api.js';
import { speak, listen, hasListening, stopSpeaking, cancelListening, isPhone } from '../lib/voice.js';
import { keyboardMicHint, chromeIntent, offerChrome as canOfferChrome } from '../features/phone-voice/phoneVoice.js';   // V4.0
import { info as note, warn, error as fail, clear } from '../lib/notify.js';
import TokenChit from '../components/TokenChit.jsx';
import UpiPay from '../components/UpiPay.jsx';
import TokenFloat from '../features/token-float/TokenFloat.jsx';   // V4.0: small hovering token card (TokenChit kept for the counter)
// V2.0 features (each lives in its own folder under features/)
import SpeakButton from '../features/speak-button/SpeakButton.jsx';
import NameInput from '../features/name-input/NameInput.jsx';
import BulkBox from '../features/bulk-order/BulkBox.jsx';                  // V2.1
import BulkPay from '../features/bulk-pay/BulkPay.jsx';                    // V2.1
import { useUpi } from '../features/bulk-pay/useUpi.js';                   // V2.1
import { allVerified, mergePayees } from '../features/bulk-pay/logic.js';  // V2.1
import { needsBulkBox, isBulkCart, isBulkBooking, splitVoiceLines } from '../features/bulk-order/bulk.js';  // V2.1
import { narrator } from '../features/narration/index.js';
import { installDoubleEsc } from '../features/esc-twice/doubleEsc.js';
import ScrollArrows from '../components/ScrollArrows.jsx';

// The phone remembers its own orders (random keys) for today - no login needed.
const KEYS = 'fishadda.myKeys';
function loadKeys() {
  try { const k = JSON.parse(localStorage.getItem(KEYS) || '{}'); return k.day === new Date().toDateString() ? k.list || [] : []; } catch (e) { return []; }
}
function saveKey(key) {
  const list = [key].concat(loadKeys().filter((x) => x !== key)).slice(0, 20);
  try { localStorage.setItem(KEYS, JSON.stringify({ day: new Date().toDateString(), list })); } catch (e) { /* private mode */ }
}

/**
 * Customer ordering - no login, like any food app: menu (tap or speak) -> mobile number -> place order.
 *  At the hotel      -> token at once.
 *  Away (delivery)   -> GPS point shown on the map; customer must confirm it. The question flashes in the panel and is
 *                       spoken again and again; no answer before the timer ends -> auto-cancelled -> fresh booking.
 */
export default function Order({ info, lang, setLang }) {
  const L = (k, v) => t(lang, k, v);
  // V1.1: timers / async replies always use the language chosen NOW (a switch takes effect at once)
  const langRef = useRef(lang);
  langRef.current = lang;
  const T = (k, v) => t(langRef.current, k, v);
  const rtl = langInfo(lang).rtl;
  const [step, setStep] = useState('menu');
  const [bulk, setBulk] = useState(null);                 // V2.1: {code, queue:[{code,qty}]} while the bulk box is open
  const upiHook = useUpi(step === 'token');             // V2.1: Rs 1 check state, UPI ids and the bulk limits from the Java service
  const limits = upiHook.limits;
  const [phone, setPhone] = useState(() => { try { return localStorage.getItem('fishadda.phone') || ''; } catch (e) { return ''; } });
  const [menu, setMenu] = useState([]);
  // V1.2 safe cart: survives a refresh or an accidental close (restored once, below)
  const [cart, setCart] = useState(() => { try { return JSON.parse(localStorage.getItem('fishadda.cart') || '{}') || {}; } catch (e) { return {}; } });
  const [suggest, setSuggest] = useState([]);
  const [name, setName] = useState('');
  const [manual, setManual] = useState(false);
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pending, setPending] = useState(null);
  const [left, setLeft] = useState(0);
  const [booking, setBooking] = useState(null);
  const [mine, setMine] = useState([]);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const endAt = useRef(0);
  const [editing, setEditing] = useState(false);          // V6.0: "No, change it" -> typing the address, countdown paused
  const editingRef = useRef(false); editingRef.current = editing;
  const addrRef = useRef(null);
  const lastHold = useRef(0);

  const showError = (e) => {
    fail(errorText(langRef.current, e && e.code, e && e.message));     // shown AND spoken (notify speaks)
    if (e && e.code === 'AUTO_CANCELLED') setStep('cancelled');
  };

  // menu in the chosen language
  useEffect(() => { api('/api/menu?lang=' + lang).then(setMenu).catch(showError); }, [lang]);
  const names = useMemo(() => { const m = {}; menu.forEach((i) => { m[i.code] = i.name; }); return m; }, [menu]);
  const lines = Object.keys(cart).filter((c) => cart[c] > 0).map((c) => ({ code: c, qty: cart[c] }));
  const itemsTotal = lines.reduce((s, l) => { const m = menu.find((x) => x.code === l.code); return s + (m ? m.price * l.qty : 0); }, 0);

  const refreshMine = () => {
    const keys = loadKeys();
    if (keys.length) api('/api/customer/track?keys=' + keys.join(',')).then(setMine).catch(() => {});
  };
  useEffect(() => {                       // light polling: only while this phone has orders of today
    refreshMine();
    const id = setInterval(() => { if (loadKeys().length && !document.hidden) refreshMine(); }, 8000);
    return () => clearInterval(id);
  }, []);

  // first visit to the menu: tell that the earlier selection is back (V2.0: the voice introduces the whole menu instead, see below)
  useEffect(() => { if (Object.keys(cart).some((c) => cart[c] > 0)) note(L('cartRestored')); }, []);

  // V2.0 narration: the voice introduces the menu - every dish with its price - in the language chosen now. Esc twice stops it.
  const hasMenu = menu.length > 0;
  useEffect(() => {
    if (step !== 'menu' || !hasMenu) return undefined;
    const timer = setTimeout(() => narrator.start(lang), 1200);          // lets the short "language selected" notice finish first
    return () => { clearTimeout(timer); narrator.stop(); };
  }, [lang, step, hasMenu]);
  useEffect(() => installDoubleEsc(() => narrator.stop()), []);
  // V2.2: the Spanish / French narration links in the header: switch to that language, or tell the menu again when it is already on
  useEffect(() => {
    const on = (e) => {
      const code = e.detail && e.detail.code;
      if (!code) return;
      if (code !== langRef.current) setLang(code);
      else if (step === 'menu' && hasMenu) { narrator.stop(); narrator.start(code); }
    };
    window.addEventListener('fishadda:intl', on);
    return () => window.removeEventListener('fishadda:intl', on);
  }, [step, hasMenu]);

  // ===================== V1.2 guardian for novice users =====================
  useEffect(() => { try { localStorage.setItem('fishadda.cart', JSON.stringify(cart)); } catch (e) { /* private mode */ } }, [cart]);

  // leaving with an unfinished order asks first
  useEffect(() => {
    const busyOrder = Object.keys(cart).some((c) => cart[c] > 0) || step === 'address';
    if (!busyOrder) return undefined;
    const h = (e) => { e.preventDefault(); e.returnValue = T('leaveWarn'); return e.returnValue; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [cart, step]);

  // connection watchdog: tells the customer at once, recovers by itself
  useEffect(() => {
    const off = () => warn(T('offline'), 0);
    const on = () => { clear('warn'); note(T('backOnline')); };
    window.addEventListener('offline', off);
    window.addEventListener('online', on);
    if (navigator.onLine === false) off();
    return () => { window.removeEventListener('offline', off); window.removeEventListener('online', on); };
  }, []);

  // idle helper: an empty cart and no touch for 25 s -> one gentle hint; 70 s -> one more; then quiet (never nags)
  useEffect(() => {
    if (step !== 'menu') return undefined;
    let last = Date.now(), level = 0;
    const touch = () => { last = Date.now(); };
    const id = setInterval(() => {
      const empty = !Object.keys(cartRef.current).some((c) => cartRef.current[c] > 0);
      const idle = (Date.now() - last) / 1000;
      if (!empty || document.hidden) return;
      if (level === 0 && idle > 25) { level = 1; note(T('hintIdle')); }
      else if (level === 1 && idle > 70) { level = 2; note(T('hintIdle2')); }
    }, 5000);
    window.addEventListener('pointerdown', touch);
    window.addEventListener('keydown', touch);
    return () => { clearInterval(id); window.removeEventListener('pointerdown', touch); window.removeEventListener('keydown', touch); };
  }, [step]);
  const cartRef = useRef(cart);
  cartRef.current = cart;

  // closing-time warner (India time): 15 and 5 minutes before closing
  useEffect(() => {
    if (!info || !info.closes) return undefined;
    const said = {};
    const check = () => {
      const [h, m] = info.closes.split(':').map(Number);
      const now = new Date(Date.now() + (330 + new Date().getTimezoneOffset()) * 60000);
      const left = h * 60 + m - (now.getHours() * 60 + now.getMinutes());
      [15, 5].forEach((mark) => { if (left > 0 && left <= mark && !said[mark]) { said[mark] = true; warn(T('closingSoon', { m: left })); } });
    };
    check();
    const id = setInterval(check, 60000);
    return () => clearInterval(id);
  }, [info && info.closes]);

  // mobile number auto-correct: +91 / 91 / 0 / spaces removed; a wrong number is pointed out
  const cleanPhone = (raw) => {
    let d = String(raw || '').replace(/[^0-9]/g, '');
    if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
    else if (d.length === 11 && d[0] === '0') d = d.slice(1);
    return d;
  };
  const phoneOk = (d) => /^[6-9][0-9]{9}$/.test(d);
  const fixPhone = () => {
    if (!phone) return true;
    const d = cleanPhone(phone);
    if (d !== phone) setPhone(d);
    if (!phoneOk(d)) { warn(T('hintPhone')); return false; }
    return true;
  };

  // V2.1: more than 10 plates of a dish = a BULK order. The + stops, a spoken notice is flashed, and a small gift-like box opens with 11 typed.
  const openBulk = (code, qty, queue) => {
    const m = menu.find((x) => x.code === code);
    setBulk({ code, initial: qty || limits.bulkFrom, queue: queue || [] });
    note(T('bulkNoticed', { dish: m ? m.name : code }));
  };
  const nextBulk = (b) => { const q = (b && b.queue) || []; if (q.length) openBulk(q[0].code, q[0].qty, q.slice(1)); else setBulk(null); };
  // ==========================================================================

  // V1.1: language switched -> stop the old voice and listening at once, clear old-language notices, confirm in the new one
  const firstLang = useRef(true);
  useEffect(() => {
    if (firstLang.current) { firstLang.current = false; return; }
    cancelListening();
    stopSpeaking();
    clear();
    setListening(false);
    note(L('langSwitched'));
  }, [lang]);

  // V1.1: Esc stops listening
  useEffect(() => {
    if (!listening) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') stopListening(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [listening]);

  // ---------------- cart ----------------
  const bump = (code, d) => {
    if (needsBulkBox(cart[code] || 0, d, limits)) { if (!bulk) openBulk(code, limits.bulkFrom); return; }   // V2.1: never one more by + past 10
    setCart((c) => ({ ...c, [code]: Math.max(0, Math.min(limits.maxQty, (c[code] || 0) + d)) }));
  };
  // V2.1: a tap on a fish in the big tank adds that dish (the tank sends "fishadda:pick")
  const bumpRef = useRef(null); bumpRef.current = (code) => { if (!(info && !info.openNow)) bump(code, 1); };
  useEffect(() => {
    if (step !== 'menu') return undefined;
    const on = (e) => { if (e && e.detail && e.detail.code) bumpRef.current(e.detail.code); };
    window.addEventListener('fishadda:pick', on);
    return () => window.removeEventListener('fishadda:pick', on);
  }, [step]);
  // V2.1: spoken notices when the payment of the shown order turns paid, or the hotel did not find it
  const seenPay = useRef({});
  useEffect(() => {
    if (step !== 'token' || !booking) return;
    const cur = mine.find((b) => b.customerKey === booking.customerKey) || booking, was = seenPay.current[cur.customerKey];
    if (was) {
      if (!was.paid && cur.paid) note(L('paidOk') + ' ✓');
      else if (was.claimed && !cur.paymentClaimed && !cur.paid) warn(L('payNotReceived'));
    }
    seenPay.current[cur.customerKey] = { paid: !!cur.paid, claimed: !!cur.paymentClaimed };
  }, [mine, booking, step]);
  const removeLine = (code) => setCart((c) => ({ ...c, [code]: 0 }));
  const priceOf = (code) => { const m = menu.find((x) => x.code === code); return m ? Number(m.price) : 0; };

  const [chromeOffer, setChromeOffer] = useState(false);   // V4.0: Edge on Android cannot listen -> offer Chrome
  const stopped = useRef(false);
  const stopListening = () => { stopped.current = true; cancelListening(); setListening(false); warn(T('listenCancelled')); };

  const voiceOrder = async () => {
    // V4.0: Edge on a phone cannot listen (no SpeechRecognition): point to the keyboard microphone, focus the dish box, offer Chrome
    if (!hasListening()) {
      if (isPhone()) {
        warn(L('voiceUnavailable') + ' ' + keyboardMicHint(lang), 12000, { lang: 'en', silent: true });
        const box = document.querySelector('.order input[type="search"], .order input[type="text"]'); if (box) box.focus();
        if (canOfferChrome(navigator.userAgent, false)) setChromeOffer(true);
        return;
      }
      warn(L('voiceUnavailable')); return;
    }
    const spokenIn = lang;
    stopped.current = false;
    setListening(true);
    try {
      const heard = await listen(spokenIn);
      if (stopped.current || spokenIn !== langRef.current) return;        // cancelled or language switched meanwhile
      if (!heard) { warn(T('notHeard')); return; }
      const found = await api('/api/voice/parse', { method: 'POST', body: { text: heard, lang: spokenIn } });
      if (spokenIn !== langRef.current) return;
      if (!found.length) {
        const sug = await api('/api/voice/suggest', { method: 'POST', body: { text: heard, lang: spokenIn } }).catch(() => []);
        setSuggest(sug || []);
        if (sug && sug.length) warn(T('heard') + ': “' + heard + '”. ' + T('didYouMean') + ' ' + sug.map((x) => x.name).join(', '), null, { say: T('didYouMean') + ' ' + sug.map((x) => x.name).join(', ') });
        else warn(T('heard') + ': “' + heard + '”. ' + T('notHeard'), null, { say: T('notHeard') });
        return;
      }
      setSuggest([]);
      const { plain: accepted, big } = splitVoiceLines(found, limits);   // V2.1: spoken numbers above 10 go through the bulk box, one by one
      if (accepted.length) {
        setCart((c) => { const n = { ...c }; accepted.forEach((f) => { n[f.code] = Math.min(limits.maxQty, (n[f.code] || 0) + f.qty); }); return n; });
        note(T('heard') + ': ' + accepted.map((f) => f.qty + ' ' + f.name).join(', '));
      }
      if (big.length) openBulk(big[0].code, big[0].qty, big.slice(1).map((f) => ({ code: f.code, qty: f.qty })));
    } catch (e) {
      if (e && e.code) showError(e); else warn(T('voiceUnavailable'));
    } finally { setListening(false); }
  };

  // ---------------- place order ----------------
  const position = () => new Promise((resolve) => {
    const known = sharedLocator().marker();                                 // V4.2: the marker found when the app opened (fresh, 5 min)
    if (known && known.acc <= 100) { resolve({ lat: known.lat, lng: known.lng, acc: known.acc }); return; }
    if (!navigator.geolocation) { resolve(null); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  });

  const place = async (confirmRepeat) => {
    if (!lines.length) { warn(L('emptyCart')); return; }
    if (!fixPhone()) return;
    try { if (phone) localStorage.setItem('fishadda.phone', phone); } catch (e) { /* ignore */ }
    setBusy(true);
    try {
      let pos = null;
      if (!manual) { setStep('locating'); pos = await position(); }
      if (!pos && !address.trim()) { setManual(true); setStep('menu'); warn(errorText(langRef.current, 'ADDRESS_NEEDED')); return; }
      const r = await api('/api/customer/orders', { method: 'POST', body: {
        items: lines, lang: langRef.current, phone: cleanPhone(phone) || null, confirmRepeat: confirmRepeat === true, lat: pos ? pos.lat : null, lng: pos ? pos.lng : null, accuracyMetres: pos ? pos.acc : null,
        addressText: address || null, landmark: landmark || null, customerName: name || null } });
      if (r.kind === 'BOOKED') { gotToken(r.booking); note(T('atHotel'), null, { silent: true }); return; }
      setPending(r.pending);
      endAt.current = Date.now() + r.pending.secondsLeft * 1000;
      setLeft(r.pending.secondsLeft);
      setStep('address');
      if (!address && r.pending.addressText) setAddress(r.pending.addressText);   // written by the server from Google Maps
    } catch (e) {
      setStep('menu');
      if (e && e.code === 'REPEAT_ORDER') {                     // V1.2 repeat-order guard: ask, then go on if they say yes
        const q = T('repeatOrder', { t: e.message });
        speak(q, langRef.current, { interrupt: true });
        setBusy(false);
        if (window.confirm(q)) place(true);
        return;
      }
      showError(e);
    } finally { setBusy(false); }
  };

  const gotToken = (b) => {
    clear('warn');
    try { localStorage.removeItem('fishadda.cart'); } catch (e) { /* ignore */ }
    saveKey(b.customerKey);
    setBooking(b);
    setStep('token');
    setCart({});
    setPending(null);
    refreshMine();
    speak(T('tokenIs') + ' ' + b.tokenNo, langRef.current, { interrupt: true });
  };

  // ---------------- address confirmation: countdown, flashing panel, repeated voice ----------------
  useEffect(() => {
    if (step !== 'address' || !pending) return undefined;
    // flashes in the warning panel AND is spoken, again every 12 s, always in the language chosen now
    const ask = () => editingRef.current ? null : warn(T('confirmAddressQ') + ' — ' + Math.max(0, Math.round((endAt.current - Date.now()) / 1000)) + ' ' + T('secondsLeft'),
      null, { say: T('confirmAddressQ') });
    ask();
    let n = 0;
    const tick = setInterval(() => {
      const s = Math.max(0, Math.round((endAt.current - Date.now()) / 1000));
      setLeft(s);
      n++;
      if (n % 12 === 0 && s > 0 && !editingRef.current) ask();
      if (n % 5 === 0) api('/api/customer/orders/' + pending.id).then((p) => { if (p.state === 'CANCELLED_NO_RESPONSE') setStep('cancelled'); }).catch(() => {});
      if (s === 0) setStep('cancelled');
    }, 1000);
    return () => { clearInterval(tick); clear('warn'); };
  }, [step, pending && pending.id]);

  useEffect(() => {
    if (step !== 'cancelled') return;
    stopSpeaking();
    fail(T('autoCancelled'));
  }, [step]);

  useEffect(() => { if (step !== 'address') setEditing(false); }, [step]);   // V6.0

  const confirmAddress = async () => {
    setBusy(true);
    try {
      const b = await api('/api/customer/orders/' + pending.id + '/confirm', { method: 'POST', body: { addressText: address || null, landmark: landmark || null } });
      gotToken(b);
    } catch (e) { showError(e); } finally { setBusy(false); }
  };
  // V4.2: the customer moved the pin - the server gives the new distance and written address (typed text is never overwritten)
  const movePin = async (lat, lng) => {
    try {
      const before = pending.addressText || '';
      const r = await api('/api/customer/orders/' + pending.id + '/pin', { method: 'POST', body: { lat, lng, accuracyMetres: null } });
      setPending((p) => ({ ...p, ...r }));                                   // the map is not rebuilt (it only mounts once)
      if (r.addressText && (!address || address === before)) setAddress(r.addressText);
    } catch (e) { showError(e); }
  };
  // V6.0: "No, change it" no longer cancels and jumps to the menu (V5.2). The order is kept, the countdown waits on the server
  // (POST .../editing, v6/addressedit), and the cursor stops at the END of the address text, waiting for the customer to type.
  // When done, "Yes, deliver here" books it with the corrected address. Old V5.2 code:
  //   try { await api('/api/customer/orders/' + pending.id + '/reject', { method: 'POST' }); } catch (e) { /* cancelled anyway */ }
  //   setPending(null); setManual(true); setStep('menu');
  const holdEdit = async () => {
    lastHold.current = Date.now();
    try { const r = await api('/api/customer/orders/' + pending.id + '/editing', { method: 'POST' }); endAt.current = Date.now() + r.secondsLeft * 1000; setLeft(r.secondsLeft); } catch (e) { /* the normal countdown carries on */ }
  };
  const rejectAddress = () => {
    setEditing(true); clear('warn'); stopSpeaking(); holdEdit();
    requestAnimationFrame(() => {
      const el = addrRef.current; if (!el) return;
      el.focus(); const n = el.value.length; try { el.setSelectionRange(n, n); } catch (e) { /* old browser */ }
      el.scrollTop = el.scrollHeight;
      if (el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
  };
  const typedAddress = (v) => { setAddress(v); if (editingRef.current && Date.now() - lastHold.current > 30000) holdEdit(); };
  const fresh = () => { setCart({}); setPending(null); setBooking(null); setAddress(''); setLandmark(''); setManual(false); setStep('menu'); };

  // ---------------- screens ----------------
  if (step === 'locating') {
    return <section className="order narrow" dir={rtl ? 'rtl' : 'ltr'}><div className="card center"><div className="spinner" aria-hidden="true" /><p>{L('findingLocation')}</p></div></section>;
  }

  if (step === 'address' && pending) {
    const map = pending.lat != null ? 'https://maps.google.com/maps?q=' + pending.lat + ',' + pending.lng + '&z=17&output=embed' : null;
    return (
      <section className="order" dir={rtl ? 'rtl' : 'ltr'}>
        <div className="confirm-banner" role="alert">
          <span className="confirm-q">{L('confirmAddressQ')}</span>
          {editing ? <span className="confirm-count" title="Paused while you type"><b>⏸</b> ✎</span>
            : <span className="confirm-count"><b>{left}</b> {L('secondsLeft')}</span>}
        </div>
        <div className="address-layout">
          {/* V4.2: the Google embed is replaced by a pin the customer can drag to the exact door (features/locator)
          {map && <iframe className="map" title="map" src={map} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />} */}
          {map && <PinMap lat={pending.lat} lng={pending.lng} hint="Drag the pin to your door, or tap the map." failText="The map needs the internet - please check the address text." onMove={movePin} />}
          <div className="card">
            <div className="row address-top-row">
              <button className="cta go" disabled={busy} onClick={confirmAddress}>{L('yes')}</button>
              <button className="ghost" disabled={busy} onClick={rejectAddress}>{L('no')}</button>
            </div>
            <label className="field"><span>{L('typeAddress')}</span><textarea ref={addrRef} rows={3} value={address} onChange={(e) => typedAddress(e.target.value)} className={editing ? 'addr-editing' : ''} /></label>
            <label className="field"><span>{L('landmark')}</span><input value={landmark} onChange={(e) => setLandmark(e.target.value)} /></label>
            {pending.mapsLink && <a className="small-link" href={pending.mapsLink} target="_blank" rel="noreferrer">Google Maps ({pending.distanceKm} km)</a>}
            <div className="sum">
              <div><span>{L('itemsTotal')}</span><span>{money(pending.itemsTotal)}</span></div>
              <div><span>{L('deliveryCharge')}</span><span>{money(pending.deliveryCharge)}</span></div>
              <div className="sum-total"><span>{L('grandTotal')}</span><span>{money(pending.grandTotal)}</span></div>
              <p className="muted">{L('cashOnDelivery')}</p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (step === 'cancelled') {
    return (
      <section className="order narrow" dir={rtl ? 'rtl' : 'ltr'}>
        <div className="card center cancelled"><p className="big-text">{L('autoCancelled')}</p><button className="cta" onClick={fresh}>{L('bookAgain')}</button></div>
      </section>
    );
  }

  if (step === 'token' && booking) {
    const latest = mine.find((b) => b.customerKey === booking.customerKey) || booking;
    const bulkUnpaid = isBulkBooking(latest, limits) && !latest.paid && latest.status !== 'CANCELLED';
    return (
      <section className="order narrow" dir={rtl ? 'rtl' : 'ltr'}>
        {/* V3.2: <TokenChit booking={latest} label={L('tokenIs')} statusText={L(latest.status)} names={names} totalLabel={L('grandTotal')} hideTotal={bulkUnpaid && !allVerified(upiHook.upi)} /> */}
        <TokenFloat booking={latest} label={L('tokenIs')} statusText={L(latest.status)} billText="Download bill (PDF)" dateText="Date" netText={L('grandTotal')} />
        {bulkUnpaid && <BulkPay booking={latest} info={info} upi={upiHook.upi} L={L} onError={showError} onClaimed={(b) => { setBooking(b); refreshMine(); }} />}
        {latest.status !== 'CANCELLED' && !bulkUnpaid && (
          <UpiPay lang={lang} booking={latest} payees={mergePayees(info && info.upiPayees, upiHook.upi)} L={L} onError={showError}
            razorpay={!!(info && info.razorpayEnabled)} testMode={!!(info && info.razorpayTestMode)}
            onClaimed={(b) => { setBooking(b); refreshMine(); }} />
        )}
        <DoorstepPrompt booking={latest} lang={lang} />{/* V4.2.2: after payment - confirm the exact door */}
        <button className="ghost wide" onClick={fresh}>{L('bookAgain')}</button>
        <MyOrders mine={mine} L={L} onOpen={(b) => setBooking(b)} />
      </section>
    );
  }

  // menu - the main screen holds ONLY the menu and the bill (V1.1); voice + languages float in their own window
  const closed = info && !info.openNow;
  return (
    <section className="order" dir={rtl ? 'rtl' : 'ltr'}>
      {chromeOffer && <p className="card chrome-offer"><a className="cta small" href={chromeIntent(window.location.href)}>Open in Chrome (voice ordering)</a> <button className="ghost small" type="button" onClick={() => setChromeOffer(false)}>×</button></p>}
      <div className="order-layout">
        <ul className="menu-list">
          {menu.map((m) => (
            <li key={m.code} className={cart[m.code] ? 'dish picked' : 'dish'}>
              <span className="dish-name" lang={lang}>{m.name}{lang !== 'en' && <small>{m.nameEn}</small>}</span>
              <span className="dish-price">{money(m.price)}</span>
              {bulk && bulk.code === m.code ? (
                <BulkBox initial={bulk.initial} limits={limits} label={L('bulkLabel')} okLabel={L('bulkOk')} cancelLabel={L('bulkCancel')}
                  onConfirm={(n) => { setCart((c) => ({ ...c, [m.code]: n })); note(L('bulkSet', { n, dish: m.name })); nextBulk(bulk); }}
                  onCancel={() => nextBulk(bulk)}
                  onBad={(r) => warn(L(r === 'BIG' ? 'bulkTooBig' : 'bulkTooSmall', { n: r === 'BIG' ? limits.maxQty : limits.bulkFrom }))} />
              ) : (
              <span className="stepper" dir="ltr">
                <button onClick={() => bump(m.code, -1)} disabled={!cart[m.code]} aria-label="-">−</button>
                <b>{cart[m.code] || 0}</b>
                <button onClick={() => bump(m.code, 1)} disabled={closed || !!bulk} aria-label="+">+</button>
              </span>
              )}
            </li>
          ))}
        </ul>
        <ScrollArrows />
        <aside className="card cart">
          <h2>{L('cart')}</h2>
          {lines.length === 0 ? <p className="muted">{L('emptyCart')}</p> : (
            <ul className="cart-lines">
              {lines.map((l) => (
                <li key={l.code} className="cart-line">
                  <span className="cl-name">{names[l.code] || l.code}<small dir="ltr">{l.qty} × {money(priceOf(l.code))}</small></span>
                  <b className="cl-amt" dir="ltr">{money(priceOf(l.code) * l.qty)}</b>
                  <button className="cl-del" onClick={() => removeLine(l.code)} aria-label={L('remove')} title={L('remove')}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 12H7L6 9Zm4 2v8h2v-8h-2Zm4 0v8h2v-8h-2Z" /></svg>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="sum"><div className="sum-total"><span>{L('itemsTotal')}</span><span>{money(itemsTotal)}</span></div></div>
          <label className="field"><span>{L('mobileDelivery')}</span>
            <input inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} onBlur={fixPhone} placeholder="98xxxxxxxx" dir="ltr" />
          </label>
          <NameInput value={name} onChange={setName} lang={lang} label={L('name')} removeLabel={L('remove')} />
          {manual && <>
            <label className="field"><span>{L('typeAddress')}</span><textarea rows={3} value={address} onChange={(e) => setAddress(e.target.value)} /></label>
            <label className="field"><span>{L('landmark')}</span><input value={landmark} onChange={(e) => setLandmark(e.target.value)} /></label>
          </>}
          <button className="cta" disabled={busy || closed || !lines.length} onClick={() => place(false)}>{L('placeOrder')}</button>
          {closed && <p className="muted">{L('closed')}</p>}
        </aside>
      </div>
      <MyOrders mine={mine} L={L} onOpen={(b) => { setBooking(b); setStep('token'); }} />
      <SpeakButton lang={lang} L={L} listening={listening} onSpeak={voiceOrder} onStop={stopListening} disabled={closed}
        suggest={suggest} onPick={(code) => { bump(code, 1); setSuggest([]); }} />
    </section>
  );
}

function MyOrders({ mine, L, onOpen }) {
  if (!mine || !mine.length) return null;
  return (
    <div className="card mine">
      <h2>{L('myOrders')}</h2>
      <ul>{mine.map((b) => (
        <li key={b.customerKey}>
          <button className="mine-row" onClick={() => onOpen(b)}>
            <b className="mine-token">{b.tokenNo}</b><span>{b.bookedAt.slice(12, 17)}</span>
            <span className={'st st-' + b.status}>{L(b.status)}</span>
            <span>{money(b.grandTotal)}{b.paid ? ' ✓' : ''}</span>
          </button>
        </li>))}
      </ul>
    </div>
  );
}
