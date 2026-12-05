# Shared asynchronous multiplayer adapter

Refs Conductor game-of-captains/t-050 and deepheart/t-020. This is the pure transport-independent foundation, not an online lobby or a database implementation.

## Reuse audit

- Slime City `server/utils/slimeCityPvp.ts` resolves the authenticated player, locks the match row, checks revision, replays commands and settles rewards inside a transaction; its turn notification is outside the transaction. Reuse this pattern, not its two-seat faction schema or combat engine.
- `server/api/slime-city/pvp/[id]/command.post.ts` derives user identity from auth, not the submitted command. Reuse that boundary.
- Superfamous `utils/superfamous/draftMatch.ts` exposes a viewer-specific projection with private bids, offers and draws separated from authoritative state. Reuse the principle, not its bid state.
- `utils/multiplayer/match.ts` is an independent adapter contract for Space Couch and Deepheart. Game rules own legal commands, canonical command keys (return null on malformed input), pure deterministic creation/application, player-filtered views and public terminal results. The transport owns authentication and transactional persistence. CPU policy receives only its own view and legal actions.

## Integration rules

Persist authoritative config, snapshot and event history server-side, with revision compare-and-swap and idempotency inside the same transaction. The returned transition is not itself a database write. A duplicate returns the current record with no additional event; a reused key with different command/revision fails. Only `matchPlayerView` is suitable to send to a player. The adapter must exclude hidden information from its board, legal actions and terminal result; never send config, seed, raw event log, user IDs or private state. Do not use the full event log as a client recap; create redacted per-seat recap in the game adapter. Keep frozen rules/content versions available for active matches. Only trusted server code calls CPU advancement or replay. Run one CPU command per committed transaction, repeat with a bounded server job until no CPU action is pending; do not depend on a human browser staying open. A production database, invitations, notification inbox and scheduler are t-053 scope. Classic saves remain separate.

Test: `npm run test:shared-multiplayer`. Fake game verifies authorization, stale revisions, duplicate and conflicting requests, canonical legal commands, view isolation, deterministic seed, CPU-only information, JSON save/resume and replay. The first real adapters must add their own hidden-information and game-specific tests.
