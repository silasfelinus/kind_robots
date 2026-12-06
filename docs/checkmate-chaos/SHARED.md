# Shared format (v1)

One fixed, seeded, 36-instance introductory pool is available regardless of
account ownership. Pool composition is provisional for playtests; changing it
requires a new pool version. Both players see the same ordered three slots,
public discard pile, deck count, board, current ply and active effects. The
seed, unseen deck order, draw RNG and recurrence history are private.

Submit one complete turn, including the expected ply. Play a visible card by
its unique instance ID or skip; the ordinary legal move and mandatory
placement use the exact same authoritative variant resolver as Constructed.
A successful play replaces precisely the used slot. Instant cards and retired
effects return to the discard pool; an ongoing card remains outside the pile
while active. If the draw pile is empty, deterministically recycle discards;
if neither is available, leave the played slot empty. Skipping preserves all
slots, including empty ones; expiry can make new discards available for a
later played slot. An instant card can be immediately redrawn when recycling
is necessary. Duplicate definitions in different slots are distinct instances.
Reject stale ply, unexpected top-level fields, wrong instances and illegal
complete turns before any draw. The same legal-turn iterator serves CPU and
UI previews without accessing hidden cards. Full-state fivefold recurrence
and mate/stalemate/200-ply adjudication use the shared row.

Replay freezes the catalog, pool, rules version, initial FEN, scenario and
seed. Network transport must own the seed and authorize seats, CAS revisions
and idempotent receipts; those are t-009/t-026, not implemented by this pure
adapter. Local UI and CPU integration are downstream. Tests exercise both
colors, duplicate instances, preserved slots, empty draws, recycling, expiry,
stale and illegal plays, public projections, recurrence and seeded replay.
No production deployment or artwork prerequisite.
