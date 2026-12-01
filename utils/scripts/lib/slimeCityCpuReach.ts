/**
 * Slime City CLASH 300: every card is played by the CPU somewhere in seeded
 * QA (conductor slime-city/t-041).
 *
 * verifySlimeCityEvolutionMatchups fields all 300 cards across two independent
 * 1,080-match seed families. The historical coverage exceptions below
 * must still be fielded and played in verifySlimeCityClashConstructed, even
 * when the expanded matchup field also reaches some of them. Together the
 * suites retain the claim:
 * a card may leave the list, and nothing may join it without the same proof.
 */
export const CPU_REACH_VIA_CONSTRUCTED_ONLY: readonly string[] = [
  's2-bloodfairies-glitterglass-flood',
  's2-riot-friendly-fire-rehearsal',
  's2-undertow-backwater-iou',
  's3-catgirls-spare-lives',
  's3-ironjaw-furnace-overdrive',
  's3-exchange-acquisition-clause',
  // t-079 (2026-12-01): surplus gear and traps became fighters, so the
  // matchup suite's faction-half decks hold more bodies and these spells
  // lose their picks there. The constructed field still plays each one.
  's2-exchange-compound-interest-notice',
  's2-undertow-floodlight-leak',
  's3-bloodfairies-cathedral-noise',
  's3-undertow-weep-holes',
  // slime-city/t-081: Grand Finale Kiss, a two-slot blast the CPU casts in
  // about 3 of 888 held turns on main and on this branch alike; the wider
  // level three moved the matchup seeds off its rare casts. The Riot heavy
  // build fields and plays it in the constructed suite.
  's3-riot-final-benediction',
]
