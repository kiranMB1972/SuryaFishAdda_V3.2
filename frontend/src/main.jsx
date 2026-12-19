import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import HandoffScreen from './features/edge-handoff/HandoffScreen.jsx';
import { parseHandoff } from './features/edge-handoff/handoff.js';
import { startRunLog } from './features/run-log/index.js';          // V2.2: the pages report what they do (see features/run-log)
startRunLog();
import './styles.css';
import './features/theme-3d/theme3d.css';
import './features/title-3d/title-3d.css';          // V2.1
import './features/glass-menu/glass-menu.css';      // V2.1
import './features/home-layout/home-layout.css';    // V2.1
import './features/lang-sticker/lang-sticker.css';  // V2.4: colourful 3D sticker board + one-line header (loaded LAST)
import './features/closed-lock/closed-lock.css';    // V2.4
import './features/header-clock/header-clock.css';  // V3.0: compass + clock + radio switch in the header, shivering
import './features/glass-decal/glass-decal.css';    // V3.0: transparent sticker on the aquarium glass (loaded LAST)
import './features/gold-tools/gold-tools.css';   // V3.1: gold 3D Share icon + gold 3D Record button (loaded LAST)

// V2.0: a link Ctrl+clicked in the command window carries ?open=edge - hand it over to ONE fresh Microsoft Edge window first
function Root() {
  const [go, setGo] = useState(!parseHandoff(window.location.search, window.location.hash).requested);
  return go ? <App /> : <HandoffScreen onContinue={() => setGo(true)} />;
}

window.__fishaddaApp = 'v6';   // V6.0 game lock: the games' engine checks this mark (features/games/engine3d.js)
createRoot(document.getElementById('root')).render(<Root />);
