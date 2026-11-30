export type TarotArcana = 'major' | 'minor'
export type TarotSuit = 'wands' | 'cups' | 'swords' | 'pentacles'
export type TarotCardStatus =
  'DRAFT' | 'QUEUED' | 'RENDERED' | 'REVIEW' | 'APPROVED' | 'REJECTED'

export type TarotCatalogCard = {
  key: string
  title: string
  arcana: TarotArcana
  suit: TarotSuit | null
  rank: string
  ordinal: number
  oracleId: string
  oracleTitle: string
  scene: string
}

export type TarotDeckSeed = {
  slug: string
  title: string
  description: string
  styleBible: string
  defaultEngine: string
  defaultCheckpoint: string | null
  defaultLoras: string
  backPrompt: string
  subject: string
  /** The one character every face centers on (the scene recipe's opening). */
  figure: string
  /** The deck's world in one sentence, phrased around a single scene. */
  world: string
  /** A per-card figure (e.g. SuperKate at a different age on every card). */
  figureFor?: (card: TarotCatalogCard) => string
  /** Per-card LoRA lines (e.g. the cast LoRA of whoever the card shows). */
  lorasFor?: (card: TarotCatalogCard) => string
  isPublic: boolean
}

const MAJORS = [
  [
    'The Fool',
    'the-newly-woken',
    'The Newly Woken',
    'A traveler at the edge of a grassy cliff, a little white dog tugging their scarf',
  ],
  [
    'The Magician',
    'the-tinkerer',
    'The Tinkerer',
    'A craftsperson at a workbench with a wand, bowl, blade and coin arranged under one raised hand',
  ],
  [
    'The High Priestess',
    'the-quiet-archivist',
    'The Quiet Archivist',
    'A scholar seated between two stone pillars, holding a closed blue book beside a moonlit pool',
  ],
  [
    'The Empress',
    'the-gardener',
    'The Gardener',
    'A gardener relaxing in a field of flowers and ripe wheat beneath a leafy tree',
  ],
  [
    'The Emperor',
    'the-lighthouse-keeper',
    'The Lighthouse Keeper',
    'A steadfast guardian seated on a stone throne overlooking a windswept coast',
  ],
  [
    'The Hierophant',
    'the-storyteller',
    'The Storyteller',
    'An elder storyteller beside a campfire, with two attentive learners on a patterned rug',
  ],
  [
    'The Lovers',
    'the-two-bots',
    'The Two Bots',
    'Two companions holding hands under a blooming tree with distant mountains',
  ],
  [
    'The Chariot',
    'the-wayfarer',
    'The Wayfarer',
    'A determined driver standing in a vehicle drawn by two mismatched creatures',
  ],
  [
    'Strength',
    'the-gentle-giant',
    'The Gentle Giant',
    'A calm figure gently opening the mouth of a great lion in a wild garden',
  ],
  [
    'The Hermit',
    'the-lantern-bearer',
    'The Lantern Bearer',
    'A solitary traveler holding a bright lantern on a narrow snow-covered mountain trail',
  ],
  [
    'Wheel of Fortune',
    'the-wheel',
    'The Great Cog Wheel',
    'A huge turning wheel surrounded by four creatures watching from the corners of a cloudscape',
  ],
  [
    'Justice',
    'the-fair-scale',
    'The Fair Scale',
    'A figure seated upright with a balanced scale in one hand and a sword in the other',
  ],
  [
    'The Hanged Man',
    'the-upside-down-bot',
    'The Upside-Down Bot',
    'An untroubled person suspended upside down by one ankle from a living branch',
  ],
  [
    'Death',
    'the-shedding',
    'The Shedding',
    'A traveler leaving old armor beside a river while the sun rises beyond a stone gate',
  ],
  [
    'Temperance',
    'the-mender',
    'The Mender',
    'A winged mender pouring water between two cups while standing with one foot in a stream',
  ],
  [
    'The Devil',
    'the-tangle',
    'The Tangle',
    'Two people loosening the chains tangled around an enormous dark statue',
  ],
  [
    'The Tower',
    'the-short-circuit',
    'The Short Circuit',
    'Lightning striking a high stone tower as its crown breaks apart above the clouds',
  ],
  [
    'The Star',
    'the-night-sky-bot',
    'The Night-Sky Bot',
    'A stargazer beside a pond pouring water onto the grass under seven bright stars',
  ],
  [
    'The Moon',
    'the-moon-pool',
    'The Moon Pool',
    'A winding path between two towers, a dog and wolf near the edge of a moonlit pond',
  ],
  [
    'The Sun',
    'the-sunrise-engine',
    'The Sunrise Engine',
    'A delighted child riding a white horse through giant sunflowers in golden sunlight',
  ],
  [
    'Judgement',
    'the-reboot',
    'The Reboot',
    'A chorus of people rising from sleeping places toward a trumpet sounding above the valley',
  ],
  [
    'The World',
    'the-whole-world',
    'The Whole World',
    'A dancer floating inside a leafy wreath with four animals watching at the corners',
  ],
] as const

