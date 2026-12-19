import React from 'react';

export default function Footer({ version }) {
  const h = new Date().getHours(), rest = h >= 18 && h < 22;                        // V7.0: the signature rests in the 6-10 PM rush
  return (
    <footer className="footer">
      <img src="./brand/webnine-logo.png" alt="WebNine Technology" width="44" height="46" />
      <div>
        <div>Built by WebNine Technology — get life to your dreams</div>
        <div className="muted">7/248-O, RamaChandra Mission Road, Kollegal - 571440{version ? ' · V' + version : ''}</div>
      </div>
      {/* V7.0 (owner, Dec 18 2026): the signature at the end of the WebNine footer, bottom-right - tiny gold 3D text */}
      {/* V7.3 (owner, Dec 19 2026): a small BLUE flame under the link (the gold bubble smoke is gone); the text stays gold */}
      <span className={'claude-wrap' + (rest ? ' cs-rest' : '')}>
        <a className={'claude-sign' + (rest ? ' cs-rest' : '')} href="https://claude.ai" target="_blank" rel="noopener noreferrer" title="Enhanced with claude.ai">claude.ai <span>enhanced</span></a>
        <i className="cs-flame" aria-hidden="true"><b /><b /><b /><b /></i>
      </span>
    </footer>
  );
}
