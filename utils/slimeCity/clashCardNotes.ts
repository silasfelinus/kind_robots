// Silas's card-by-card review notes (2026-12-01 PT, admin card review portal,
// Todos #1337-#1357). Each entry is the owner's own number for a card at
// levels 1-3 and replaces the shared Clash curve for that card. The rules
// changes that go with them live at the card's handler in clash.ts and its
// text in clashTwists.ts. No imports from clash.ts (no cycles).

type Triple = [number, number, number]

/** Fighter attack/life (and armor) by level, set straight from the notes. */
export const CLASH_NOTE_FIGHTERS: Record<
  string,
  { attack: Triple; hp: Triple; armor?: Triple }
> = {
  // "It should start a little beefier. 3/4 ... closer to a 5/6."
  shredders: { attack: [3, 5, 6], hp: [4, 6, 8] },
  // Ninth Life Collar Rep: a seller, not a brawler, but no longer a 1/2 gear.
  ninthlife: { attack: [2, 3, 4], hp: [3, 5, 7] },
  // Titania Razorspur: "much higher, scaling stats. End around 7/14."
  spurs: { attack: [3, 5, 7], hp: [5, 9, 14] },
  // Vesper Choke: "back to the drawing board ... a character first design."
  choker: { attack: [2, 4, 6], hp: [4, 7, 11] },
  // Safety-Pin Sniper: never strikes; her tap is the damage.
  pinprick: { attack: [0, 0, 0], hp: [3, 5, 7] },
  // "Add to armor at both high levels."
  welder: { attack: [3, 4, 6], hp: [4, 7, 13], armor: [1, 2, 3] },
  // "Def needs higher damage at high level. 15/12."
  bulldozer: { attack: [3, 7, 15], hp: [4, 8, 12] },
  // Second batch (Todos #1358-#1417). "Higher level 2 and 3 stats."
  eel: { attack: [3, 6, 8], hp: [4, 9, 16] },
  // "Second level should be beefier. 5/8"
  'splice-runner': { attack: [3, 5, 7], hp: [3, 8, 16] },
  // "Attack should be higher at levels 2 and 3"
  'union-millwright': { attack: [2, 4, 6], hp: [6, 9, 15] },
  // "Slightly higher powers on last two versions." Level two stays 4/6:
  // 5/7 dropped Riot's worst head-to-head (vs Exchange) under the 30% floor.
  'audit-fiend': { attack: [3, 4, 7], hp: [3, 6, 13] },
  // "Stat boosts across all levels."
  's1-riot-choir': { attack: [4, 5, 7], hp: [2, 5, 11] },
  // "Should have more attack at each level". Level one stays at 2: a third
  // point on this one-play opener took Ironjaw to 61% in the mythic sweep
  // (band 40-60%), so the raise lands at levels two and three.
  's1-scrap-welder': { attack: [2, 4, 6], hp: [7, 9, 15] },
  // "Slight increases to stats at each level"
  's1-bolt-clamp': { attack: [3, 4, 6], hp: [5, 8, 14] },
  // "Stats should be higher on level 3"
  's1-basement-ghost': { attack: [3, 4, 8], hp: [2, 5, 14] },
  // "Stats should be higher."
  's1-blue-ink-deadfall': { attack: [3, 4, 6], hp: [6, 9, 16] },
  // "Stats should be higher on two and three."
  's1-executive-repo': { attack: [3, 5, 7], hp: [3, 7, 13] },
  // Volatile fighters whose burst the notes raise keep their own stats
  // pinned here so a bigger burst is not charged against their life.
  'spark-diver': { attack: [4, 5, 7], hp: [2, 5, 11] },
  // "Stats should be higher level 3"
  's1-mime-fuse': { attack: [3, 4, 7], hp: [5, 8, 15] },
  's1-fuse-alley': { attack: [3, 4, 6], hp: [5, 8, 13] },
}

