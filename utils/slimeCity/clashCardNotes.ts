// Silas's card-by-card review notes (2026-12-01 PT, admin card review portal,
// Todos #1337-#1357, then #1358-#1387 in slime-city/t-087). Each entry is the owner's own number for a card at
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
  // ---- #1388-#1417 (slime-city/t-090) ----
  // "Stat boosts across all levels."
  's1-riot-choir': { attack: [4, 5, 7], hp: [2, 6, 11] },
  // "Should have more attack at each level". L1/L2 attack held: 3/4 put the
  // worst head-to-head (ironjaw>undertow) at the 30% guard.
  's1-scrap-welder': { attack: [2, 3, 6], hp: [7, 9, 15] },
  // "Slight increases to stats at each level"
  's1-bolt-clamp': { attack: [3, 4, 6], hp: [5, 8, 14] },
  // "Stats should be higher on level 3"
  's1-basement-ghost': { attack: [3, 4, 8], hp: [2, 4, 14] },
  // "Stats should be higher."
  's1-blue-ink-deadfall': { attack: [3, 4, 6], hp: [6, 9, 16] },
  // "Stats should be higher on two and three." L2 attack held at 4: 5 put
  // riot>exchange at the 30% guard.
  's1-executive-repo': { attack: [3, 4, 7], hp: [3, 7, 13] },
  // "Stats should be higher level 3"
  's1-mime-fuse': { attack: [3, 4, 7], hp: [5, 7, 14] },
  // Pinned so its bigger burst is not charged against its life.
  's1-fuse-alley': { attack: [3, 4, 6], hp: [5, 7, 12] },
  // ---- character redesigns, #1388-#1427 (slime-city/t-090, t-092) ----
  // Each set of numbers below was held to the constructed-field guards
  // (crews 42-58%, starters at or above 50%) by CPU sweep.
  // Vexa Gauge (was Surgical Piercers): "rename and stat boost" (#1390).
  // A life point each level: wound-fed power is the big boost, and more
  // attack ran the Catgirls fighter deck away (85%).
  's1-surgical-piercers': { attack: [3, 4, 6], hp: [5, 8, 14] },
  // Roxy Front-Row (was Audience Volunteer Sash): "large power, low
  // toughness, much higher each round" (#1407); +1/+2/+3 each round end.
  's1-volunteer-vest': { attack: [4, 5, 7], hp: [2, 3, 5] },
  // Wanda Wah-Wah (was Feedback Wire): "higher numbers" (#1395): her heals,
  // and a sturdier body to keep healing (more attack sank the starters).
  's1-feedback-wire': { attack: [2, 3, 5], hp: [6, 10, 16] },
  // Ida Splice (was Needle-Wire Antenna): "a smallish fighter" (#1412).
  's1-needle-wire': { attack: [2, 3, 5], hp: [5, 7, 12] },
  // Tithemaw (was Tithe Flagstone): "a wussy void at L1, a respectable
  // 6/6, then a 23/16 behemoth" (#1416).
  's1-debt-garnish': { attack: [0, 6, 23], hp: [3, 6, 16] },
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
  // ---- #1388-#1417 (slime-city/t-090) ----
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
  // #1358-#1387 (t-087).
  // Glitter Cannon: "This damage needs to be much higher at each level."
  confetti: [3, 5, 7],
  // Unrehearsed Pyro Cue: "This damage is way too small on every level."
  firestorm: [3, 5, 8],
  // Summons of the Butchers: "Damage and life gain should be higher."
  collection: [3, 4, 6],
  // Knock-on, not a note: with Glitter Cannon at 3/5/7 the CPU stopped
  // casting Wrong Side of the Curtain (3/4/6) at all.
  's3-riot-wrong-side-of-blast': [4, 6, 8],
  // Torchlight Conga: "Deal 4 damage, plus 1 to all lanes at level 1,
  // increase from there" (CONGA_SPLASH).
  'firebreak-parade': [4, 5, 7],
  // Mystery Glitter Bomb: "Damage needs to be much higher at all levels"
  // (#1405). Rolls from half to full; the 50% scatter is in clash.ts.
  's1-chaos-firecracker': [6, 9, 12],
  // Knock-on, not a note: with Mystery Glitter Bomb this strong the CPU
  // almost stopped casting Low-Budget Grenade (2/3/5).
  's3-riot-low-budget-grenade': [3, 5, 7],
}

/** Trap damage by level. Tripwire: "Damage should be much higher." */
export const CLASH_NOTE_TRAP: Record<string, Triple> = {
  tripwire: [6, 8, 10],
}
export function clashNoteTrap(id: string, level: number): number | undefined {
  return CLASH_NOTE_TRAP[id]?.[tier(level)]
}

