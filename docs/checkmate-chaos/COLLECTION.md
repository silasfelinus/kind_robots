# Checkmate Chaos collection foundation

Initial balance proposal, editable before playtests: grant two copies of each
of the 24 core cards once (48 total), sufficient for every legal starter deck
and the initial two-copy constructed limit. The remaining 136 unique cards
are booster-exclusive at launch. Core cards are not drawn in boosters, and
starter copies are protected. Give 100 starter coins, enough for one pack.

Each pack costs 100 soft coins and contains five independent draws. Rarity
odds per draw: Common 65%, Uncommon 25%, Rare 9%, Epic 1%. Select a uniformly
random eligible card in the chosen rarity; duplicates are allowed. Explicit
per-ID rarity assignments are in rarities.ts. Rarity is not a power guarantee.
Sell extra copies for 2/5/10/15 coins respectively. Preserve the last owned
copy, starter floor, and highest number used by any saved deck. Even five
Epic sales return less than the purchase price. No payment or cash-out.

collection.ts contains pure deterministic transitions with injected trusted
integer rolls, immutable input, revision advancement and ownership checks.
This is not yet an account service: before exposing any mutations, use an
authenticated server transaction with unique account initialization, server
RNG, compare-and-swap revisions and persistent request receipts. Never accept
client-provided state, coins, rolls, reward amounts or saved deck snapshots as
authority. Persist award IDs and grant currency once for validated achievements
or quests, integrate with account saves without overwriting balances, and build
collection and Packs screens. Test concurrency, retries, auth and reward claims
in the persistence layer. No database change or production account writes in
this first foundation pass.
