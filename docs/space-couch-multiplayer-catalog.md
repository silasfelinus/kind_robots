# Multiplayer expedition catalog v0.1

Conductor game-of-captains/t-052. The typed catalog in utils/gameOfCaptains/multiplayer/expeditionCatalog.ts has all eight prototype decks: 6 captains, 12 crew, 8 redshirts, 12 planets, 8 casinos, 12 other encounters, 8 hidden aliens, 10 attachments (76 total). It maps original classic characters and painted episode material into the headless engine's structural contract, without importing the pending t-051 branch. Each card has a stable ID, readable rules, rarity, provenance and art reference.

The 26 portrait cards point to shipped WebP paths; the 40 planet/casino/other/alien cards use existing ArtImage slot references (not a guarantee that a particular viewer can access them). Resolve those through the existing viewer-filtered art API rather than raw image IDs in the UI. Ten attachments explicitly request new art; each has a stable slot and prompt. t-054 must use the resolved artwork and t-056 owns remaining art delivery and verification. No placeholders are counted as finished art.

The engine's prototype mechanics support crew/captain skills, cost/strength, hazard, destination rewards, alien trigger and module bonuses. More bespoke character effects and casino choices require later rules/balance work. The standalone verifier checks deck totals, identity, existing art references and legal numeric effects; end-to-end seeded simulation with this catalog requires t-051 to land. Do not change live classic content or saves.

## Authored match integration

The exported SPACE_COUCH_RULES adapter in expeditionMatch.ts binds the authored catalog and content version to the shared MatchRules contract. A card-face lookup returns a defensive copy for visible IDs only. The Playbook Kit verifier now exercises 72 full seeded matches using the actual shared match command host, alternating scripted human choices and CPU seats, JSON resume, retry idempotency, private projections, legal card effects, finite rounds, and exact event replay. This is the integration seam for t-053/t-054; no server persistence or UI is claimed here. Ten attachment art gaps and viewer-specific delivery remain t-056 scope.
