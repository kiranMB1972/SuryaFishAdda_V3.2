import React, { useEffect, useRef, useState } from 'react';
import ConfettiPanels from './features/confetti-notices/ConfettiPanels.jsx';
import HomeButton from './features/home-button/HomeButton.jsx';
import Recorder from './components/Recorder.jsx';
import SharePanel from './components/SharePanel.jsx';
import { t } from './lib/i18n.js';
import { live } from './lib/stream.js';
import Footer from './components/Footer.jsx';
import HardwareSticker from './features/audio-ready/HardwareSticker.jsx';             // V8.0: sound first - speaker primary, microphone optional
import Aquarium from './features/aquarium/Aquarium.jsx';                    // V2.1: one tank behind every customer screen
import { primeMicOnFirstGesture } from './features/mic-ready/mic.js';      // V2.1
import VoiceDoctor from './features/voice-doctor/VoiceDoctor.jsx';                  // V2.2: Check voices panel
import ToTopButton from './features/to-top/ToTopButton.jsx';                      // V2.2: floating back-to-top pill
import NameModes from './features/header-order/NameModes.jsx';                  // V5.2
import './features/header-order/header-order.css';
import GamesButton from './features/games/GamesButton.jsx';                       // V5.0: Games button (lazy 3D)
import LearnLang from './features/learn-lang/LearnLang.jsx';                      // V3.1: Learn button (free YouTube language lessons)
import DevotionalRadio from './features/devotional-radio/DevotionalRadio.jsx';    // V2.4: morning devotional radio (player card)
import OrderLang from './features/order-lang/OrderLang.jsx';                      // V2.2: language dropdown at the top of the order screen
import ClockCompass from './features/clock-compass/ClockCompass.jsx';          // V3.0: compass + time + radio switch moved to the header (features/header-clock)
import RadioSlot from './features/radio-bar/RadioSlot.jsx';                     // V3.0: where the slim radio bar docks
import MutedPill from './features/mute-glow/MutedPill.jsx';                     // V3.0: red glowing pill while the voice is muted
import { loadPronounce } from './features/pronounce/pronounce.js';               // V3.0: how the Latin-letter voices say local names (Kollegala)
import Home from './pages/Home.jsx';
import Order from './pages/Order.jsx';
import StaffLogin from './pages/StaffLogin.jsx';
import Counter from './pages/Counter.jsx';
import Kitchen from './pages/Kitchen.jsx';
import Delivery from './pages/Delivery.jsx';
import Admin from './pages/Admin.jsx';
import { api, loadSession, saveSession } from './lib/api.js';
import { isEdge, speak, noticeVoice, welcomeVoice, voiceFits, setVoiceFallbackHandler, isPhone, phoneVoiceOk, setVoiceTroubleHandler } from './lib/voice.js';   // V4: + phone helpers
import { hw } from './features/header-words/words.js';             // V5.0: header words in all 16 languages
import LocatorChip from './features/locator/LocatorChip.jsx';       // V4.2: finds the customer at start, tracks movement, Stop button
import Where from './features/doorstep/Where.jsx';                    // V4.2.2: confirm the door-step after payment
import { keyFromRoute } from './features/doorstep/doorstep.js';
import { describe as describeDevice, message as deviceMessage, KEY as DEVICE_KEY, shouldShow as showDevice } from './features/device-note/deviceRules.js';   // V4.2.2
import OneTab from './features/one-tab/OneTab.jsx';                         // V4.0: only one browser tab stays active (V6.0: across all browsers)
import { applyDeviceClasses } from './features/device-sense/deviceSense.js';   // V6.0: phone / tablet / laptop / desktop
import './features/device-sense/device-sense.css';
import { shouldShow as showSwitch, messageFor as switchText, KEY as SWITCH_KEY } from './features/mobile-switch/mobileSwitch.js';   // V4.0
import MobileEdgeGate from './features/mobile-edge/MobileEdgeGate.jsx';   // V4: phones open the app in Microsoft Edge
import { phoneTtsHint } from './features/mobile-edge/mobileEdge.js';      // V4
import { langHint, langInfo } from './lib/i18n.js';
import { warn, info as note, clear, setSpeaker, setPolicy, error as fail, dismiss } from './lib/notify.js';

