# run-log (V2.2)

The browser tells the server what the HTML / JS / CSS did, so it is in the same log as the Java services (source `WEB`, lines `ui.*`; exceptions `exception.ui.*`).

Reported: page views, browser info (Edge version, screen), load time of the page and of every JS / CSS file (slow ones are warnings), files that failed to load,
JavaScript errors and exceptions, rejected promises, `console.error` / `console.warn`, pages busy for 0.3 s or more, offline / online, tab hidden / visible.
The app reports its own actions with one line anywhere: `window.dispatchEvent(new CustomEvent('fishadda:log', { detail: { k: 'i', a: 'my-action', d: 'what happened', ms: 12 } }))`
(`k`: i = info, w = warning, e = error, x = exception; `a`: lowercase letters, digits, `.` `_` `-`, max 40).

* Files: `logger.js` (pure queue: batches every 4 s, joins repeats, 100 lines a minute, keeps lines when the server is away), `index.js` (the listeners), `logger.test.mjs`.
* Server side: `v22/runlog/ClientLogController` -> process log -> `logs/suryafishadda.log`, and `Run Anomolies/` for warnings, errors, exceptions.
* Only file names are logged (never a query string or token). It cannot break a page: everything is wrapped.