const SUITS = [
  {
    key: 'wands',
    oracle: 'sparks',
    motif: 'flowering wooden staff',
    place: 'a hillside workshop',
  },
  {
    key: 'cups',
    oracle: 'currents',
    motif: 'silver cup filled with clear water',
    place: 'a garden beside a river',
  },
  {
    key: 'swords',
    oracle: 'breezes',
    motif: 'polished steel sword',
    place: 'a breezy mountain overlook',
  },
  {
    key: 'pentacles',
    oracle: 'cogs',
    motif: 'engraved golden coin',
    place: 'a courtyard full of green plants',
  },
] as const

const RANKS = [
  ['ace', 'Ace', 'one shining object resting in open hands'],
  ['two', 'Two', 'two matching objects balanced carefully'],
  [
    'three',
    'Three',
    'three makers collaborating on a complicated construction',
  ],
  ['four', 'Four', 'four objects placed around a resting traveler'],
  [
    'five',
    'Five',
    'five objects scattered after a storm as two travelers look for shelter',
  ],
  [
    'six',
    'Six',
    'six objects being shared between a generous giver and a grateful visitor',
  ],
  [
    'seven',
    'Seven',
    'seven objects arranged on a steep staircase leading uphill',
  ],
  [
    'eight',
    'Eight',
    'eight objects lined up beside a focused craftsperson at work',
  ],
  [
    'nine',
    'Nine',
    'nine objects displayed around a person enjoying a quiet victory',
  ],
  ['ten', 'Ten', 'ten objects carried home by a tired but determined family'],
  [
    'page',
    'Page',
    'a curious apprentice inspecting one object for the first time',
  ],
  [
    'knight',
    'Knight',
    'a traveler on horseback carrying one object across open land',
  ],
  [
    'queen',
    'Queen',
    'a thoughtful guardian seated on a carved chair holding one object',
  ],
  [
    'king',
    'King',
    'a seasoned leader seated in a broad chair holding one object',
  ],
] as const

const ORACLE_RANKS: Record<string, string> = {
  page: 'apprentice',
  knight: 'wanderer',
  queen: 'keeper',
  king: 'elder',
}

const titleCase = (value: string) =>
  `${value[0]?.toUpperCase() ?? ''}${value.slice(1)}`

export const TAROT_CATALOG: TarotCatalogCard[] = [
  ...MAJORS.map(([title, oracleId, oracleTitle, scene], ordinal) => ({
    key: `major-${String(ordinal).padStart(2, '0')}`,
    title,
    arcana: 'major' as const,
    suit: null,
    rank: String(ordinal),
    ordinal,
    oracleId,
    oracleTitle,
    scene,
  })),
  ...SUITS.flatMap((suit, suitIndex) =>
    RANKS.map(([rank, label, setting], rankIndex) => ({
      key: `${rank}-of-${suit.key}`,
      title: `${label} of ${suit.key[0]?.toUpperCase()}${suit.key.slice(1)}`,
      arcana: 'minor' as const,
      suit: suit.key,
      rank,
      ordinal: 22 + suitIndex * 14 + rankIndex,
      oracleId: `${ORACLE_RANKS[rank] ?? rank}-of-${suit.oracle}`,
      oracleTitle: `${titleCase(ORACLE_RANKS[rank] ?? label)} of ${titleCase(suit.oracle)}`,
      scene: `At ${suit.place}, ${setting}, featuring a ${suit.motif}`,
    })),
  ),
]

/**
 * SuperKate deck theme (Silas, 2026-11-29: "each picture should be her at a
 * different age"). The 22 majors walk one life from a small child on the
 * Fool to an elder on the World; each suit's Ace to King walks it again,
 * offset by suit, and no two cards share an age. Body words like "zaftig"
 * belong to the adult and elder stages only.
 */
const SUPERKATE_HAIR =
  'her hair dyed in vivid rainbow colors and styled with imagination'

export const SUPERKATE_AGES: Record<string, number> = (() => {
  const ages: Record<string, number> = {}
  const used = new Set<number>()
  const claim = (key: string, wanted: number) => {
    let age = Math.round(wanted)
    while (used.has(age)) age += 1
    used.add(age)
    ages[key] = age
  }
  const majors = TAROT_CATALOG.filter((card) => card.arcana === 'major')
  majors.forEach((card, i) =>
    claim(card.key, 4 + (i * 80) / (majors.length - 1)),
  )
  const minors = TAROT_CATALOG.filter((card) => card.arcana === 'minor')
  for (const card of minors) {
    const suit = Math.floor((card.ordinal - 22) / 14)
    const rank = (card.ordinal - 22) % 14
    claim(card.key, 6 + (rank * 72) / 13 + suit * 1.3)
  }
  return ages
})()

