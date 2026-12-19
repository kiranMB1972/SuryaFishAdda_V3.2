import React from 'react';
import './home-button.css';

/** The Home icon beside the name: takes the customer from ANY screen back to the first screen. The version shows when the mouse rests on it. */
export default function HomeButton({ version }) {
  return (
    <a className="home-btn" href="#/" title={'Home - V' + version} aria-label="Home">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3 2 12h3v8h5v-5h4v5h5v-8h3L12 3Z" /></svg>
    </a>
  );
}
