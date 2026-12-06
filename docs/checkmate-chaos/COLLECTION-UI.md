# Collection and packs preview

The existing private Checkmate Chaos launcher opens an authenticated
collection console. Card art, ownership, rarity, searchable definitions and
sellable duplicates are visible in a bounded scrolling gallery. Packs
discloses configured rarity odds and price; five server-returned cards are
revealed, including duplicates.

The store uses the authenticated fetch helper. Coins, ownership, saved-deck
sale floors and receipt results are never mutated optimistically. Before
sending a purchase or sale, persist its request ID, expected revision and
command in account-scoped local recovery storage. No token, balance, or
authoritative ownership is stored there. Reload or re-login presents an
explicit recovery action; it does not automatically submit an interrupted
purchase. The same original request is retried rather than creating a second
purchase or sale. Account changes clear in-memory state and invalidate
in-flight responses; successful or definitively rejected requests remove only
the matching account/request recovery record. If storage is unavailable,
new mutations fail closed, while the collection may still be read.

Browser storage is advisory, not a cross-tab transaction lock; the server
CAS and request receipts remain the authority on concurrent requests.
If the recovery record is corrupt or inaccessible, new transactions remain
disabled rather than silently replacing an unresolved request. Receipts are
bounded on the server; old requests may receive a definitive stale-revision
response, in which case refresh authoritative ownership. Reward grants and
rendered device/route verification remain before closing t-023. No public
release or payment flow.
