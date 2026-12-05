# Space Couch multiplayer rules prototype

Conductor game-of-captains/t-051. Pure seeded engine; actual deck authoring and art are separate t-052/t-056 work. Synthetic cards are test fixtures, not shipped content.

Two to four seats draft distinct captains, then take six rounds of an encounter followed by an outfitting action. Initiative rotates between rounds. Captains, recruited crew and attachments supply skill bonuses. Crew fatigue persists until rest; hazardous failure increases fatigue. Two initial recruit seats expand to five at escalating cost; two attachment slots. Distinct shared decks replenish from seeded draws. Casinos offer safe credits or a two-credit wager with 3/6 success odds and four-credit payout. Successful matching encounters reveal hidden aliens for prestige. Prestige wins; discoveries break ties, exact ties share victory. Credits are not victory points.

The factory exposes the shared match adapter shape without a dependency on the pending shared foundation branch. Raw RNG, draw order and unrevealed aliens remain in authoritative state; the CPU receives its own filtered view and legal actions. All numbers are prototype values. Redshirt specialization is represented by catalog differences and hazards; richer redshirt rescue and personality effects remain content work. Full online transport and art-first UI are later slices; Classic Solo stays unchanged.

The new verifier simulates 90 complete matches with different crew/module/balanced strategies, checks replay and save/resume, private projections, caps and resource invariants. It is imported by the existing Space Couch kit verifier, so Playbook Kit CI executes it.