export function superkateFigure(card: Pick<TarotCatalogCard, 'key'>) {
  const age = SUPERKATE_AGES[card.key] ?? 40
  if (age <= 12)
    return `A ${age}-year-old girl with round cheeks and a big bright smile, ${SUPERKATE_HAIR}`
  if (age <= 19)
    return `A ${age}-year-old teenage girl, short and sturdy, with a bold expressive face, ${SUPERKATE_HAIR}`
  if (age <= 59)
    return `A short, zaftig woman of ${age} with a soft, full, curvy figure and a warm, confident face, ${SUPERKATE_HAIR}`
  return `A short, zaftig ${age}-year-old grandmother with laugh lines and a twinkling face, her rainbow-dyed hair streaked with silver and styled with imagination`
}

/**
 * Zuzu deck cast (Silas, 2026-11-30: "The zuzu deck should use the other
 * characters. It should involve the world of zuzu. Not a koala parade").
 * Every card shows one or two of the Zuzu, Koala Assassin cast, and a card
 * carries the character LoRA of whoever it shows (conductor
 * projects/comic-creator/cast-loras/zuzu-koala-assassin.yaml). Zuzu and the
 * abbess LoRAs fuse with any second LoRA, so a card that pairs either of
 * them with someone else carries none; two stackable characters share 0.75
 * of the strength each.
 */
type ZuzuCast = {
  figure: string
  lora?: { id: number; strength: number; stacks: boolean }
}

export const ZUZU_CAST = {
  zuzu: {
    figure:
      'zuzukoala, anthro koala ronin, chubby and very short with stubby legs, a small round belly and a big round head, wearing a terracotta zigzag poncho and a wide-brimmed woven straw kasa, a katana strapped across his back',
    lora: { id: 4593, strength: 1, stacks: false },
  },
  sister: {
    figure:
      'zkasister, anthro fennec fox girl about ten years old with a small fox muzzle, enormous ears and sand-colored fur, a ragged pale dress, bandaged wrists, a school satchel and a hard, watchful stare',
    lora: { id: 4583, strength: 0.8, stacks: true },
  },
  toddler: {
    figure:
      'zkatoddler, anthro fennec fox toddler with a tiny fox muzzle, enormous ears and sand-colored fur, a ragged checked tunic, big curious eyes and one bandaged paw',
    lora: { id: 4588, strength: 0.8, stacks: true },
  },
  siblings: {
    figure:
      'zkasister, zkatoddler, two anthro fennec fox siblings side by side, a tall girl about ten years old in a ragged pale dress holding the paw of her much smaller toddler brother in a checked tunic, both with fox muzzles, enormous ears and sand-colored fur',
  },
  coyote: {
    figure:
      'zkacoyote, anthro coyote with a long canine muzzle, pointed ears and grey-tan fur, thin and one-eyed with an eyepatch over his right eye, a battered brown hat, a tattered olive riding coat, a revolver on his right hip and a bandaged stump for a right hand',
    lora: { id: 4578, strength: 0.8, stacks: true },
  },
  abbess: {
    figure:
      'zkaabbess, anthro otter, an elderly otter nun with whiskers, a flat round otter face and brown fur, a black habit and a white wimple',
    lora: { id: 4595, strength: 0.8, stacks: false },
  },
  nun: {
    figure:
      'An anthro otter nun with whiskers, a round otter face, sleek brown fur, bright eyes, a black habit and a white wimple',
  },
  crocodile: {
    figure:
      'A huge old crocodile with craggy, dusty armored scales and knowing golden eyes',
  },
  lizard: {
    figure:
      'A young sand-colored desert monitor lizard with bright curious eyes and a long striped tail',
  },
  family: {
    figure:
      'A chubby anthro koala ronin in a terracotta zigzag poncho and straw kasa, walking with two anthro fennec fox children, a girl in a ragged pale dress and a toddler in a checked tunic',
  },
} satisfies Record<string, ZuzuCast>

export type ZuzuCastKey = keyof typeof ZUZU_CAST

