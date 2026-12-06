# Checkmate Chaos CPU (initial strategy)

Three deterministic difficulty presets use the same legal complete-turn
resolver as human play. Each visible card has its own candidate-target and
complete-turn allowance; ordinary moves are sampled independently. Position
evaluation includes material, development/center, check, active effect
value and a small card-spending cost. Normal and hard examine a limited
beam of opposing replies. Easy chooses among near-best options. If bounded
sampling finds no legal rescue, fall back to the exact legal-turn iterator
for one witness (the exceptional fallback is not time bounded). This is
not an exhaustive minimax engine or a calibrated Elo rating.

Constructed receives only its own projected hand and public board; it may
cycle an apparently unusable card, without seeing the future draw.
Shared receives the visible row, and replies use only cards known to
remain after the chosen play, never its unknown replacement. The reply
sample is not proof of mate in card modes. Actual outcomes remain the
authoritative match engine's job. CPU requests must be built using
constructedView for the active CPU seat or sharedView, not raw match state.
Orthodox and Chess960 use the existing chess legality engine and bounded
root beam with exact orthodox move responses; no Stockfish dependency.

Fixtures cover both orthodox formats, mate, card rescue, mandatory pawn
placement, deterministic results, hidden-state invariance and legal
multi-turn shared simulation. Difficulty values are provisional. Full
match balance/performance testing and UI/worker/transport integration are
still needed before task acceptance. No production changes.

## Private browser preview

All four formats offer local or CPU opposition, with the human playing White
against CPU Black. Shared reuses the card console, retains fixed public row
slots (including empty slots) and has no private handoff or discard control.
Constructed retains concealed local handoffs. CPU work runs in a dedicated
module worker receiving only the active seat projection or orthodox position.
The store checks the original snapshot and search identity before accepting a
reply through the authoritative resolver. Leaving or resetting cancels the
worker; failed or timed-out requests leave the turn unchanged with explicit
retry. The CPU has a provisional 30-second worker deadline. The in-memory
preview does not grant rewards, and is not a public launch or a persistent
network match. Worker bundling, device QA, full match timing and difficulty
balance remain to be verified.

## Complete-match simulation gate

CI now plays seeded CPU-vs-CPU games from the full opening position in
Classic, Chess960, Constructed and Shared. Each uses hard and normal on
the opening two plies, then easy to keep the smoke-test runtime bounded.
The fixtures require a terminal outcome, log mean and peak decision time,
assert each decision stays below the preview worker's 30-second deadline,
check turn ownership and card-instance conservation, preserve unplayed
Shared slots and replay the two complete card-format logs. A 600-ply
orthodox test ceiling is a test budget, not a gameplay draw rule. Card
formats use the real 200-ply cap. This is a deterministic regression and
performance smoke test, not statistical difficulty calibration or browser
worker/device acceptance.
