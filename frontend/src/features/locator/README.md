# locator (V4.2)
Finds the customer when the app opens (max 15 s high-accuracy listen), keeps the marker (sessionStorage), checks quietly every 30 s for movement,
and while the customer moves tracks the path and shows a red Stop tracking button. Tracking ends by itself after 2 minutes standing still.
The order screen uses this marker instead of asking the browser again. Nothing is sent to the server until an order is placed.
Limits: a web page cannot read Wi-Fi/SIM data; the fix comes from the browser's own location prompt (GPS on phones, Wi-Fi on PCs).
