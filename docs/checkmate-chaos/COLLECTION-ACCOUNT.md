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