/** Permanent bonus by level (sharpen gear). "Bonus should be higher." */
export const CLASH_NOTE_BONUS: Record<string, Triple> = {
  wreckingfist: [3, 4, 6],
  // Cannonball Booster: "The boost at all levels should be higher, but the
  // damage to self needs to be close to it" (CANNONBALL_SELF).
  fuse: [3, 5, 7],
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
/** SWARM bonus by level for fighters whose swarm grows (default +1).
 * Pocket-Sized Problem: "Swarm bonus should get higher each level. +1+2+3" */
export const SWARM_BY_LEVEL: Record<string, Triple> = {
  sprite: SPRITE_SWARM,
  's1-pocket-punk': [1, 2, 3],
}
export function clashNoteSwarm(id: string, level: number): number | undefined {
  return SWARM_BY_LEVEL[id]?.[tier(level)]
}
/** REGEN healing by level for fighters whose regen grows (default 1).
 * Backstreet Organ Donor: "regen increases each level" (#1417). */
export const REGEN_BY_LEVEL: Record<string, Triple> = {
  's2-catgirls-backstreet-organ-donor': [1, 2, 3],
}
export function clashNoteRegen(id: string, level: number): number | undefined {
  return REGEN_BY_LEVEL[id]?.[tier(level)]
}
/** Jackhammer Kaboom: attack gained per allied Volatile death, by level. */
export const KABOOM_FEED: Triple = [1, 1, 2]
/** Jackhammer Kaboom level three: damage to every rival fighter on arrival. */
export const KABOOM_FINALE = 5

// ---- #1358-#1387 (slime-city/t-087) ----
/** Signal Blackout damage to the stunned target ("a little higher on each
 * level"); level three also deals BLACKOUT_SPLASH to each stunned neighbor. */
export const BLACKOUT_DAMAGE: Triple = [1, 2, 3]
export const BLACKOUT_SPLASH = 2
/** Glitter Cannon splash to neighboring rivals, by level (level three also
 * hits distant rivals for the same). */
export const CONFETTI_SPLASH: Triple = [2, 3, 3]
/** Unrehearsed Pyro Cue level three: damage to each neighboring rival. */
export const FIRESTORM_SPLASH = 3
/** Boss life restored by level: Merciful Altar ("life restore to boss should
 * be higher at each level") and Summons of the Butchers (on a hit). */
export const BOSS_RESTORE: Record<string, Triple> = {
  hushmoney: [1, 2, 3],
  collection: [1, 2, 3],
}
export function clashNoteBossRestore(id: string, level: number): number {
  return BOSS_RESTORE[id]?.[tier(level)] ?? 0
}
/** Drowned Saint's Hide extra heal over ordinary armor gear ("Health gain
 * should be higher at each level"). */
export const HIDE_HEAL: Triple = [1, 2, 3]
/** Cannonball Booster self-damage at levels two and three. */
export const CANNONBALL_SELF: Triple = [0, 3, 4]
/** Sparkler Corset: its wearer's Volatile burst by level ("2/4/6"). */
export const CORSET_BURST: Triple = [2, 4, 6]
/** Authored Volatile bursts. Flaming High Diver: "3/6/9", paid from her
 * life rather than her stat budget. */
export const VOLATILE_BY_LEVEL: Record<string, Triple> = {
  'spark-diver': [3, 6, 9],
  // "Volatile should be higher throughout" (#1402, #1406)
  's1-mime-fuse': [2, 4, 6],
  // "Volatile should be much higher. Make it like 15 on level 3" (#1402, #1406)
  's1-fuse-alley': [3, 7, 15],
}
/** Card review #1402 (Greasepaint Fuse Mime): "volatile share should be
 * all at level 3". From this level the burst hits every rival fighter
 * instead of only the one across (the boss when the rival side is empty). */
export const VOLATILE_SHARED_FROM: Record<string, number> = {
  's1-mime-fuse': 3,
}
export function clashNoteVolatileShared(id: string, level: number): boolean {
  const from = VOLATILE_SHARED_FROM[id]
  return from !== undefined && level >= from
}
export function clashNoteVolatile(
  id: string,
  level: number,
): number | undefined {
  return VOLATILE_BY_LEVEL[id]?.[tier(level)]
}

// ---- open remainder of #1358-#1387 (slime-city/t-087, pass 2) ----
/** Torchlight Conga: damage to every other rival fighter, by level. */
export const CONGA_SPLASH: Triple = [1, 2, 3]
/** Drowned Reprieve: "Damage should extend to nearby lanes at smaller
 * damage." Damage to each rival beside the debtor, by level. Only level
 * three splashes: any earlier splash pushed Exchange past the constructed
 * near-dead ceiling or the 30% riot>exchange head-to-head floor. */
export const REPRIEVE_SPLASH: Triple = [0, 0, 1]
