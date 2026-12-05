# Checkmate Chaos card catalog v1

Original starter catalog for t-005, frozen by CATALOG_VERSION. Costs are
initial tuning, not a measured win-rate claim. 24 definitions (18 instant,
4 temporary, 2 continuous); two legal 15-card starters and a fixed 30-card
draft pool with a feasible 30-point completion. Card art prompts are original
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
