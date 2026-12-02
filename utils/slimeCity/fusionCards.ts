import type { Card } from './prototypes'

/**
 * Fusion wave (Silas, 2026-12-02 PT: "We should have a two parter card that
 * becomes a single two lane creature. And a five part mercenary card set
 * that becomes a five lane monster."). The parts are ordinary pack-unlock
 * fighters; when every part of a recipe stands on one side's board, side by
 * side, they fuse into a form that fills those alleys: it strikes in each of
 * them, shares one life pool, and acts once as a single fighter. Forms are
 * never cards anyone owns (FUSED_FORM_CARDS sits outside CARDS).
 */
export interface FusionRecipe {
  /** The fused form's card id (a FUSED_FORM_CARDS entry). */
  form: string
  /** Part card ids in alley order, left to right. */
  parts: readonly string[]
  /** Strike power in each alley, by the fused level (1-3). */
  attack: [number, number, number]
  /** Life added to the parts' current life when they fuse, by level. */
  bonusLife: [number, number, number]
}

/** The Unclaimed (mercenary): five Lost & Found night clerks, each secretly
 * stuffed with a century of lost property. Kin: each piece strikes harder
 * for every sibling standing. All five standing fuse into a five-alley
 * leviathan. */
export const UNCLAIMED_PARTS = [
  'merc-colossus-umbrella-desk',
  'merc-colossus-key-desk',
  'merc-colossus-sock-desk',
  'merc-colossus-denture-desk',
  'merc-colossus-leash-desk',
] as const

/** The Pantomime War-Mare (Anarkiss): the front and back halves of a
 * two-person horse costume fuse into one two-alley performer. */
export const PANTO_PARTS = ['riot-panto-front', 'riot-panto-rear'] as const

export const FUSION_PART_CARDS: Card[] = [
  {
    id: 'riot-panto-front',
    name: 'Hettie Forelock',
    kind: 'creature',
    team: 'riot',
    cost: 2,
    hp: 3,
    attack: 2,
    armor: 0,
    ap: 2,
    text: 'She wears the head, does the voice and takes every bow. She has never once looked behind her.',
    symbol: '🐴',
  },
  {
    id: 'riot-panto-rear',
    name: 'Bertie Bustle',
    kind: 'creature',
    team: 'riot',
    cost: 2,
    hp: 3,
    attack: 1,
    armor: 0,
    ap: 2,
    keywords: ['volatile'],
    text: 'He does all the walking, sees nothing, and keeps the fireworks in the tail. He is fine with this.',
    symbol: '🎆',
  },
  {
    id: 'merc-colossus-umbrella-desk',
    name: 'Brolly Marchetti',
    kind: 'creature',
    team: 'mercenary',
    cost: 2,
    hp: 4,
    attack: 1,
    armor: 0,
    ap: 2,
    text: 'Has lent out 4,000 umbrellas. Has had zero returned. Has opinions.',
    symbol: '☂',
  },
  {
    id: 'merc-colossus-key-desk',
    name: 'Jangles Abernathy',
    kind: 'creature',
    team: 'mercenary',
    cost: 2,
    hp: 3,
    attack: 2,
    armor: 0,
    ap: 2,
    keywords: ['pierce'],
    text: 'Wears every lost key in the city on one ring. One of them opens you.',
    symbol: '🗝',
  },
  {
    id: 'merc-colossus-sock-desk',
    name: 'Odd-Sock Nell',
    kind: 'creature',
    team: 'mercenary',
    cost: 3,
    hp: 6,
    attack: 1,
    armor: 0,
    ap: 2,
    text: 'Keeps every single sock warm until its pair comes home. Hers is the heart of the operation.',
    symbol: '🧦',
  },
  {
    id: 'merc-colossus-denture-desk',
    name: 'Grandmaw Chompers',
    kind: 'creature',
    team: 'mercenary',
    cost: 3,
    hp: 4,
    attack: 3,
    armor: 0,
    ap: 2,
    text: 'Tests every lost set of dentures personally. On you.',
    symbol: '🦷',
  },
  {
    id: 'merc-colossus-leash-desk',
    name: 'Tug Valdez',
    kind: 'creature',
    team: 'mercenary',
    cost: 2,
    hp: 3,
    attack: 2,
    armor: 0,
    ap: 2,
    text: 'Holds every leash whose dog ran off. Still walks them twice a day.',
    symbol: '🐕',
  },
]
export const FUSED_FORM_CARDS: Card[] = [
  {
    id: 'riot-panto-warhorse',
    name: 'Dame Gallopa',
    kind: 'creature',
    team: 'riot',
    cost: 4,
    hp: 8,
    attack: 3,
    armor: 0,
    ap: 2,
    keywords: ['volatile', 'bulldoze'],
    burst: 2,
    text: "Oh no she isn't. Oh yes she is. Two performers, one costume, forty pounds of fireworks and a very bad temper.",
    symbol: '🎠',
  },
  {
    id: 'merc-colossus-unclaimed',
    name: 'The Unclaimed',
    kind: 'creature',
    team: 'mercenary',
    cost: 6,
    hp: 10,
    attack: 3,
    armor: 0,
    ap: 2,
    text: 'Everything you ever lost, come looking for you. Please have your claim ticket ready.',
    symbol: '🧳',
  },
]
export const FUSION_RECIPES: readonly FusionRecipe[] = [
  {
    form: 'riot-panto-warhorse',
    parts: PANTO_PARTS,
    attack: [3, 4, 6],
    bonusLife: [4, 8, 12],
  },
  {
    form: 'merc-colossus-unclaimed',
    parts: UNCLAIMED_PARTS,
    attack: [3, 4, 6],
    bonusLife: [10, 15, 20],
  },
]

/** The recipe a part card belongs to, if any. */
export function fusionRecipeOf(id: string): FusionRecipe | undefined {
  return FUSION_RECIPES.find((recipe) => recipe.parts.includes(id))
}

export const FUSION_WAVE_IDS: ReadonlySet<string> = new Set(
  FUSION_PART_CARDS.map((card) => card.id),
)
