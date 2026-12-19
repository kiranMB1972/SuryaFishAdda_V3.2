# processlog (Java)

Logs what R, Kong, Camel, Spring AI and the services do. ERROR = failure only; nothing skipped.

* **Files:** ProcessLog, ErrorFile, KongLogParser, LogTail, rules (plain); Bootstrap, CamelProcessNotifier, KongLogTailer, V2CallLogger, ProcessSummary, Controller (Spring)
* **Tests:** ProcessLogTest, ErrorFileTest, KongLogParserTest, LogTailTest, CallRulesTest
* **Used by / endpoint:** GET /api/admin/process-log; logs/suryafishadda.log + Run Anomolies/Errors.log
* **Rule:** keep it self-contained; see `docs/ARCHITECTURE_V2.md`.