/** Who each card shows. Zuzu leads the Swords; the siblings carry the Cups. */
export const ZUZU_CARD_CAST: Record<string, ZuzuCastKey> = {
  'major-00': 'toddler',
  'major-01': 'coyote',
  'major-02': 'sister',
  'major-03': 'abbess',
  'major-04': 'crocodile',
  'major-05': 'nun',
  'major-06': 'siblings',
  'major-07': 'siblings',
  'major-08': 'toddler',
  'major-09': 'zuzu',
  'major-10': 'coyote',
  'major-11': 'zuzu',
  'major-12': 'lizard',
  'major-13': 'zuzu',
  'major-14': 'nun',
  'major-15': 'coyote',
  'major-16': 'zuzu',
  'major-17': 'sister',
  'major-18': 'crocodile',
  'major-19': 'toddler',
  'major-20': 'abbess',
  'major-21': 'family',
  'ace-of-wands': 'toddler',
  'two-of-wands': 'sister',
  'three-of-wands': 'coyote',
  'four-of-wands': 'nun',
  'five-of-wands': 'coyote',
  'six-of-wands': 'zuzu',
  'seven-of-wands': 'sister',
  'eight-of-wands': 'lizard',
  'nine-of-wands': 'coyote',
  'ten-of-wands': 'zuzu',
  'page-of-wands': 'toddler',
  'knight-of-wands': 'coyote',
  'queen-of-wands': 'sister',
  'king-of-wands': 'crocodile',
  'ace-of-cups': 'toddler',
  'two-of-cups': 'siblings',
  'three-of-cups': 'nun',
  'four-of-cups': 'sister',
  'five-of-cups': 'sister',
  'six-of-cups': 'siblings',
  'seven-of-cups': 'toddler',
  'eight-of-cups': 'sister',
  'nine-of-cups': 'toddler',
  'ten-of-cups': 'siblings',
  'page-of-cups': 'toddler',
  'knight-of-cups': 'sister',
  'queen-of-cups': 'abbess',
  'king-of-cups': 'coyote',
  'ace-of-swords': 'zuzu',
  'two-of-swords': 'zuzu',
  'three-of-swords': 'coyote',
  'four-of-swords': 'zuzu',
  'five-of-swords': 'coyote',
  'six-of-swords': 'zuzu',
  'seven-of-swords': 'coyote',
  'eight-of-swords': 'coyote',
  'nine-of-swords': 'zuzu',
  'ten-of-swords': 'coyote',
  'page-of-swords': 'sister',
  'knight-of-swords': 'coyote',
  'queen-of-swords': 'abbess',
  'king-of-swords': 'zuzu',
  'ace-of-pentacles': 'nun',
  'two-of-pentacles': 'toddler',
  'three-of-pentacles': 'nun',
  'four-of-pentacles': 'crocodile',
  'five-of-pentacles': 'siblings',
  'six-of-pentacles': 'abbess',
  'seven-of-pentacles': 'nun',
  'eight-of-pentacles': 'coyote',
  'nine-of-pentacles': 'abbess',
  'ten-of-pentacles': 'nun',
  'page-of-pentacles': 'sister',
  'knight-of-pentacles': 'zuzu',
  'queen-of-pentacles': 'abbess',
  'king-of-pentacles': 'crocodile',
}

/** The LoRAs each cast entry stands for (the siblings are two characters). */
const ZUZU_CAST_LORAS: Record<ZuzuCastKey, ZuzuCastKey[]> = {
  zuzu: ['zuzu'],
  sister: ['sister'],
  toddler: ['toddler'],
  siblings: ['sister', 'toddler'],
  coyote: ['coyote'],
  abbess: ['abbess'],
  nun: [],
  crocodile: [],
  lizard: [],
  family: [],
}

export function zuzuCardFigure(card: Pick<TarotCatalogCard, 'key'>) {
  return ZUZU_CAST[ZUZU_CARD_CAST[card.key] ?? 'zuzu'].figure
}

export function zuzuCardLoras(card: Pick<TarotCatalogCard, 'key'>) {
  const members = ZUZU_CAST_LORAS[ZUZU_CARD_CAST[card.key] ?? 'zuzu']
  const loras = members.flatMap((key) => {
    const entry: ZuzuCast = ZUZU_CAST[key]
    return entry.lora ? [entry.lora] : []
  })
  if (loras.length > 1 && loras.some((lora) => !lora.stacks)) return ''
  const scale = loras.length > 1 ? 0.75 : 1
  return loras
    .map((lora) => `#${lora.id}:${Number((lora.strength * scale).toFixed(2))}`)
    .join('\n')
}