/** Spell/gear power by level (damage, heal or temporary power). */
export const CLASH_NOTE_POWER: Record<string, Triple> = {
  // "These numbers should be increased in upper limits."
  pounce: [4, 6, 9],
  // "Heal up to five on one unit, then on two, then on three."
  reknit: [5, 6, 8],
  // "Just up the damage each round."
  laser: [1, 2, 4],
  // "3 damage to two lanes at level 1 ... then 5 to 2, then 8 to three."
  mosh: [3, 5, 8],
  // "Each amount of damage needs to be higher ... crazy damage at 3, 25."
  feedback: [4, 6, 25],
  // "The bonuses should be a bit higher at each level."
  overclock: [5, 7, 10],
  // "Bonuses should be higher at each level."
  ducttape: [5, 7, 10],
  // "Damage must be higher at each level."
  slap: [4, 6, 9],
  // Second batch (Todos #1358-#1417). "Higher" is applied as a step above
  // the shared curve at every level; bigger jumps pushed four two-slot crew
  // cards under the 3% CPU-selection floor in the constructed-field sweep.
  // "This damage is way too small on every level" (rolls 1 to this).
  firestorm: [5, 7, 10],
  // "This damage needs to be much higher at each level"
  confetti: [3, 5, 7],
  // "Damage ... should be higher at all levels"
  collection: [3, 4, 6],
  // "Life restore ... should be higher at each level."
  hushmoney: [6, 7, 9],
  // "Bonuses should be higher at all levels"
  's1-nine-lives': [5, 6, 8],
  // "Damage should be higher at each level"
  's1-confetti-cannon': [3, 4, 6],
  // "Bonus needs to be higher at all levels"
  's1-stage-dive': [5, 6, 8],
  // "Bonus should be higher across the board."
  's1-hydraulic-shift': [5, 6, 8],
  // "This is drastically too low at all levels"
  's1-forge-spark': [4, 6, 9],
  // "This damage should be higher at all levels"
  's1-no-witnesses': [3, 4, 6],
}

/** Volatile burst by level, straight from the notes (Todos #1358-#1417). */
export const CLASH_NOTE_BURST: Record<string, Triple> = {
  // "Volatile should be higher at all levels 3/6/9"
  'spark-diver': [3, 6, 9],
  // "Volatile should be higher throughout"
  's1-mime-fuse': [2, 4, 6],
  // "Volatile should be much higher. Make it like 15 on level 3"
  's1-fuse-alley': [3, 7, 15],
}

/** SWARM bonus by level for cards whose swarm grows (default +1). */
export const CLASH_NOTE_SWARM: Record<string, Triple> = {
  sprite: [1, 2, 3],
  // "Swarm bonus should get higher each level. +1+2+3"
  's1-pocket-punk': [1, 2, 3],
}

/** Permanent bonus by level (sharpen gear). "Bonus should be higher." */
export const CLASH_NOTE_BONUS: Record<string, Triple> = {
  wreckingfist: [3, 4, 6],
}

const tier = (level: number) =>
  (Math.min(3, Math.max(1, Math.round(level))) - 1) as 0 | 1 | 2

export function clashNoteFighter(
  id: string,
  level: number,
): { attack: number; hp: number; armor?: number } | undefined {
  const row = CLASH_NOTE_FIGHTERS[id]
  if (!row) return undefined
  const t = tier(level)
  return {
    attack: row.attack[t],
    hp: row.hp[t],
    ...(row.armor ? { armor: row.armor[t] } : {}),
  }
}

export function clashNotePower(id: string, level: number): number | undefined {
  return CLASH_NOTE_POWER[id]?.[tier(level)]
}

export function clashNoteBurst(id: string, level: number): number | undefined {
  return CLASH_NOTE_BURST[id]?.[tier(level)]
}

export function clashNoteSwarm(id: string, level: number): number | undefined {
  return CLASH_NOTE_SWARM[id]?.[tier(level)]
}

export function clashNoteBonus(id: string, level: number): number | undefined {
  return CLASH_NOTE_BONUS[id]?.[tier(level)]
}

/** Laser Pointer's extra damage to the stunned target, by level. */
export const LASER_DAMAGE: Triple = [1, 2, 4]
/** Catnip Overdrive's power for each adjacent ally at level 2 and 3. */
export const POUNCE_SPLASH: Triple = [0, 2, 3]
/** Amp-Stack Feedback's splash to the target's neighbors, by level, and
 * level three's hit on every other rival. */
export const FEEDBACK_SPLASH: Triple = [1, 2, 3]
/** Hydraulic Slap level three: damage to each adjacent rival. */
export const SLAP_SPLASH = 4
/** Safety-Pin Sniper's tap damage by level, to any rival fighter or boss. */
export const PINPRICK_SHOT: Triple = [1, 2, 4]
/** Bloodsprite's SWARM bonus by level. */
export const SPRITE_SWARM: Triple = [1, 2, 3]
/** Jackhammer Kaboom: attack gained per allied Volatile death, by level. */
export const KABOOM_FEED: Triple = [1, 1, 2]
/** Jackhammer Kaboom level three: damage to every rival fighter on arrival. */
export const KABOOM_FINALE = 5
