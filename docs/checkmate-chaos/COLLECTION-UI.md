# Collection and packs preview

The existing private Checkmate Chaos launcher now opens an authenticated
collection console. Card art, ownership, rarity, searchable definitions and
sellable duplicates are visible in a bounded scrolling gallery. The Packs
pane discloses the actual configured rarity odds and price before opening;
five server-returned card instances are revealed, with duplicate results kept.

The store uses the existing authenticated fetch helper. Coins, ownership,
saved-deck sale floors and receipt results are never mutated optimistically.
An uncertain transport result preserves the original request ID, revision
and command in memory; recovery resubmits that exact request rather than
creating a second pack purchase or sale. Account changes clear local state
and invalidate in-flight responses. A definitive conflict or validation
failure requires refresh. This preview does not persist unresolved request
IDs across reload, so after reload the current authoritative balance and
ownership are available but the previous pack reveal may not be recoverable.
Durable pending-receipt recovery, reward grants and rendered device/route
verification remain before closing t-023. No public release or payment flow.
