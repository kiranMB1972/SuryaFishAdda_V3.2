# complaint-log (V2.4)

Admin tab **Complaint log** (also the "Complaint log" link in the admin header). For a customer's complaint: token + day (and/or words)
-> the order's own log lines, every WARN / ERROR / exception within N minutes of it, and the day's totals, with a one-line verdict.
* Server: `v24/complaint` (`ComplaintRules` plain Java + tests, `ComplaintService` reads `logs/suryafishadda.log`, that day's rotated `.gz`
  files and `Run Anomolies/*.log`; `GET /api/admin/v24/complaint` - admin login only, read-only).
* Front end: `ComplaintLogTab.jsx`, helpers + tests in `query.js` / `query.test.mjs`.