// Hash routes (#/order, #/kitchen ...) - no server routing needed, works on any old browser.
function useRoute() {
  const read = () => (window.location.hash || '#/').slice(1) || '/';
  const [route, setRoute] = useState(read());
  useEffect(() => {
    const on = () => { clear(); setRoute(read()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
export const go = (r) => { window.location.hash = '#' + r; };

const APP_VERSION = '8.2.0';
const ui = (k, a, d, ms) => { try { window.dispatchEvent(new CustomEvent('fishadda:log', { detail: { k, a, d, ms } })); } catch (e) { /* logging never breaks the page */ } };   // V2.2 run-log


function Redirect({ to }) { useEffect(() => go(to), [to]); return null; }

// Only the hotel admin logs in; the admin opens the counter, kitchen and delivery screens (one tab each if wanted).
const STAFF_HOME = { ADMIN: '/admin' };

export default function App() {
  const route = useRoute();
  const [info, setInfo] = useState(null);
  const [lang, setLangState] = useState(() => { try { return sessionStorage.getItem('fishadda.lang') || 'kn'; } catch (e) { return 'kn'; } });   // V7.1: the choice lasts for this browser tab only - every fresh start opens in Kannada (it had stayed on Malayalam)
  const [session, setSessionState] = useState(loadSession());

  const setLang = (l) => { ui('i', 'language', l);   // V2.2 run-log
    setLangState(l); try { sessionStorage.setItem('fishadda.lang', l); } catch (e) { /* ignore */ } };
  const setSession = (s) => { saveSession(s); setSessionState(s); };

  useEffect(() => {
    api('/api/v21/notice-policy').then(setPolicy).catch(() => {});          // V2.1: when a notice may appear / how long it may live
    api('/api/info').then((i) => { setInfo(i); if (i.upiTestMode && window.location.hash.indexOf('admin') >= 0) warn('UPI test mode: payments go to the test number only.', null, { lang: 'en' }); }).catch(() => warn('The hotel server is not answering. Check that Run_All.bat is running.', null, { lang: 'en' }));
    const id = setInterval(() => api('/api/info').then(setInfo).catch(() => {}), 60000);
    // V4: phones get the Open-in-Edge screen instead (features/mobile-edge); old line: if (!isEdge()) warn(...)
    // V4.0: phone detected -> small-screen class, and in Edge on a phone a one-time confetti notice about the switch from web mode
    try {
      const ua = navigator.userAgent, seen = sessionStorage.getItem(SWITCH_KEY);
      if (isPhone()) document.documentElement.classList.add('is-phone');
      if (showSwitch(ua, seen)) { sessionStorage.setItem(SWITCH_KEY, '1'); note(switchText(lang), 9000, { lang: 'en', silent: true }); }
    } catch (e) { /* private mode: no notice */ }
    // V4.2.2: a confetti notice (once per session) saying which device opened the portal
    try {
      const d = describeDevice(navigator.userAgent, navigator.maxTouchPoints);
      if (showDevice(sessionStorage.getItem(DEVICE_KEY))) { sessionStorage.setItem(DEVICE_KEY, '1'); note(deviceMessage(d, lang), 7000, { lang: lang === 'kn' ? 'kn' : 'en', silent: true }); }
      ui('i', 'device', d.kind + ' / ' + d.os + ' / ' + d.browser);
    } catch (e) { /* private mode: no notice */ }
    if (!isEdge() && !isPhone()) warn('Please use Microsoft Edge: the Surya Fish Adda voices (Sobhana and the other Indian voices) are made for Edge.', 15000, { lang: 'en' });
    return () => clearInterval(id);
  }, []);

  const staff = session && session.role === 'ADMIN' ? session : null;
  const L = (k, v) => t(lang, k, v);

  // V1.1: every message / warning / error is also SPOKEN - customer screens in the chosen language, admin screens in English
  const isStaffRoute = ['/counter', '/kitchen', '/delivery', '/admin', '/staff'].indexOf(route) >= 0;
  const voiceLang = useRef(lang);
  voiceLang.current = isStaffRoute ? 'en' : lang;
  // V4: the phone's speech engine could not speak this language (its voice data is not on the phone yet): say once how to add it
  const troubleSaid = useRef({});
  const troubleId = useRef(null);   // V8.2: one phone-voice warning at a time, never a stack of three
  useEffect(() => { setVoiceTroubleHandler((l) => { if (troubleSaid.current[l]) return; troubleSaid.current[l] = true; if (troubleId.current != null) dismiss(troubleId.current); troubleId.current = warn(phoneTtsHint(langHint(l), navigator.userAgent), 20000, { lang: 'en', silent: true }); }); return () => setVoiceTroubleHandler(null); }, []);
  useEffect(() => { setVoiceFallbackHandler((f) => { const msg = 'Voice ' + (f.from ? f.from.name : '') + ' did not start (' + f.code + '). Using ' + (f.to ? f.to.name : 'another voice') + '.';
    ui('w', 'voice-fallback', msg); }); return () => setVoiceFallbackHandler(null); }, []);   // V7.1/V8.0: a replaced voice is only noted in the run log - no panel over the customer's screen (any voice)
  // V1.3: after a language switch say (in the notice panel only) which voice will speak it on this PC
  useEffect(() => {
    if (isStaffRoute) return undefined;
    let live = true;
    const timer = setTimeout(async () => {
      const v = await noticeVoice(lang);
      if (!live) return;
      // V8.0 (owner): no more "Voice for X: <voice model>" panels (they are noise for the customer); the run log keeps the voice name
      if (v && voiceFits(v, lang)) ui('i', 'voice-for', langHint(lang) + ': ' + v.name);
      else if (phoneVoiceOk(lang)) ui('i', 'voice-for', langHint(lang) + ': phone voice');
      else warn('No ' + langHint(lang) + ' voice on this PC. The text is shown on screen. Connect to the internet once in Edge to get it.', null, { lang: 'en', silent: true });
    }, 600);
    return () => { live = false; clearTimeout(timer); };
  }, [lang, route]);
  useEffect(() => {
    setSpeaker((kind, text, l) => {
      const lang = l || voiceLang.current;
      noticeVoice(lang).then((voice) => speak(text, lang, { interrupt: true, voice: voice || undefined }));
    });
    return () => setSpeaker(null);
  }, []);
  const needStaff = (roles, el) => (staff && roles.indexOf(staff.role) >= 0 ? el : <StaffLogin onLogin={(s) => { setSession(s); go(STAFF_HOME[s.role]); }} />);
  const logout = () => { api('/api/auth/logout', { method: 'POST' }).catch(() => {}); setSession(null); go('/'); };

  // V1.2 guardian on the admin screens: database UP/DOWN and watchdog alerts arrive live, shown and spoken (English)
  useEffect(() => {
    if (!staff) return undefined;
    return live(staff.token, (type, data) => {
      if (type === 'watch-alert' && data) warn(data.text, 15000, { lang: 'en' });
      if (type === 'db-status' && data) {
        if (data.up) warn('Database is UP again (' + data.kind + ').', 8000, { lang: 'en' });
        else fail('Database is DOWN (' + data.kind + '). Online orders are stopped until it is back. ' + (data.message || ''), 0, { lang: 'en' });
        setInfo((i) => (i ? { ...i, db: data } : i));
      }
    }, null, 60000, ['watch-alert', 'db-status']);
  }, [staff && staff.token]);
  const dbDownShown = useRef(false);
  useEffect(() => {
    const down = info && info.db && info.db.up === false;
    if (down && !staff && !dbDownShown.current) { dbDownShown.current = true; fail(t(lang, 'E_DB_DOWN')); }
    if (!down) dbDownShown.current = false;
  }, [info && info.db && info.db.up]);

  let page;
  if (route.indexOf('/order') === 0) page = <Order info={info} lang={lang} setLang={setLang} />;
  else if (keyFromRoute(route)) page = <Where keyId={keyFromRoute(route)} lang={lang} />;   // V4.2.2
  else if (route === '/staff') page = staff ? <Redirect to={STAFF_HOME[staff.role]} /> : <StaffLogin onLogin={(s) => { setSession(s); go(STAFF_HOME[s.role]); }} />;
  else if (route === '/counter') page = needStaff(['ADMIN'], <Counter session={staff} info={info} />);
  else if (route === '/kitchen') page = needStaff(['ADMIN'], <Kitchen session={staff} />);
  else if (route === '/delivery') page = needStaff(['ADMIN'], <Delivery session={staff} hotel={info && info.hotelLat != null ? { lat: info.hotelLat, lng: info.hotelLng } : null} />);
  else if (route === '/admin') page = needStaff(['ADMIN'], <Admin session={staff} />);
  else page = <Home info={info} lang={lang} setLang={setLang} />;

  const isStaffPage = isStaffRoute;
  useEffect(() => primeMicOnFirstGesture(), []);          // V2.1
  useEffect(() => { const d = applyDeviceClasses(); if (d) ui('i', 'device-sense', d.kind + ' / ' + d.os + ' / ' + d.browser + (d.canListen ? ' / can listen' : '')); }, []);   // V6.0
  useEffect(() => { loadPronounce(); }, []);              // V3.0
  return (
    <OneTab><MobileEdgeGate>{/* V4: phones not in Edge get the Open-in-Edge screen (features/mobile-edge) */}
      {!isStaffPage && <Aquarium variant="screen" lang={lang} label="Aquarium" />}
    <div className={isStaffPage ? 'app staff-app' : 'app'}>
      <header className="top">
        <div className="brand">
          {/* V3.1 (owner, Dec 11 2026): the "Surya Fish Adda Kollegala" text beside Home is commented out - kept here to bring it back
          <a className="brand-link" href="#/">
            <span className="brand-name">Surya Fish Adda</span>
            <span className="brand-place">Kollegala</span>
          </a>
          */}
          <HomeButton version={(info && info.version) || APP_VERSION} />
          {/* V7.3 (owner): the Back button is removed; Home stays. (features/back-button is kept in the source, not shown) */}
          {!isStaffRoute && <ClockCompass lang={lang} />}                    {/* V3.0: beside Home, every customer screen */}
        </div>
        {!isStaffRoute && <RadioSlot />}                                     {/* V3.0: the docked radio bar's place (own row on narrower screens) */}
        <div className="top-tools">
          {/* V2.2: the language dropdown moved to the order screen (features/order-lang) */}
          {route.indexOf('/order') === 0 && <span className="order-strip"><OrderLang lang={lang} setLang={setLang} /><NameModes lang={lang} /></span>}   {/* V5.2: moved up from the order screen */}
          {!isStaffRoute && <MutedPill label={L('voiceMuted')} />}          {/* V3.0 */}
          {/* V3.1: "Check voices" button commented out (the feature stays in features/voice-doctor)
          <VoiceDoctor label={L('voiceCheck')} /> */}
          {!isStaffRoute && <LocatorChip lang={lang} say={note} />}          {/* V4.2 */}
          {!isStaffRoute && <ToTopButton label={L('toTop')} />}            {/* V6.0: moved from the bottom-left (it covered Games) to the top band */}
          {/* V6.1: the Games button moved to the top-right corner, beside "Hotel admin" (see the nav below). V5.0 place:  <GamesButton lang={lang} /> */}
          {!isStaffRoute && <LearnLang lang={lang} />}                       {/* V3.1 */}
          {!isStaffRoute && <SharePanel L={L} lang={lang} />}
          <Recorder L={L} />
          {staff && info && info.db && (
            <span className={'db-badge ' + (info.db.up ? 'up' : 'down')} title={info.db.message || ''}>
              {info.db.kind === 'AIVEN' ? 'Cloud DB' : 'Local DB'}: {info.db.up ? 'UP' : 'DOWN'}
            </span>
          )}
        </div>
        <nav className="topnav">
          {staff && <><a href="#/admin">Admin</a><a href="#/counter">Counter</a><a href="#/kitchen">Kitchen</a><a href="#/delivery">Delivery</a>
            <a href="#/admin" onClick={() => { try { sessionStorage.setItem('fishadda.adminTab', 'complaint'); } catch (e) { /* ignore */ } window.dispatchEvent(new CustomEvent('fishadda:admin-tab', { detail: 'complaint' })); }} title="Analyse a customer's complaint from the logs">Complaint log</a></>}   {/* V2.4 */}
          {staff ? <button className="link" onClick={logout}>Log out</button> : !isStaffPage && (
            <span className="admin-col has-games"><a href="#/staff">{hw(lang, 'hotelAdmin')}</a><GamesButton lang={lang} /></span>   /* V2.4: Español / Français moved beside "Choose your language" (features/intl-pick); V6.1: + Games, beside "Hotel admin" */
          )}
        </nav>
      </header>
      <ConfettiPanels side={route === '/' || route === '' ? (langInfo(lang).rtl ? 'right' : 'left') : 'right'} />
      <main className={isStaffPage ? 'main main-staff' : 'main'}>{page}</main>
      {/* V6.0: the back-to-top pill now lives in the header tools (above); old place:  {!isStaffPage && <ToTopButton label={L('toTop')} />} */}
      <DevotionalRadio lang={lang} staff={isStaffPage} />                {/* V2.4 */}
      <Footer version={(info && info.version) || APP_VERSION} />
      <HardwareSticker />{/* V8.0: corner notes - speaker first (primary), microphone optional (calm) */}
    </div>
    </MobileEdgeGate></OneTab>
  );
}
