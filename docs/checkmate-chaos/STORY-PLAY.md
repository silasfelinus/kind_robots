# Story and puzzle execution

The pure challenge adapter uses the actual authored FEN and scenario, accepts
complete legal turns through the variant engine, and evaluates actual capture
(including en passant), promotion, and mate objectives rather than requiring
the author's example move. Card puzzles expose only their assigned card
instance, require its use and the target capture, and reject fabricated IDs.
Hints search legal solutions. Failed one-turn puzzles can be retried without
cost. Story runs choose one pact and progress through four encounters, with
retry, partial-objective, defeat and victory endings. The CPU plays the
opposite color when needed using the authored difficulty. Scenario battles
initially use no collectible cards; run deck progression belongs to t-012.
No persistent collection rewards are granted by local story data.

Tests exercise all 12 puzzle solutions, rejection/rollback, replay,
underpromotion alternatives, opening and CPU responses for all nine
scenario/battle encounters, and each of the six route choices. Full
battle completion and narrative UI/device verification remain outstanding.
The adapter is not yet connected to the launcher.

## Private story console

Campaign and Puzzles now open from the private launcher. The shared choice
hand presents all three worlds, six pacts and twelve puzzles. The board
supports actual legal complete turns, card target previews, promotions,
castling and mandatory pawn placement. The original encounter/ending art
receipts are used via the existing authenticated preview store. Card puzzles
show their assigned card and require selecting a legal target before a move.
Hints stage an actual solution without committing it. CPU replies run in
the existing cancellable module worker; leaving the pane or changing a
challenge cancels stale work. Campaign and puzzle progress remain separate
in memory and can be resumed from the launcher. No reward or account writes.
The story battle still uses scenario rules without a collectible deck;
roguelite deck progression is downstream. Full scenario completion, device
rendering and persistent account saves remain to be verified.