export const TAROT_DECK_SEEDS: TarotDeckSeed[] = [
  {
    slug: 'superkate',
    title: 'SuperKate Tarot',
    description:
      'A one-of-a-kind private gift deck of color, care, courage and transformation.',
    styleBible:
      'Expressive grown-up fantasy illustration, vivid rainbow hair color and salon artistry, richly textured pigments, confident characters with individual faces and silhouettes, generous warmth and playful symbolism. Each card is its own complete scene. Compose for a vertical tarot card, with important faces and objects away from the trim edge. SuperKate is the inspiration for the deck, not an assumed photographic likeness.',
    defaultEngine: 'krea2',
    defaultCheckpoint: null,
    defaultLoras: '',
    backPrompt:
      'Intricate symmetrical braids of rainbow-colored hair ribbons, iridescent combs, stars and curling leaves surrounding a central luminous jewel, deep plum background, elegant ornamental symmetry, vertical composition',
    subject:
      'An expressive fantasy character with an imaginative hairstyle and beautifully dyed rainbow colors',
    figure:
      'A short, zaftig grown woman with a soft, full, curvy figure, wide hips, a confident grown-up face and warm laugh lines, her hair dyed in vivid rainbow colors and styled with imagination',
    world:
      'Warm fantasy illustration of one life told across the deck, vivid rainbow hair color, salon artistry and richly textured pigments',
    figureFor: (card) => superkateFigure(card),
    isPublic: false,
  },
  {
    slug: 'kind-robots',
    title: 'Kind Robots Tarot',
    description:
      'The recovered Kind Oracle, with 78 cards and a free authored reading engine.',
    styleBible:
      'Luminous friendly robots and mechanical creatures in expressive storybook landscapes, tactile metal and recycled materials, kindness and ingenuity rendered as physical actions. Bright western animation aesthetic for curious adults, emotionally readable poses, vertical card compositions. Preserve the existing Kind Oracle card names and oracleId mapping for the free reading engine.',
    defaultEngine: 'krea2',
    defaultCheckpoint: null,
    defaultLoras: '',
    backPrompt:
      'A perfectly symmetric botanical gearwork mandala with small fireflies, teal enamel and gold brass details, dark midnight-blue background, vertical composition',
    subject: 'A unique kindhearted robot with visible articulated mechanisms',
    figure: 'A unique kindhearted robot with visible articulated mechanisms',
    world:
      'A gentle storybook landscape of tactile metal and recycled materials, kindness shown through physical actions',
    isPublic: true,
  },
  {
    slug: 'zuzu',
    title: 'Zuzu Tarot',
    description:
      'A supernatural, anthropomorphic Zuzu-universe journey through a strange western frontier.',
    styleBible:
      'Weird western fairy-tale world with expressive anthropomorphic animal characters, dusty frontier towns, ruins, dramatic cinematic light, worn cloth, intricate physical props and uncanny mysticism. Every character is clearly animal-headed and humanlike in pose. Distinct personalities in vivid western animation, vertical card compositions.',
    defaultEngine: 'krea2',
    defaultCheckpoint: null,
    defaultLoras: '',
    backPrompt:
      'Symmetrical weathered copper filigree around a woven straw kasa hat crossed with a single katana, desert wildflowers, small bones and an amber sun, deep indigo background, vertical composition',
    subject:
      'An expressive anthropomorphic frontier animal wearing practical weathered clothing',
    figure:
      'zuzukoala, Zuzu the wandering koala ronin, chubby and very short with stubby legs, a small round belly and a big round head, wearing a terracotta zigzag poncho and a wide-brimmed woven straw kasa, one katana at his side',
    world:
      'A weird-west samurai frontier town, false-front saloons beside paper-screen tea houses, adobe missions, mesas and dry creek beds under a low gold sun',
    figureFor: (card) => zuzuCardFigure(card),
    lorasFor: (card) => zuzuCardLoras(card),
    isPublic: false,
  },
]

/**
 * Staging shared by every face. The first style samples (2026-11-28) filled
 * Kind Robots and Zuzu backgrounds with crowds, because the old recipe ended
 * on the deck's plural style lead ("friendly robots and mechanical
 * creatures", "animal characters, dusty frontier towns").
 */
const SCENE_STAGING =
  'Only the figures named in this scene appear, with calm open space around them.'

function seedScenePrompt(deck: TarotDeckSeed, card: TarotCatalogCard) {
  return `${deck.figureFor?.(card) ?? deck.figure}. ${card.scene}. ${deck.world}. ${SCENE_STAGING}`
}

/**
 * The Zuzu cast as kind_robots#6193 shipped it (2026-11-30), before the
 * anthro wording: names in the prompt drew lettering, and the coyote and the
 * abbess came out human.
 */
