# V6.0 Java modules (Dec 18 2026)

| Package | What it does | Endpoints | JUnit |
|---|---|---|---|
| `v6/tabs` | One live Surya Fish Adda tab on THIS PC in any browser (loopback address only; phones / Kong / Render are never tracked). Stop tells every open tab to close and counts them. | `POST /api/v6/tabs/beat`, `/bye`, `/stop` (this PC only) | `TabRegistryTest` |
| `v6/voicepick` | Settings + log for the voice pick (say a language / a game / "Exit"). The listening runs in Edge (`frontend/src/features/voice-pick`). | `GET /api/v6/voice-pick`, `POST /api/v6/voice-pick/heard` | `VoicePickRulesTest` |
| `v6/addressedit` | "No, change it": the address countdown waits while the customer types (2 min per signal, 15 min cap). | `POST /api/customer/orders/{id}/editing` | `AddressEditRulesTest` |
| `v6/gamelock` | Games only through this app: the engine file (`/assets/sfa-play-*.js`) needs a 30-min ticket cookie from this server's own page; `frame-ancestors 'self'` on every page. | `POST /api/v6/games/ticket` | `GameLockRulesTest` |

Settings (`application.properties`): `fishadda.voice-pick.enabled / listen-from / listen-to / rest-during-rush / lock-seconds / games`, `fishadda.sound.hd-default`.
No enums; rules are static interface methods; every action is logged through `ProcessLog` (the heartbeat itself is not request-logged).

## V7.0
| Package | What it does | Endpoints | JUnit |
|---|---|---|---|
| `v7/gamedirector` | Fury level (0.6-1.6, Warm / Hot / Blazing / Inferno) from the player's last scores in a hell game - plain rules, no AI model. | `GET /api/v7/games/tune?id=&scores=` | `GameDirectorRulesTest` |
| `v6/gamelock` (V7.0 additions) | Game kit folder locked too; games only on the hotel's own network (`fishadda.games.internet=false`). | `GET /api/v7/games/allowed` | `GameLockRulesTest` |
