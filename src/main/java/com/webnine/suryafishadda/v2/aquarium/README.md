# aquarium (Java)

Turns today's menu into swimming creatures with a stable look per dish.

* **Files:** CreatureFactory (plain), AquariumController
* **Tests:** CreatureFactoryTest
* **Used by / endpoint:** GET /api/v2/aquarium?lang=
* **Rule:** keep it self-contained; see `docs/ARCHITECTURE_V2.md`.

## V2.2
`Scene` now carries `showpieces` (Salmon, Bangda): `CreatureFactory.showpieces(lang)`; price is null (no price tag). Names in the customer's language where the app has a sure local word, else English. `/api/v2/aquarium?lang=` passes the language.
