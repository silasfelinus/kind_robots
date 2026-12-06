# Solo Delve roster expansion

Conductor deepheart/t-026 partial content increment. Twelve playable Solo Delve heroes reuse existing Classic Solo cast art. The six original competitive heroes, their order, their starting cards and the seeded match RNG remain unchanged. Competitive version competitive-1 still drafts only those six. Solo Delve starts with an explicitly selected hero, so existing solo saves and original hero seeds are unaffected by append-only new IDs.

New solo starts (two cards distinguish each ten-card starter):

| Hero    | Extra cards         | Prototype emphasis     |
| ------- | ------------------- | ---------------------- |
| Idris   | Ward, Grave Lantern | protection and draw    |
| Ragna   | Strike, Cleave      | damage                 |
| Vex     | Coin, Parry         | economy and riposte    |
| Quillon | Focus, Rune Scribe  | draw and action chains |
| Jory    | Ward, Scout Ahead   | defense and scouting   |
| Gizelle | Coin, Salvage       | market economy         |

All portraits already have non-mature cast mappings; no new art jobs or substitute art. The existing hero picker reads DELVE_HEROES, so the additional options appear in Solo Delve without a competing edit to the online board. The competitive draft uses COMPETITIVE_DELVE_HEROES explicitly; do not expand its seeded pool in-place for an existing rules version.

The solo verifier checks twelve unique hero IDs, twelve distinct starters, ten-card conservation, art keys, save restoration, 72 deterministic full traces, gold accounting, played-card conservation and evolution XP cost. Numbers remain provisional. New competitive content, additional card families and monsters require a version-compatible expansion, balance evidence and final viewport/asset checks. No production deployment or browser QA claimed.

## Bestiary compatibility

New Solo Delve runs use content version `delve-solo-2`: twelve standard foes at each depth plus the original three bosses, 39 total. All 24 new enemy entries reuse delivered Classic Solo enemy art mappings. Their prototype stats are within or close to the existing per-depth difficulty band. The original `delve-1` Solo Delve snapshots keep their original 15-monster pool throughout the run. Competitive-1 likewise continues to use its original 15 monsters, including ordering and stats. Neither Classic Solo nor competitive RNG or replay inputs are changed. The mimic is a special treasure encounter in Classic Solo and is not included in this regular encounter expansion.

The regression suite samples 180 first-layer seeds for full variety, verifies legacy pool isolation and art references, and traces 72 expanded plus six legacy complete runs. Live art delivery, wider competitive content, encounter events and additional card families remain separate work.

## Expanded competitive online matches

New server-created Deepheart matches use `delve-competitive-2` with 12 heroes and 39 monsters. Old `delve-1` records resolve to the original adapter and keep the exact ordered six heroes and 15 enemies. The rules version stays competitive-1; the content version selects the catalog. Local Versus CPU uses the expanded catalog for new matches and selects the exact saved catalog for replay, legal moves, board projection, and CPU turns. Added 12 expanded simulations plus existing 36 legacy simulations. No new art is needed.

## Final catalog expansion

New matches use delve-competitive-3 and Solo Delve uses delve-solo-3. Three additional families (Spirit Call, Chitin Armor and Fire Pact) provide nine distinct evolution faces reusing existing delivered bestiary illustrations, and six illustrated competitive encounters use existing classic scene paintings. Older versions preserve their original market, stock, room pools and RNG. Added 18 full competitive simulations, market and room sampling, and earlier solo snapshot compatibility. Original 72 bespoke card faces and 2 backs remain unchanged; all nine reused faces are in the previously verified live public art registry. No new renders are required.
