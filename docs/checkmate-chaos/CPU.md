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
