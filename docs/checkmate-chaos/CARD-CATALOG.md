# Checkmate Chaos card catalog v2

Original catalog for t-005, frozen by CATALOG_VERSION. Costs are
initial tuning, not a measured win-rate claim. 160 definitions (120 instant,
36 temporary, 4 continuous), including all 24 original core cards. Two legal
15-card starters and the fixed 30-card core draft pool remain intact. Card art prompts are original
briefs, not delivered assets. Queue and verify images under t-019/t-020.

The engine uses typed effects, never executes rules text. All targets are
friendly unless explicitly stated. No king may be moved by a card; no pawn
may be left on the first or eighth rank. Each action still requires a legal
normal chess move, and cannot newly expose the actor's king. Ordinary
board-altering effects clear relevant castling rights and pawn double-step
eligibility, and invalidate en passant if its target or pawn changes.

- swap: two distinct friendly non-king pieces matching either ordering of
  the listed types. Any means any non-king; minor means knight or bishop.
- transform: friendly non-king, non-pawn of the listed type becomes the
  specified ordinary piece; minor target means choose knight or bishop.
- spawn: choose an empty square on the controller-relative listed rank;
  Black mirrors White. New pawn cannot double-step.
- shift: noncapture, one square in the specified direction; sideways is
  same rank; backward means toward own home rank; forward means away from it;
  diagonal is any diagonal. No card-driven pawn promotion.
  The moved pawn cannot double-step. No pass or second normal move.
- retire: remove one opposing active effect, not a scenario modifier.
- spawn-after-move: Pawn Garden uses the scenario rules contract; own
  second through fourth ranks. One spawn maximum per applicable move.
- alternate-destination: opponent-only independent history; first move
  unrestricted if no prior move. Scenario overlap prohibited.
- capture-guard: friendly pieces of one type cannot be captured by opposing
  normal moves while active; no immunity for a king. Applies equally to
  en passant and promotions. Expires at start of owner's next turn. Cards
  that alter friendly pieces or retire effects are not captures.

All ongoing effects occupy one visible slot, cannot stack on overlapping
scope, and obey replacement/expiry rules. Guards use type-specific keys.
Clear the Air is the direct counter; instant movement, positioning and
ordinary tactics provide alternatives. Pawn Garden and alternate-destination
are priced at the top of the initial range. Repeated pawn generation and
turn-restricting effects require CPU balance simulation before final tuning.
No card alone claims victory or captures a king.

Art direction: painted original whimsical chess pieces, dynamic square
composition, clear silhouette, no logos, text, borders or existing franchise
characters. Art paths in cards.ts are planned targets, not claims of delivery.

## Expanded effect families

The 136 expansion definitions have individual rules, point costs, art paths
and briefs. Definitions are typed data, not evidence of executable gameplay.
Implement all families in the variant engine with shared legal-target logic.

- relocate: noncapture to an empty square; two-square slides need a clear
  path, diagonal directions are controller-relative, knight-leap jumps.
- redeploy: distinct empty target on same file in own specified rank, mirror
  file on same rank, or central four (source must be on own half for center).
- recruit: place a pawn on an eligible empty square orthogonally, diagonally,
  or a knight's move from the selected friendly anchor of the specified type.
  Eligible pawn squares are own ranks 2–4; spawned pawns cannot double-step.
- sacrifice-redeploy: remove the selected friendly donor and move a different
  friendly piece of the specified type into the vacated square.
- sacrifice-recruit: remove one selected piece and recruit exactly count
  pawns on distinct eligible empty squares, atomically.
- split-material: replace a selected non-pawn in own ranks 2–4 with a pawn;
  recruit one more on an eligible adjacent empty square (eight neighbors).
- upgrade-material: sacrifice a distinct selected friendly piece; transform
  the selected source into the listed ordinary target type.
- royal-workshop: transform a friendly queen into a rook and recruit one
  pawn on an eligible adjacent empty square (eight neighbors).
- anchor-redeploy: move a selected friendly non-king to an empty square
  orthogonally adjacent to own king or diagonally adjacent to a different
  friendly queen, as indicated by anchor. Never move the king itself.
- retire filter: target an opposing active temporary or continuous card,
  never a scenario; absent filter accepts either.
- restrict-piece: temporarily block the opposing specified piece type from
  moving, capturing, entering central four, or landing on the wrong color.
  The three destination filters share a rule key per affected piece type.
- grant-movement: temporarily grant a specified friendly piece type the
  additional movement pattern; sideways-noncapture is not an attack.
- restrict-global: block opposing castling, pawn double steps, or non-king
  moves to the central four, for the declared duration.

All board changes require a legal subsequent chess move. King safety, valid
pawn ranks, castling/en-passant invalidation, and no newly acquired double
step rights apply to all card movement and transformations. Multi-target
operations are atomic. Capture and movement grants/restrictions participate
in the authoritative move and attack model. Do not implement 136 special
cases; implement and test these reusable typed effect families. The original
fixed draft pool remains a regression fixture; the deck/draft task will add
seeded feasible offers from the full collection. No art delivery or gameplay
balance is claimed by the catalog fixtures.
