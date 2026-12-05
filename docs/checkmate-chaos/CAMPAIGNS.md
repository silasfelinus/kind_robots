# Campaign content

Three original adaptations of the Chessweeper worlds. Each has two opening
tactical trials, a mutually exclusive branch selected by a pact, and a boss.
Five authored encounter records per world; four encounters per route; six
standalone puzzles with legal solution witnesses. All chess positions use
explicit FEN, including an en-passant puzzle, both player colors, a promotion
trial, and a Chess960 boss. The runtime accepts any move satisfying the
objective, not only the fixture witness. The boss and branch rules require
the forthcoming variant engine. Player color in campaign follows the authored
side to move (including Black in the Tilt Pit).

The four ending texts per world are intended for distinct run outcomes:
victory (boss completed), objective (partial objective success), retry (run
abandoned/restarted), and defeat. The campaign runtime must define final
progression, retry and reward claims and test full routes. Pacts and authored
reward choices are provisional balance values; no full-game simulation has
been performed. No real-money gambling or wager mechanics.

Existing Chessweeper scene and board images are references, not fresh delivery
verification. Commission an original ending illustration for each world
and additional chapter/ending-specific artwork where needed. The catalog
references the shared source art read-only, never overwrites it. Art receipt
and runtime verification remain t-019/t-020.

## Card puzzles and distinct endings

Six additional one-turn tactical card puzzles use authored asymmetric FENs,
explicit card targets and ordinary chess capture witnesses. Each position
requires its given card to achieve the target capture; a bare chess move
cannot do so. The fixture validates the authored witnesses against the
merged board-effect and classic move engines; the eventual puzzle runtime
must use the complete variant turn validator and accept alternate legal
solutions, not just the authored witness. The two classes of puzzle yield
12 authored tactical challenges total.

All 12 ending plates now have individual target paths and distinct original
image briefs in campaignExtras.ts. The art worker should queue the entries
as a batch with stable IDs and landscape art; until delivered, existing
world art may be used as an explicitly temporary fallback. Actual artwork
and runtime integration remain t-019/t-020 and t-012/t-013, respectively.