const ZUZU_FIGURES_2026_11_30: Record<string, string> = {
  zuzu: 'zuzukoala, Zuzu the wandering koala ronin, chubby and very short with stubby legs, a small round belly and a big round head, wearing a terracotta zigzag poncho and a wide-brimmed woven straw kasa, a katana strapped across his back',
  sister:
    'zkasister, Ling, a ten-year-old fennec fox girl with enormous ears and sand-colored fur, a ragged pale dress, bandaged wrists, a school satchel and a hard, watchful stare',
  toddler:
    'zkatoddler, Bao, a little fennec fox toddler with enormous ears and sand-colored fur, a ragged checked tunic, big curious eyes and one bandaged paw',
  siblings:
    'zkasister, zkatoddler, Ling, a ten-year-old fennec fox girl in a ragged pale dress, holding the paw of her little brother Bao, a fennec fox toddler in a checked tunic, both with enormous ears and sand-colored fur',
  coyote:
    'zkacoyote, a thin one-eyed coyote gunslinger with an eyepatch over his right eye, a battered brown hat, a tattered olive riding coat, a revolver on his right hip and a bandaged stump for a right hand',
  abbess:
    'zkaabbess, the abbess, an elderly otter nun with a flat round face, brown fur, a black habit and a white wimple',
  nun: 'A young otter nun with sleek brown fur, bright eyes, a black habit and a white wimple',
  crocodile:
    'A huge old crocodile with craggy, dusty armored scales and knowing golden eyes',
  lizard:
    'A young sand-colored desert monitor lizard with bright curious eyes and a long striped tail',
  family:
    'Zuzu the koala ronin in his terracotta zigzag poncho and straw kasa, walking with two fennec fox children, Ling in a ragged pale dress and little Bao in a checked tunic',
}
const ZUZU_WORLD_2026_11_30 =
  'The weird-west samurai frontier around the town of Hollow Bell, false-front saloons beside paper-screen tea houses, adobe missions, mesas and dry creek beds under a low gold sun'

/** SuperKate's world line before the ages theme (it said "grown-up"). */
const WORLDS_2026_11_28: Record<string, string> = {
  zuzu: 'A weird western fairy-tale frontier of open dusty plains and distant ruins under dramatic cinematic light',
  superkate:
    'Grown-up fantasy illustration with vivid rainbow hair color, salon artistry and richly textured pigments',
}

/** SuperKate's single figure from kind_robots#6136, before the ages theme. */
const FIGURES_2026_11_29: Record<string, string> = {
  zuzu: 'zuzukoala, Zuzu the wandering koala ronin, chubby and very short with stubby legs, a small round belly and a big round head, wearing a terracotta zigzag poncho and a wide-brimmed woven straw kasa, one katana at his side',
  superkate:
    'A short, zaftig grown woman with a soft, full, curvy figure, wide hips, a confident grown-up face and warm laugh lines, her hair dyed in vivid rainbow colors and styled with imagination',
}

/** The figure lines the 2026-11-28 one-cast recipe shipped with (kind_robots#6069). */
const FIGURES_2026_11_28: Record<string, string> = {
  superkate:
    'An expressive adult fantasy character with an imaginative hairstyle and beautifully dyed rainbow colors',
  'kind-robots':
    'A unique kindhearted robot with visible articulated mechanisms',
  zuzu: 'An expressive anthropomorphic frontier animal wearing practical weathered clothing',
}

/**
 * SuperKate's figure from kind_robots#6111 (2026-11-28 evening). Its short
 * figure plus "round cheeks" read as a child on some samples, so the current
 * figure says "grown woman" instead.
 */
const FIGURES_2026_11_28_EVENING: Record<string, string> = {
  superkate:
    'A short, zaftig adult woman with a soft, full, curvy figure, wide hips, round cheeks and a warm expressive face, her hair dyed in vivid rainbow colors and styled with imagination',
}

/** Recipes earlier seeds wrote, oldest first; matching rows count as untouched. */
const PRIOR_SEED_RECIPES: ((
  deck: TarotDeckSeed,
  card: TarotCatalogCard,
) => string)[] = [
  // 2026-11-20 seed.
  (deck, card) =>
    `${deck.subject}. ${card.scene}. ${deck.styleBible.split('.')[0]}. Portrait 2:3 composition, strong readable silhouette and cinematic lighting.`,
  // 2026-11-27 production bootstrap (the first style samples).
  (deck, card) =>
    `${deck.subject}. ${card.scene}. ${deck.styleBible.split('.')[0]}.`,
  // 2026-11-28 one-cast recipe, before SuperKate's shape and Zuzu's cast LoRA.
  (deck, card) =>
    `${FIGURES_2026_11_28[deck.slug] ?? deck.figure}. ${card.scene}. ${WORLDS_2026_11_28[deck.slug] ?? deck.world}. ${SCENE_STAGING}`,
  // 2026-11-28 evening (kind_robots#6111), before SuperKate's grown-woman wording.
  (deck, card) =>
    `${FIGURES_2026_11_28_EVENING[deck.slug] ?? deck.figure}. ${card.scene}. ${WORLDS_2026_11_28[deck.slug] ?? deck.world}. ${SCENE_STAGING}`,
  // 2026-11-29 (kind_robots#6136), one grown-woman figure before the ages theme.
  (deck, card) =>
    `${FIGURES_2026_11_29[deck.slug] ?? deck.figureFor?.(card) ?? deck.figure}. ${card.scene}. ${WORLDS_2026_11_28[deck.slug] ?? deck.world}. ${SCENE_STAGING}`,
  // 2026-11-30 (kind_robots#6193), the Zuzu cast before the anthro wording.
  (deck, card) =>
    deck.slug === 'zuzu'
      ? `${ZUZU_FIGURES_2026_11_30[ZUZU_CARD_CAST[card.key] ?? 'zuzu']}. ${card.scene}. ${ZUZU_WORLD_2026_11_30}. ${SCENE_STAGING}`
      : '',
]

