# Classic and Chess960 acceptance

Versioned chess command replay is independent of the network or UI. A replay
stores the initial FEN with explicit original rook-file rights and an ordered
list of accepted move, draw-claim, draw-agreement and resignation commands.
Reconstruction uses the same pure transition as gameplay; illegal commands
and post-terminal commands reject. The caller is responsible for authenticating
seat ownership and mutual draw agreement before submitting accepted commands.

Dead-position detection recognizes standard insufficient-material cases and
proves closed pawn walls by enumerating every reachable legal king-only
position with the pawn placement held constant. Any reachable pawn move,
capture or checkmate invalidates the proof. The graph has at most two sides
to move times 64 times 64 king placements, plus an initial en-passant state.
The proof intentionally ignores clocks, making a positive result sound even
without the 75-move rule. It does not attempt unrestricted reachability
search over arbitrary mixed-material positions; those can be dead without
matching either proven category. Do not describe it as a universal FIDE
dead-position solver. Variant card modes must use their own full-turn
terminal evaluation, not this orthodox dead-position check.

Fixtures cover all 960 arrangements, opening perft, castling, en passant,
promotion, repetition, draw clocks, mate precedence, sealed and breached
pawn walls, material cases, deterministic JSON replay and rejected commands.
