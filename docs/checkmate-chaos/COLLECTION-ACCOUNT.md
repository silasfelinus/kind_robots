# Collection account integration

The authenticated GET and POST /api/checkmate-chaos/collection routes use a
dedicated, server-owned ArcadeCabinetSave row (checkmate-chaos-economy-v1).
Do not register that row in generic client-writable game saves. The shared
CAS helper atomically commits ownership, currency, saved deck and receipt in
one row; account initialization races converge on one starter grant. No
schema migration. The authenticated account determines the row, never a
client-supplied user ID. The server supplies cryptographic integer rolls.
Clients supply expectedRevision and a unique requestId with each command.
Retries with a matching retained receipt return that receipt and the latest
state; conflicting reuse or stale revisions reject. Receipts retain the last
128 operations; older retries with their original revision are stale, not
new purchases. No client reward command is exposed. Quest/achievement
award validation and durable award deduplication still need integration.

Deck saves in this same row validate ownership and protect duplicate sale
floors against concurrent deck edits. Generic local/account game-save
snapshots may hold match progress, settings and previews but must never
overwrite collection ownership or balances. Collection/Packs UI, account
reward integration and end-to-end authenticated route tests remain.

## First server-verified awards

First Booster and Curious Collector have provisional one-time rewards of 25
and 50 coins. Eligibility is derived exclusively from the authenticated
account's authoritative collection: own at least one expansion card or 40
distinct cards respectively. The client can request an award ID but cannot
supply the amount, evidence, user ID or grant status. The permanent two-ID
award ledger is written atomically with the balance, revision and request
receipt, and survives receipt eviction. Legacy rows default to no claimed
awards. The private collection UI supports claiming and durable retry.
Gameplay and recurring quest rewards need trusted match/quest evidence and
will be integrated with engagement; do not accept client-reported wins.

## Booster reveal receipts

New purchases record per-draw first-acquisition flags in the same atomic
receipt as the card IDs. A repeat draw within one pack is a duplicate;
recovering a receipt after another transaction returns the original flags,
not a guess based on current ownership. Legacy receipts omit the flags and
show neutral card reveals. Recovering a booster opens the Packs pane even
from Collection, and unrelated sales or awards preserve the latest reveal
for the current account. Switching accounts clears it.
