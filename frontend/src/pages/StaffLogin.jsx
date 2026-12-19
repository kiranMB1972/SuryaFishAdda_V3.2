import React, { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { error as fail } from '../lib/notify.js';
import LoginBubbles from '../features/login-bubbles/LoginBubbles.jsx';   // V4.0: popping water-drop bubbles

/** Hotel admin login (the only login in the app). */
export default function StaffLogin({ onLogin }) {
  const [u, setU] = useState('admin');
  const [p, setP] = useState('');
  const [busy, setBusy] = useState(false);
  // V2.4: Esc on the login screen also goes back to the main screen
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') window.location.hash = '#/'; }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { onLogin(await api('/api/auth/login', { method: 'POST', body: { username: u, password: p }, token: null })); }
    catch (x) { fail(x.code === 'LOGIN_FAILED' ? 'Wrong user name or password.' : x.message); }
    finally { setBusy(false); }
  };
  return (
    <>
    <LoginBubbles />
    <form className="card narrow login" onSubmit={submit} style={{ position: 'relative', zIndex: 1 }}>
      {/* V2.4: a novice is shown the way back to the customer screen (the Home icon alone was not a hint) */}
      <a className="login-back" href="#/" title="Back to the main screen (Esc)">← Back to the main screen</a>
      <h1>Hotel admin</h1>
      <label className="field"><span>User name</span><input value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" /></label>
      <label className="field"><span>Password</span><input type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" /></label>
      <button className="cta" disabled={busy}>Log in</button>
      <p className="login-hint">Not the hotel admin? <a href="#/">Go back to order food</a> - or press Esc.</p>
    </form>
    </>
  );
}