function findSeed(deckSlug: string, cardKey: string) {
  const deck = TAROT_DECK_SEEDS.find((entry) => entry.slug === deckSlug)
  const card = TAROT_CATALOG.find((entry) => entry.key === cardKey)
  return deck && card ? { deck, card } : null
}

/** Every prompt an earlier seed wrote for this card, so untouched rows can be upgraded. */
export function priorSeedPrompts(deckSlug: string, cardKey: string) {
  const found = findSeed(deckSlug, cardKey)
  if (!found) return []
  return PRIOR_SEED_RECIPES.map((recipe) => recipe(found.deck, found.card))
}

/** The prompt the 2026-11-20 seed wrote (the oldest prior seed). */
export function legacySeedPrompt(deckSlug: string, cardKey: string) {
  return priorSeedPrompts(deckSlug, cardKey)[0] ?? null
}

/** The current seed recipe for a catalog card, or null for an unknown deck/card. */
export function currentSeedPrompt(deckSlug: string, cardKey: string) {
  const found = findSeed(deckSlug, cardKey)
  return found ? seedScenePrompt(found.deck, found.card) : null
}

/** The current seeded LoRA lines for a catalog card ('' when the deck has none). */
export function currentSeedLoras(deckSlug: string, cardKey: string) {
  const found = findSeed(deckSlug, cardKey)
  return found?.deck.lorasFor?.(found.card) ?? ''
}

/** The card's scene recipe: its edited prompt, or the current seed if untouched. */
export function cardScenePrompt(
  deckSlug: string,
  card: { key: string; prompt: string },
) {
  const prompt = card.prompt.trim()
  const current = currentSeedPrompt(deckSlug, card.key)
  if (
    current &&
    (!prompt || priorSeedPrompts(deckSlug, card.key).includes(prompt))
  ) {
    return current
  }
  return prompt
}

export type TarotDesignPreset = {
  key: string
  title: string
  stylePrompt: string
  backMedium: string
}

export const TAROT_DESIGN_PRESETS: TarotDesignPreset[] = [
  {
    key: 'gilded-nouveau',
    title: 'Gilded Art Nouveau',
    stylePrompt:
      'Art nouveau illustration with flowing gold linework, ornamental vines and halos, rich jewel-toned inks on warm cream paper, soft gilded highlights.',
    backMedium:
      'rendered as gold leaf art nouveau metalwork with flowing vine borders',
  },
  {
    key: 'storybook-watercolor',
    title: 'Storybook Watercolor',
    stylePrompt:
      'Loose watercolor and ink storybook painting on textured cotton paper, gentle color washes, delicate pen linework, airy morning light.',
    backMedium:
      'painted in soft watercolor washes and fine ink lines on textured cotton paper',
  },
  {
    key: 'neon-cosmos',
    title: 'Neon Cosmos',
    stylePrompt:
      'Luminous neon illustration beneath a deep violet starfield, glowing magenta and cyan rim light, iridescent haze, crisp airbrushed shading.',
    backMedium:
      'glowing in neon magenta and cyan light lines over a deep violet starfield',
  },
  {
    key: 'woodcut-classic',
    title: 'Classic Woodcut',
    stylePrompt:
      'Hand-carved woodcut print with bold black linework, flat hand-tinted color in ochre, crimson and indigo, visible paper grain, antique engraving style.',
    backMedium:
      'carved as a bold black woodcut print hand-tinted in ochre, crimson and indigo',
  },
  {
    key: 'stained-glass',
    title: 'Stained Glass',
    stylePrompt:
      'Radiant stained glass window with thick leaded outlines, saturated translucent color panes, sunlight glowing through ruby, cobalt and amber glass.',
    backMedium:
      'built from leaded stained glass panes in ruby, cobalt and amber with sunlight glowing through',
  },
]

