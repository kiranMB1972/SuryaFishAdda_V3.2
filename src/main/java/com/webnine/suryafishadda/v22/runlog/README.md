# run-log (V2.2)

Everything that runs is logged; everything that needs attention is ALSO copied into the **`Run Anomolies`** folder (next to `logs`).

| Where | What |
|---|---|
| `logs/suryafishadda.log` | EVERYTHING, routine lines too (Spring, Hibernate, Camel, our services, the pages) |
| `Run Anomolies/Errors.log` | failures |
| `Run Anomolies/Exceptions.log` | exceptions with stack trace (server and browser) |
| `Run Anomolies/Updates.log` | start-up + version, database UP/DOWN, every successful change (`update.*`) |

Parts: `AnomalyFolder` (routing + files, plain Java) - `AnomalyAppender` (copies every WARN / ERROR of any library) - `RunLogConfig` (installs it all, uncaught-exception handler, `update.startup`) - `ApiRequestLogger` + `RunLogRules` (every /api call of V1.x and every HTML / JS / CSS file) - `ClientLogController` + `ClientLogRules` (what the browser reports, source `WEB`).
Rules unchanged: ERROR = failure only; nothing is skipped; secrets never written. Folder can be moved with `fishadda.runlog.folder`.
