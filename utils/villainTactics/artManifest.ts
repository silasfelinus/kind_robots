// Villain Tactics art round 1 (conductor projects/villain-tactics/art/
// CARDS-ROUND-1.yaml, ArtJobs 80683-80728): private Krea 2 ArtImages by asset
// key, curated 2026-12-02 PT. Eight renders with borrowed franchise emblems or
// garbled lettering are held back for a redo round and fall back to placeholders.
export const VT_ART_IDS: Readonly<Record<string, number>> = {
  'cards/basic-haymaker': 284689,
  'cards/basic-legwork': 284691,
  'cards/basic-groundwork': 284692,
  'cards/origin-tech': 284696,
  'cards/origin-magic': 284697,
  'cards/origin-alien': 284700,
  'cards/crew-accident-hero': 284702,
  'cards/crew-tech-hero': 284704,
  'cards/crew-magic-hero': 284705,
  'cards/crew-psychic-hero': 284707,
  'cards/campus-paperwork': 284708,
  'cards/campus-mummy': 284709,
  'gadgets/shrink-ray': 284710,
  'gadgets/auto-evolver': 284711,
  'gadgets/power-cell': 284712,
  'gadgets/lab-coat': 284713,
  'gadgets/spare-battery': 284714,
  'gadgets/pocket-protector': 284715,
  'gadgets/cheat-sheet': 284716,
  'gadgets/grant-proposal': 284717,
  'gadgets/hall-pass': 284718,
  'key-art/title-splash': 284720,
  'teamups/accident-fire--tech-genius': 284721,
  'teamups/accident-fire--mutant-earth': 284722,
  'teamups/accident-air--tech-air': 284723,
  'teamups/accident-air--psychic-air': 284724,
  'teamups/accident-earth--magic-earth': 284725,
  'teamups/accident-earth--tech-earth': 284726,
  'teamups/accident-water--tech-water': 284727,
  'teamups/accident-water--alien-water': 284728,
  'teamups/accident-discipline--tech-discipline': 284729,
  'teamups/accident-discipline--mutant-discipline': 284730,
  'teamups/accident-genius--tech-genius': 284731,
  'teamups/accident-genius--magic-genius': 284732,
  'teamups/accident-birthright--magic-birthright': 284733,
  'teamups/accident-birthright--mutant-birthright': 284734,
  'teamups/accident-social--tech-social': 284735,
  'teamups/accident-social--magic-social': 284736,
}

export function vtArtId(key: string): number | null {
  return VT_ART_IDS[key] ?? null
}
