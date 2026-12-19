# edge-launcher

Tiny standalone Java program: closes the app's old Edge window, opens one fresh window. No port, no libraries.

* **Files:** EdgeLauncher.java
* **Tests:** `java services\edge-launcher\EdgeLauncher.java --selftest` (checks the Edge command line; also `EdgeOpenRulesTest` for the server side)
* **Used by / endpoint:** Run_All.bat, v2/launcher
* **Rule:** keep it self-contained; see `docs/ARCHITECTURE_V2.md`.
