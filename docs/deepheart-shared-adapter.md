# Deepheart shared multiplayer adoption

Conductor deepheart/t-020. Verified against the merged shared implementation in Kind Robots #6606 (106061b7) and #6613 (894ee5b2), not a proposed service.

| Boundary                                                                         | Canonical implementation                                                      |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Match configuration, seat authorization, canonical commands, revision and replay | `utils/multiplayer/match.ts`                                                  |
| Deepheart rules, CPU policy and per-player projection                            | `utils/deepheart/deckbuilding/competitiveDelve.ts`                            |
| Authenticated online service and persistence                                     | `server/utils/onlineMatchService.ts`, `server/utils/sharedOnlineMatches.ts`   |
| Shared competitive and solo cards                                                | `utils/deepheart/deckbuilding/deckEngine.ts`, `delveCatalog.ts`               |
| Classic Solo                                                                     | `utils/deepheart/engine.ts`, `stores/deepheartStore.ts`; separate save format |

The trusted registry maps game `deepheart` to DEEPHEART_COMPETITIVE_RULES; no duplicate match service. The competitive adapter implements all MatchRules operations. Only its per-seat projection and legal actions reach the client: private hands and collections belong to the requesting seat, while other seats expose public counts and played cards. Authoritative seed, queues, RNG, events, account IDs and raw zones stay server-side. CPU actions use the same legal commands and filtered view. Persistence and CAS belong to the shared service, not the adapter.

Current compatible identifiers are game `deepheart`, rules `competitive-1`, content `delve-1`; deck snapshots use `deepheart-deck-1`, solo runs use `solo-delve-1`. Existing saves must not be replayed against unsupported rules or catalog versions. Preserve old resolvers or explicitly migrate before introducing incompatible changes; do not merely relabel a saved match. Classic Solo remains independent.

The existing 24 card families, 72 tier art keys, six hero IDs from the classic roster, twelve ordinary enemy IDs and three boss IDs from the classic bestiary, and eight room IDs come from the shared catalog. Card families and per-copy instance IDs are separate; artwork keys are stable across the two new modes. The 74 completed bindings were merged in #6602; see docs/deepheart-completed-card-art.md. More content, live art delivery and balance belong to t-026.

Regression coverage: verifyDeepheartCompetitive runs full seeded matches and now explicitly checks unsupported versions, mixed-seat draft handoff across serialized snapshots, per-seat private collection isolation and replay. verifySharedOnlineMatch already exercises both real adapters, invitation authorization, concurrent duplicate requests, server CPU progress and reconnect. Actual two-account HTTP/DB play, visual recap and viewport evidence remain t-025/t-024, not a claim of live readiness.
