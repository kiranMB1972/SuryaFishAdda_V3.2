import React from 'react';
import './back-button.css';

/** V5.2: "Back" - goes to the window the customer opened before this one; from a first window it goes Home. Hidden on the Home screen. */
export default function BackButton({ route, go }) {
  if (!route || route === '/' || route === '' || route === '/staff') return null;
  const back = () => { if (window.history.length > 1) window.history.back(); else go('/'); };
  return <button type="button" className="back-btn" onClick={back} aria-label="Back" title="Back">◀ Back</button>;
}
