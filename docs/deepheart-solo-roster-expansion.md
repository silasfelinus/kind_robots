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
