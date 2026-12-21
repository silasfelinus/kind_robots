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

## Ongoing effects and atomic board turns

The slot layer installs, replaces, retires and expires public card instances.
Two slots per controller; same-key overlapping effects and duplicate scenario
rules cannot stack. Temporary effects expire two plies after installation.
The variant move generator shares orthodox pseudo-moves and Chess960 castling
geometry, then applies restrictions, movement grants, explicit pawn eligibility
and variant-aware check tests. The complete board/rule transition performs
card preparation, normal move, mandatory pawn placement and expiry atomically.
The card-zone caller must validate ownership and commit draw/discard only after
success. No card-zone authority, legal complete-turn enumeration across all
cards, terminal evaluation, seeded replay or exhaustive individual card tests
are supplied by this layer yet. Test these before closing t-004. No runtime
or UI acceptance is claimed by source changes alone.

## Complete-turn enumeration

legalTurns.ts enumerates no-card moves first, then each supplied active-seat
instance's structural targets, slot replacement or retirement choices, legal
chess moves and mandatory placements. Each yielded command is independently
validated through the same pure resolver. Consumers may stop early for CPU or
UI, but terminal evaluation exhausts the iterator before declaring mate or
stalemate. Board-only material draws are not used. A 200-ply cap follows mate
and stalemate checks. Card zones, full-state recurrence, seeded replay and
individual card fixtures remain to be integrated; this is not the final
match-state adapter. Structural target generation shares the board resolver's
requirements; changes to targeting arity must update the generator and tests.

## Chaos clock

Constructed, Shared, draft and solo-run battles freeze a chaos schedule in
their config: `every` (plies between landings), `swapEvery` (landings before
the other player receives them, White first) and `keep` (landed rules held per
player). `CHAOS_SCHEDULE` in chaosClock.ts is the live default; matches without
one, including any started before the clock existed, never land rules. Solo
runs use it from run version 3.

The match adapter lands a rule once, after a complete legal turn, so a landing
never changes which turns are legal. A seeded order picks the first rule that
affects a piece in play, duplicates no active rule key, leaves the player who
just moved out of check and does not end the game; otherwise nothing lands.
Landed rules live in `board.slots` with `source: 'chaos'`: movement, checks,
CPU scoring and retirement cards see them, but they use no card slot, cannot
be replaced by a card and never enter a discard pile. Player views expose only
the countdown and next owner, never the seed or upcoming rule.

## Constructed match state and replay

The pure constructed-match adapter freezes initial FEN, scenario, catalog
version, seed and both already-validated deck lists. Independent deterministic
shuffle streams produce stable instance IDs, private three-card hands, and
immutable draws. A legal turn may play one owned hand instance or discard any
subset, never both. Discard IDs are sorted, retired active instances return
to their original controller's discard, active cards remain out of recycling,
and the acting hand refills only after the board transition succeeds. Empty
piles yield fewer cards. The player projection exposes own hand, both public
discard piles and counts, never deck order, RNG or private recurrence history.
A complete accepted-turn log reconstructs the match deterministically.
Full-state fivefold repetition includes all ordered card zones, slot relative
expiry, scenario history, RNG and pawn eligibility. Mate/stalemate and ply
cap remain authoritative. The seed and config are server-owned in online
play; never serialize the raw snapshot or replay config to opponents during
play. Account ownership checks are required at lobby lock. Shared public-row
adapter, authenticated match protocol, agreed draws/resignation commands,
per-card coverage and performance QA remain separate work.

## Full catalog execution smoke coverage

A dedicated CI fixture finds a legal complete-turn witness for every catalog
card for both colors on mirrored open-material boards, supplies temporary and
continuous opposing slots for retirement cards, checks deterministic replay,
king preservation and safety, and rejects invalid commands without mutating
state. It logs elapsed time for 320 witnesses; this is a smoke test, not an
exhaustive balance or target-combination proof. Full adversarial simulations
and AI search benchmarks remain downstream. Card-mode resignation and draw
agreement are still match-protocol work.
