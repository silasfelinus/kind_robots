# Variant board effects: first implementation

The instant board resolver handles swap, transform, spawn, shift, relocate,
redeploy, recruit, sacrifice-redeploy, sacrifice-recruit, split-material,
upgrade-material, royal-workshop and anchor-redeploy. Retiring an active
effect belongs to the slot layer, not board mutation. Targets are ordered
square indices: source then destination; sacrifice-redeploy donor then mover;
upgrade-material source then donor; recruitment anchor then destination;
anchor-redeploy source, anchor, destination; sacrifice-recruit donor followed
by all required destinations. A choice of minor transformation is explicit.
Every input square must be an integer 0x88 board coordinate, with distinct
targets and exact arity. Invalid operations throw without mutating the input.

The returned board has the same side to move: this is only the pre-move
part of an eventual atomic turn. Card changes invalidate affected original
rook rights, en-passant and pawn double-step eligibility. Ordinary movement
must subsequently enforce the double-step set and update it on every move.
The optional check predicate is a seam for the upcoming variant-aware attack
model. Default is orthodox attack detection, so do not expose these
operations as full legal actions under active rule modifiers yet. The
complete-turn generator must enforce final king safety, filter king captures,
manage slot expiry and mandatory scenario effects, and only commit after
a legal normal move. This is partial t-004 implementation.

Fixtures cover representative legal/illegal targets for all board families,
original rook rights, mirrored pawn movement, immutability and check safety.
Individual cards, ongoing rules, full-turn legality, deterministic replay
and terminal detection remain to be integrated and tested.