export const TAROT_DESIGN_ENGINES = [
  'krea2',
  'comfy',
  'flux',
  'flux2',
  'zimage',
] as const

/** One major, one more major, one pip and one court: a fair style preview. */
export const TAROT_SAMPLE_CARD_KEYS = [
  'major-00',
  'major-17',
  'ace-of-cups',
  'queen-of-swords',
] as const

export const TAROT_ART_WIDTH = 832
export const TAROT_ART_HEIGHT = 1248

export function designBackPrompt(deckBackPrompt: string, backMedium: string) {
  const motif =
    deckBackPrompt.trim().replace(/[.\s]+$/, '') ||
    'A perfectly symmetrical ornamental emblem with stars, leaves and a central jewel'
  return `${motif}, ${backMedium}.`
}

export function seedTarotDesigns(deckSlug: string) {
  const deck = TAROT_DECK_SEEDS.find((entry) => entry.slug === deckSlug)
  return TAROT_DESIGN_PRESETS.map((preset) => ({
    key: preset.key,
    title: preset.title,
    stylePrompt: preset.stylePrompt,
    backPrompt: designBackPrompt(deck?.backPrompt ?? '', preset.backMedium),
    engine: deck?.defaultEngine ?? 'krea2',
    checkpoint: null,
    loras: '',
    status: 'EXPLORING',
    notes: '',
  }))
}

export function composeFacePrompt(scene: string, stylePrompt: string) {
  const base = scene.trim().replace(/\s+$/, '')
  const style = stylePrompt.trim()
  return [
    base,
    style,
    'Tall vertical framing with the figure centered and generous margins.',
  ]
    .filter(Boolean)
    .join(' ')
}

export function tarotArtRequestKey(artId: number) {
  return `tarot-art:${artId}`
}

export type TarotLoraLine =
  { name: string; strength: number } | { resourceId: number; strength: number }

/**
 * One LoRA per line, the format the editors use: "name", "name:0.8", or a
 * Kind Robots LoRA Resource by id as "#4593" / "#4593:0.8" (the Zuzu cast
 * LoRAs are registered that way; enqueue resolves either form).
 */
export function parseLoraLines(value: string): TarotLoraLine[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line): TarotLoraLine | null => {
      const match = /^(.*?)(?::\s*(-?\d+(?:\.\d+)?))?$/.exec(line)
      const name = (match?.[1] ?? line).trim()
      const strength = match?.[2] ? Number(match[2]) : 1
      if (!name) return null
      const id = /^#(\d+)$/.exec(name)?.[1]
      if (id) return { resourceId: Number(id), strength }
      return { name, strength }
    })
    .filter((entry): entry is TarotLoraLine => entry !== null)
}

export function seedTarotCards(deckSlug: string) {
  const deck = TAROT_DECK_SEEDS.find((entry) => entry.slug === deckSlug)
  return TAROT_CATALOG.map((card) => ({
    key: card.key,
    title: deckSlug === 'kind-robots' ? card.oracleTitle : card.title,
    arcana: card.arcana,
    suit: card.suit,
    rank: card.rank,
    ordinal: card.ordinal,
    oracleId: card.oracleId,
    prompt: deck ? seedScenePrompt(deck, card) : '',
    checkpoint: deck?.defaultCheckpoint ?? null,
    loras: deck?.lorasFor?.(card) ?? '',
    status: 'DRAFT',
    upright: '',
    reversed: '',
    notes: '',
  }))
}

export type TarotFilters = {
  arcana?: string
  suit?: string
  rank?: string
  checkpoint?: string
  status?: string
  query?: string
}

export function filterTarotCards<
  T extends {
    key: string
    title: string
    arcana: string
    suit: string | null
    rank: string
    checkpoint: string | null
    status: string
  },
>(cards: readonly T[], filters: TarotFilters): T[] {
  const query = filters.query?.toLocaleLowerCase().trim() ?? ''
  return cards.filter((card) => {
    if (
      filters.arcana &&
      filters.arcana !== 'all' &&
      card.arcana !== filters.arcana
    )
      return false
    if (filters.suit && filters.suit !== 'all' && card.suit !== filters.suit)
      return false
    if (filters.rank && filters.rank !== 'all' && card.rank !== filters.rank)
      return false
    if (
      filters.checkpoint &&
      filters.checkpoint !== 'all' &&
      (card.checkpoint ?? 'default') !== filters.checkpoint
    )
      return false
    if (
      filters.status &&
      filters.status !== 'all' &&
      card.status !== filters.status
    )
      return false
    return (
      !query || `${card.title} ${card.key}`.toLocaleLowerCase().includes(query)
    )
  })
}
