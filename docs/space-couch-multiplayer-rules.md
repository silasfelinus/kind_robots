# Space Couch multiplayer rules: Grand Tour

Conductor `game-of-captains` (t-051 prototype, t-056/t-057 content and art). New
local and online versus matches play **Grand Tour** (`rulesVersion: expedition-4`,
`contentVersion: grand-tour-1`). Rules live in
`utils/gameOfCaptains/multiplayer/expeditionGrandTour.ts`; every card's power is
typed in `expeditionPowers.ts`, and card faces print text generated from those
same tables, so the face never drifts from the engine.

`expedition-4` changed one rule: a new seat comes with a free crew member sitting
in it. Grand Tour matches started under `expedition-3` (new seats came empty) keep
replaying and continuing on that engine (`GRAND_TOUR_3_ENGINE`).
`expedition-2` (authored content, prototype rules) and `expedition-1` stay frozen
for replay. `expeditionRulesFor(config)` picks the right adapter. A legacy local
save is archived under `space-couch-local-expedition-v1-prototype`, never deleted.

## Turn structure

Two to four couches. Each couch is dealt two captains and drafts one. Then six
rounds, each one encounter turn and one outfitting turn per couch, with initiative
rotating.

- **Encounter.** Choose an away team of up to two crew from your seats, then a
  destination. Roll a die, add skill bonuses, and compare against the difficulty.
  - **Planets:** Claim (credits and prestige) or Aid the locals (+1 prestige, no
    credits, plus aid-bonus attachments).
  - **Casinos:** Cash out (safe credits), Wager 2 (win 4 credits and prestige on
    4–6), or Hustle with crew against the table's skill. Casino skills rotate
    diplomacy, science, engineering and nerve. A lost hustle costs 1 credit.
  - **Encounters:** may be hazardous. A failed hazard exhausts the team
    (fatigue 2) and strands any redshirt, unless a medic or a shield covers it.
  - Staying home is a legal pass.
- **Outfitting.** Do one of: recruit crew or a redshirt, buy an attachment, add a
  seat (cost `2 × capacity + 1`, up to 5 seats; the first redshirt in the row, or
  the first crew card if the redshirts ran out, joins free and takes the new
  seat), rest (clears fatigue and recharges the reroll), rescue a stranded
  redshirt (2 credits; returns tired, +1 prestige), or finish outfitting.
- **End of round.** Upkeep is 1 credit per seat beyond three. Unpaid upkeep costs
  prestige. Gardener and recovery attachments heal fatigue.
- **Game end.** Each redshirt still stranded costs 2 prestige. Prestige wins,
  discoveries break ties, and exact ties share the win.

Each couch also has a secret alien with a behaviour (e.g. "a winning wager", "a
couch that chooses Aid"). Matching that behaviour reveals the alien for prestige
and a discovery. The couch sees a hint; rivals see only that something joined.

## Powers at a glance

- **Captains.** Eight unique powers: Fluke's twice-per-voyage near-miss, Vale's
  receipt, Solace solo, Rex's cheap seats, Quill's no fatigue, Ro's manners,
  Sable's redshirt escape, and Pip's four arms.
- **Crew.** Sixteen traits, including medic, mentor, rescuer, gardener, haggler,
  tinker and showboat.
- **Redshirts.** +1 on hazards, and +1 more with a mentor aboard.
- **Attachments.** Fourteen, including shields, rerolls, income, recovery, upkeep
  relief and extra slots.

## Balance evidence

`utils/scripts/verifySpaceCouchGrandTour.test.ts` runs in Playbook Kit CI. It
plays 240 seeded matches of 2–4 couches with crew, modules and balanced CPU
strategies, and checks that each match:

- finishes,
- replays byte-exactly, and
- keeps credits, prestige, seats, slots and fatigue legal.

Win index is the win rate × the number of couches, so a fair captain scores 1.0.
Every captain and every CPU strategy must stay within 0.7–1.5. Under
`expedition-4` at the time of writing:

| Captain | Win index |
| ------- | --------- |
| Quill   | 1.29      |
| Fluke   | 1.22      |
| Vale    | 1.10      |
| Ro      | 1.06      |
| Rex     | 0.99      |
| Pip     | 0.86      |
| Solace  | 0.84      |
| Sable   | 0.76      |

Strategies: crew 1.23, balanced 0.93, modules 0.90.

Couch size (720 couches): 2 seats 2, 3 seats 222, 4 seats 472, 5 seats 24. The
run requires five-seat couches to occur (2–15% of couches), fewer than 10% at the
seat cap, and win index below 1.5 for five-seat couches (0.58) and for couches
past three seats (1.14). It also replays 240 `expedition-3` matches, where CPU
couches grow past three seats in 2–20% of couches (44/720) and never reach five.

The same run requires:

- aliens revealed for more than 30% of couches (actual 455/720),
- passes under 20% of decisions (actual 177/9360), and
- real rescues (108).

These are CPU-vs-CPU numbers. Human playtests should confirm that the decisions
feel meaningful.

## Board

`components/game-of-captains/space-couch-expedition-board.vue`, opened from the
**GRAND TOUR · VERSUS** button on `/play/game-of-captains`.

- **Table.** A velvet couch over Jupiter, with rival medallions, round pips and a
  dispatch recap.
- **Destinations.** Destination cards open an approach tray that shows the odds,
  reward and risk from `GRAND_TOUR_ENGINE.preview`.
- **Draft and market.** Both use the shared `KrChoiceHand`.
- **Couch footer.** Holds the seats (tap to choose the away team), the attachments
  behind the backrest, fatigue, stranded redshirts and ship actions.

Browser acceptance is in `utils/scripts/verifySpaceCouchExpedition.browser.test.mjs`,
at 390, 768, 1024 and 1440 widths. It covers:

- a CPU match played to the podium,
- the private hotseat handoff,
- the online lobby, resign and rematch, and
- a mixed two-human, one-CPU online match.
