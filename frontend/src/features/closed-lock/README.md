# closed-lock (V2.4)

Outside the working hours (6 AM - 10 PM, `info.openNow` from the server) the first screen's **Order now** button is disabled and
a red message flashes under it in the chosen language: after 10 PM "Please come back to order tomorrow morning", before 6 AM
"Please come back to order at 6 AM this morning" (`clock-compass/clockText.js comeBackKey`, words in `lib/i18n24.js`).
A tap on the locked button also SPEAKS the message (notice panel). The server still refuses orders when closed (E_CLOSED) - this is the friendly front.
Markup: `pages/Home.jsx` (V2.4 lines). Style: `closed-lock.css`.
