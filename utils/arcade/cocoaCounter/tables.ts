// /utils/arcade/cocoaCounter/tables.ts
//
// Cocoa Counter depth pass (conductor kr-arcade/t-122, t-123): the cafe tour as data. Pours
// (tap / hold / hold-and-B), drinks, counter features, patrons, venues with their shifts, rush-hour
// regulars and bonus rounds, the Cafe Fund shop, the Endless Shift unlock ladder and the rush steps
// that keep climbing after the old round-12 plateau. Later slices add rows here (venues 3-6, counter
// features, the rest of the roster) rather than branches in the game.

/** How an order is poured: tap A, hold A, or hold A and press B. Each venue's menu names the drinks. */
export type Topping = 'plain' | 'marshmallow' | 'swirl'

export type DrinkId =
  | 'cocoa'
  | 'marshmallow'
  | 'peppermint'
  | 'berry'
  | 'mango'
  | 'milk'
  | 'stardust'
  | 'tea'

/** A counter's surface: how a mug travels along it. */
export type CounterFeatureId =
  | 'polished'
  | 'boardwalk'
  | 'gravity'
  | 'beltFast'
  | 'beltSlow'
  | 'turntable'
  | 'bumper'

export type PatronId =
  | 'thirsty'
  | 'toddler'
  | 'trio'
  | 'surfer'
  | 'seagull'
  | 'vip'
  | 'golem'
  | 'crab'
  | 'blob'
  | 'teleporter'
  | 'gear'
  | 'cuckoo'
  | 'critic'
  | 'mothership'
  | 'clock'
  | 'bear'
  | 'raccoon'
  | 'picnic'
  | 'rainbow'

export type VenueId =
  'snowdrop' | 'seaside' | 'moonbase' | 'clocktower' | 'campfire' | 'rainbow'
export type BossId =
  'golem' | 'crab' | 'mothership' | 'clock' | 'picnic' | 'rainbow'
export type BonusId = 'mixup' | 'coconuts' | 'stack' | 'leaves' | 'toast'

export type UpgradeId = 'pour' | 'mop' | 'sticky' | 'cozy' | 'card'

export type ToppingDef = {
  id: Topping
  /** The Snowdrop drink this pour makes (the guide's name for it). */
  name: string
  /** How to pour it. */
  pour: string
  /** The order bubble's colour-coded rim at the Snowdrop Cafe. */
  rim: string
  /** Cozy meter filled by serving this order right. */
  cozy: number
  /** Points for serving this order right, before the Rush combo. */
  points: number
}

export const TOPPINGS: Record<Topping, ToppingDef> = {
  plain: {
    id: 'plain',
    name: 'COCOA',
    pour: 'TAP A',
    rim: '#b45309',
    cozy: 6,
    points: 50,
  },
  marshmallow: {
    id: 'marshmallow',
    name: 'MARSHMALLOW COCOA',
    pour: 'HOLD A',
    rim: '#f472b6',
    cozy: 9,
    points: 80,
  },
  swirl: {
    id: 'swirl',
    name: 'PEPPERMINT SWIRL',
    pour: 'HOLD A + PRESS B',
    rim: '#2dd4bf',
    cozy: 9,
    points: 80,
  },
}

export const TOPPING_ORDER: readonly Topping[] = [
  'plain',
  'marshmallow',
  'swirl',
]

export type DrinkDef = {
  id: DrinkId
  name: string
  /** The order bubble's colour-coded rim. */
  rim: string
}

export const DRINKS: Record<DrinkId, DrinkDef> = {
  cocoa: { id: 'cocoa', name: 'COCOA', rim: '#b45309' },
  marshmallow: {
    id: 'marshmallow',
    name: 'MARSHMALLOW COCOA',
    rim: '#f472b6',
  },
  peppermint: { id: 'peppermint', name: 'PEPPERMINT SWIRL', rim: '#2dd4bf' },
  berry: { id: 'berry', name: 'BERRY SMOOTHIE', rim: '#c026d3' },
  mango: { id: 'mango', name: 'MANGO SMOOTHIE', rim: '#f59e0b' },
  milk: { id: 'milk', name: 'MOON MILK', rim: '#dbeafe' },
  stardust: { id: 'stardust', name: 'STARDUST SHAKE', rim: '#c084fc' },
  tea: { id: 'tea', name: 'TEA', rim: '#84cc16' },
}

export type CounterFeature = {
  id: CounterFeatureId
  name: string
  /** Full-mug slide speed, times the cafe's base. */
  mugSpeed: number
  /** Empty and handed-back mug speed, times the round's curve. */
  emptySpeed: number
  /** How much speed a full mug loses per pixel it slides (0 for a polished counter). */
  friction: number
}

export const COUNTER_FEATURES: Record<CounterFeatureId, CounterFeature> = {
  polished: {
    id: 'polished',
    name: 'POLISHED COUNTER',
    mugSpeed: 1,
    emptySpeed: 1,
    friction: 0,
  },
  boardwalk: {
    id: 'boardwalk',
    name: 'BOARDWALK COUNTER',
    mugSpeed: 1.05,
    emptySpeed: 1,
    friction: 1 / 380,
  },
  gravity: {
    id: 'gravity',
    name: 'LOW GRAVITY',
    mugSpeed: 0.88,
    emptySpeed: 0.85,
    friction: 0,
  },
  beltFast: {
    id: 'beltFast',
    name: 'FAST BELT',
    mugSpeed: 1.28,
    emptySpeed: 1.2,
    friction: 0,
  },
  beltSlow: {
    id: 'beltSlow',
    name: 'SLOW BELT',
    mugSpeed: 0.76,
    emptySpeed: 0.8,
    friction: 0,
  },
  bumper: {
    id: 'bumper',
    name: 'LOG BUMPERS',
    mugSpeed: 1,
    emptySpeed: 0.9,
    friction: 0,
  },
  turntable: {
    id: 'turntable',
    name: 'TURNTABLE',
    mugSpeed: 1,
    emptySpeed: 1,
    friction: 0,
  },
}

/** A full mug must still be going this fast (times its counter's start) to clear a boardwalk gap. */
export const GAP_SPEED = 0.72
/** No mug slows below this share of its start speed. */
export const MIN_MUG_SPEED = 0.3

export type CounterDef = {
  feature: CounterFeatureId
  /** A gap in the boardwalk: full mugs that reach it too slowly sink into the sand. */
  gap?: { x: number; w: number }
}

export type PatronDef = {
  id: PatronId
  name: string
  /** A one-word name for the regular's card. */
  short: string
  /** What the player sees first (the guide's tell). */
  tell: string
  /** What it asks of the player. */
  answer: string
  /** Shuffle speed, times the round's curve. */
  walk: number
  /** How far a caught mug pushes it back, times the round's curve. */
  push: number
  drinkTicks: number
  tipChance: number
  tipPoints: number
  /** Coins a tip pays into the Cafe Fund. */
  tipCoins: number
  /** Walks off with a tip it reaches before the mug-bot does (the tip-stealing hook). */
  stealsTips: boolean
  /** How likely it is to be picked from a shift's pool. */
  weight: number
  /** Robots that walk in together, close behind each other. */
  group: number
  /** Drawn small (the toddler-bot). */
  small: boolean
  /** Mugs it always comes back for after the first. */
  refills: number
  /** Rides in fast on a wave before it starts to shuffle. */
  surfs: boolean
  /** Not a counter patron: it swoops over the counters (the seagull-bot). */
  flies: boolean
  /** Gold bubble, always a topped drink, fills a quarter of the Cozy meter. */
  vip: boolean
  /** A rush-hour regular, run by its boss table. */
  boss: boolean
}

const PATRON_BASE = {
  walk: 1,
  push: 1,
  drinkTicks: 70,
  tipChance: 0.22,
  tipPoints: 250,
  tipCoins: 1,
  stealsTips: false,
  weight: 1,
  group: 1,
  small: false,
  refills: 0,
  surfs: false,
  flies: false,
  vip: false,
  boss: false,
} as const

export const PATRONS: Record<PatronId, PatronDef> = {
  thirsty: {
    ...PATRON_BASE,
    id: 'thirsty',
    name: 'THIRSTY ROBOT',
    short: 'THIRSTY',
    tell: 'SHUFFLES UP THE COUNTER, BUBBLE FIRST',
    answer: 'STEADY POURS OF WHAT THE BUBBLE SAYS',
    weight: 3,
  },
  toddler: {
    ...PATRON_BASE,
    id: 'toddler',
    name: 'TODDLER-BOT',
    short: 'TODDLER',
    tell: 'SMALL AND QUICK; A MUG BARELY SLOWS IT',
    answer: 'TWO QUICK MUGS: IT ALWAYS WANTS SECONDS',
    walk: 1.5,
    push: 0.5,
    drinkTicks: 45,
    tipChance: 0.15,
    weight: 2,
    small: true,
    refills: 1,
  },
  trio: {
    ...PATRON_BASE,
    id: 'trio',
    name: 'THE TRIO',
    short: 'TRIO',
    tell: 'THREE FRIENDS WALKING CLOSE TOGETHER',
    answer: 'THREE POURS IN A ROW DOWN ONE COUNTER',
    tipChance: 0.18,
    group: 3,
  },
  surfer: {
    ...PATRON_BASE,
    id: 'surfer',
    name: 'SURFER-BOT',
    short: 'SURFER',
    tell: 'RIDES IN FAST ON A WAVE, THEN SLOWS',
    answer: 'POUR EARLY, FOR WHERE THE WAVE STOPS',
    weight: 2,
    tipChance: 0.25,
    surfs: true,
  },
  seagull: {
    ...PATRON_BASE,
    id: 'seagull',
    name: 'SEAGULL-BOT',
    short: 'SEAGULL',
    tell: 'ITS SHADOW CROSSES A COUNTER, THEN IT SWOOPS',
    answer: 'POUR AFTER THE SWOOP, NOT INTO IT',
    tipChance: 0.5,
    tipPoints: 150,
    flies: true,
  },
  vip: {
    ...PATRON_BASE,
    id: 'vip',
    name: 'VIP',
    short: 'VIP',
    tell: 'A GOLD ORDER BUBBLE, ALWAYS A FANCY DRINK',
    answer: 'HOLD TO TOP IT: A PERFECT SERVE IS A QUARTER METER',
    tipChance: 0.6,
    tipPoints: 500,
    tipCoins: 2,
    vip: true,
  },
  golem: {
    ...PATRON_BASE,
    id: 'golem',
    name: 'THE SNOW GOLEM REGULAR',
    short: 'GOLEM',
    tell: 'FILLS A COUNTER; HIS ARM WINDS UP TO LOB A SNOWBALL',
    answer: 'KEEP POURING WHAT HE ASKS; DODGE THE SNOWBALLS',
    tipChance: 0.01,
    boss: true,
  },
  crab: {
    ...PATRON_BASE,
    id: 'crab',
    name: 'CAPTAIN CRAB',
    short: 'CRAB',
    tell: 'CLICK-CLACK: HE SIDESTEPS TO ANOTHER COUNTER',
    answer: 'THREE BERRY SMOOTHIES WHILE HE STAYS ON ONE ROW',
    tipChance: 0.01,
    boss: true,
  },
  blob: {
    ...PATRON_BASE,
    id: 'blob',
    name: 'BLOB ALIEN',
    short: 'BLOB',
    tell: 'JIGGLES BEFORE DIVIDING',
    answer: 'SERVE BOTH SMALL BLOBS',
    push: 0.35,
    walk: 0.8,
  },
  teleporter: {
    ...PATRON_BASE,
    id: 'teleporter',
    name: 'TELEPORTER-BOT',
    short: 'BLINK',
    tell: 'SPARKLES BEFORE BLINKING',
    answer: 'SERVE BEFORE THE FLASH',
    walk: 0.75,
  },
  gear: {
    ...PATRON_BASE,
    id: 'gear',
    name: 'GRUMPY GEAR',
    short: 'GEAR',
    tell: 'ONLY ORDERS TEA IN THE TEA ROOM',
    answer: 'READ THE GREEN BUBBLE',
    walk: 0.85,
  },
  cuckoo: {
    ...PATRON_BASE,
    id: 'cuckoo',
    name: 'CUCKOO-BOT',
    short: 'CUCKOO',
    tell: 'THE CLOCK CHIMES EVERY 15 SECONDS',
    answer: 'CATCH THE EXTRA EMPTY',
    walk: 0.65,
  },
  critic: {
    ...PATRON_BASE,
    id: 'critic',
    name: 'CRITIC-BOT',
    short: 'CRITIC',
    tell: 'THE REVIEWER WATCHES EVERY POUR',
    answer: 'WRONG DRINKS DRAIN COZY',
    tipChance: 0.45,
  },
  mothership: {
    ...PATRON_BASE,
    id: 'mothership',
    name: 'THE MOTHERSHIP PATRON',
    short: 'SAUCER',
    tell: 'A BEAM WARNS BEFORE PATRONS DROP',
    answer: 'SERVE THE BEAMED GUESTS',
    boss: true,
  },
  bear: {
    ...PATRON_BASE,
    id: 'bear',
    name: 'SLEEPY BEAR-BOT',
    short: 'BEAR',
    tell: 'SLOW SHUFFLE AND A YAWN',
    answer: 'POUR TWICE AND COLLECT THE BIG TIP',
    walk: 0.5,
    push: 0.35,
    drinkTicks: 100,
    tipChance: 0.9,
    tipPoints: 650,
    tipCoins: 3,
  },
  raccoon: {
    ...PATRON_BASE,
    id: 'raccoon',
    name: 'RACCOON-BOT',
    short: 'RACCOON',
    tell: 'A GLINT FROM ITS MASK',
    answer: 'PICK UP TIPS BEFORE IT GETS THERE',
    walk: 1.1,
    stealsTips: true,
  },
  picnic: {
    ...PATRON_BASE,
    id: 'picnic',
    name: 'THE BIG BEAR PICNIC',
    short: 'PICNIC',
    tell: 'A FAMILY OF BEARS WITH A GROWING ORDER LIST',
    answer: 'READ EVERY NEW ORDER',
    boss: true,
  },
  rainbow: {
    ...PATRON_BASE,
    id: 'rainbow',
    name: 'THE RAINBOW RUSH',
    short: 'RAINBOW',
    tell: 'THE REGULARS RETURN TOGETHER',
    answer: 'SERVE EVERY RETURNING REGULAR',
    boss: true,
  },
  clock: {
    ...PATRON_BASE,
    id: 'clock',
    name: 'GRANDFATHER CLOCK',
    short: 'CLOCK',
    tell: 'A PENDULUM SWINGS FAST AND SLOW',
    answer: 'SERVE ON THE SLOW SWING',
    boss: true,
  },
}

export type ShiftDef = {
  /** Who walks in. */
  patrons: readonly PatronId[]
  /** What they may order. */
  orders: readonly Topping[]
  /** What is new, for the shift banner. */
  news: string
}

export type BossDef = {
  id: BossId
  name: string
  /** Mugs per phase. */
  hp: readonly number[]
  /** Points for seeing the regular home happy. */
  bonus: number
  /** Thirsty patrons who still walk in during the rush. */
  crowd: number
  intro: string
}

export const BOSSES: Record<BossId, BossDef> = {
  golem: {
    id: 'golem',
    name: 'THE SNOW GOLEM REGULAR',
    hp: [6, 4],
    bonus: 5000,
    crowd: 5,
    intro: 'HE WANTS A LOT OF COCOA. WATCH HIS ARM!',
  },
  crab: {
    id: 'crab',
    name: 'CAPTAIN CRAB',
    hp: [3, 3, 3],
    bonus: 8000,
    crowd: 5,
    intro: '3 BERRY SMOOTHIES ON ONE ROW, 3 TIMES!',
  },
  mothership: {
    id: 'mothership',
    name: 'THE MOTHERSHIP PATRON',
    hp: [3, 4, 4],
    bonus: 10000,
    crowd: 4,
    intro: 'WATCH THE BEAM; KEEP THE URNS GROUNDED!',
  },
  picnic: {
    id: 'picnic',
    name: 'THE BIG BEAR PICNIC',
    hp: [2, 3, 4],
    bonus: 15000,
    crowd: 4,
    intro: 'THE FAMILY WANTS SECONDS! WATCH THE RACCOONS.',
  },
  rainbow: {
    id: 'rainbow',
    name: 'THE RAINBOW RUSH',
    hp: [1],
    bonus: 20000,
    crowd: 0,
    intro: 'ALL FIVE REGULARS RETURN!',
  },
  clock: {
    id: 'clock',
    name: 'GRANDFATHER CLOCK',
    hp: [3, 3, 4],
    bonus: 12000,
    crowd: 4,
    intro: 'POUR ON THE SLOW SWING!',
  },
}

export type BonusDef = {
  id: BonusId
  name: string
  lines: readonly string[]
}

export const BONUSES: Record<BonusId, BonusDef> = {
  mixup: {
    id: 'mixup',
    name: 'MARSHMALLOW MIX-UP',
    lines: [
      'ONE MUG HIDES THE MARSHMALLOW.',
      'WATCH THE SHUFFLE, THEN PICK IT WITH A.',
    ],
  },
  coconuts: {
    id: 'coconuts',
    name: 'CATCH THE COCONUTS',
    lines: [
      'CATCH FALLING COCONUTS IN THE MUG.',
      'GOLDEN ONES PAY INTO THE CAFE FUND.',
    ],
  },
  stack: {
    id: 'stack',
    name: 'STACK THE MUGS',
    lines: ['A DROPS THE MOVING MUG.', 'ALIGN EACH MUG WITH THE TOWER!'],
  },
  toast: {
    id: 'toast',
    name: 'TOAST THE MARSHMALLOWS',
    lines: [
      'WATCH THE HEAT GAUGE.',
      'PRESS A IN THE GOLDEN ZONE, NOT TOO LATE!',
    ],
  },
  leaves: {
    id: 'leaves',
    name: 'TEA LEAF READING',
    lines: [
      'WATCH THE FOUR LEAF SYMBOLS.',
      'REPEAT THE SEQUENCE WITH DIRECTIONS.',
    ],
  },
}

export type VenueDef = {
  id: VenueId
  name: string
  tagline: string
  /** Four counters, top to bottom. */
  counters: readonly [CounterDef, CounterDef, CounterDef, CounterDef]
  /** The drink each pour makes here; a pour with no drink is never ordered. */
  menu: Partial<Record<Topping, DrinkId>>
  /** The patrons this venue introduces. */
  patrons: readonly PatronId[]
  shifts: readonly [ShiftDef, ShiftDef, ShiftDef, ShiftDef]
  boss: BossId
  bonus: BonusId
  /** The golden mug for a no-spill shift here. */
  golden: string
}

const POLISHED: CounterDef = { feature: 'polished' }

export const VENUES: readonly VenueDef[] = [
  {
    id: 'snowdrop',
    name: 'SNOWDROP CAFE',
    tagline: 'COCOA FOR A SNOWY NIGHT',
    counters: [POLISHED, POLISHED, POLISHED, POLISHED],
    menu: { plain: 'cocoa', marshmallow: 'marshmallow', swirl: 'peppermint' },
    patrons: ['thirsty', 'toddler', 'trio'],
    shifts: [
      {
        patrons: ['thirsty', 'toddler'],
        orders: ['plain', 'marshmallow'],
        news: 'TODDLER-BOTS: QUICK, AND THEY WANT SECONDS',
      },
      {
        patrons: ['thirsty', 'toddler', 'trio'],
        orders: ['plain', 'marshmallow'],
        news: 'THE TRIO: THREE POURS DOWN ONE COUNTER',
      },
      {
        patrons: ['thirsty', 'toddler', 'trio', 'vip'],
        orders: ['plain', 'marshmallow', 'swirl'],
        news: 'A VIP! GOLD BUBBLE: HOLD TO TOP IT',
      },
      {
        patrons: ['thirsty', 'toddler', 'trio', 'vip'],
        orders: ['plain', 'marshmallow', 'swirl'],
        news: 'THE LAST SHIFT BEFORE THE RUSH',
      },
    ],
    boss: 'golem',
    bonus: 'mixup',
    golden: 'THE SNOWFLAKE MUG',
  },
  {
    id: 'seaside',
    name: 'SEASIDE SMOOTHIE SHACK',
    tagline: 'SMOOTHIES ON THE SUMMER BOARDWALK',
    counters: [
      { feature: 'boardwalk', gap: { x: 196, w: 14 } },
      { feature: 'boardwalk', gap: { x: 110, w: 14 } },
      { feature: 'boardwalk', gap: { x: 178, w: 14 } },
      { feature: 'boardwalk', gap: { x: 70, w: 14 } },
    ],
    menu: { plain: 'berry', marshmallow: 'mango' },
    patrons: ['surfer', 'seagull'],
    shifts: [
      {
        patrons: ['thirsty', 'surfer'],
        orders: ['plain', 'marshmallow'],
        news: 'MIND THE GAPS: SLOW MUGS SINK IN THE SAND',
      },
      {
        patrons: ['thirsty', 'surfer', 'seagull'],
        orders: ['plain', 'marshmallow'],
        news: 'SEAGULL-BOTS: POUR AFTER THE SWOOP',
      },
      {
        patrons: ['thirsty', 'toddler', 'trio', 'surfer', 'seagull', 'vip'],
        orders: ['plain', 'marshmallow'],
        news: 'EVERYONE CAME TO THE BEACH',
      },
      {
        patrons: ['thirsty', 'toddler', 'trio', 'surfer', 'seagull', 'vip'],
        orders: ['plain', 'marshmallow'],
        news: 'THE LAST SHIFT BEFORE THE RUSH',
      },
    ],
    boss: 'crab',
    bonus: 'coconuts',
    golden: 'THE SEASHELL MUG',
  },
  {
    id: 'moonbase',
    name: 'MOONBASE MILK BAR',
    tagline: 'MILK SHAKES IN LOW GRAVITY',
    counters: [
      { feature: 'gravity' },
      { feature: 'gravity' },
      { feature: 'gravity' },
      { feature: 'gravity' },
    ],
    menu: { plain: 'milk', marshmallow: 'stardust' },
    patrons: ['blob', 'teleporter', 'critic'],
    shifts: [
      {
        patrons: ['thirsty', 'blob'],
        orders: ['plain', 'marshmallow'],
        news: 'BLOB ALIENS SPLIT INTO TWO!',
      },
      {
        patrons: ['thirsty', 'blob', 'teleporter'],
        orders: ['plain', 'marshmallow'],
        news: 'SPARKLES WARN OF A TELEPORT',
      },
      {
        patrons: [
          'thirsty',
          'toddler',
          'trio',
          'surfer',
          'seagull',
          'vip',
          'blob',
          'teleporter',
          'critic',
        ],
        orders: ['plain', 'marshmallow'],
        news: 'CRITICS DRAIN COZY ON WRONG ORDERS',
      },
      {
        patrons: ['thirsty', 'blob', 'teleporter', 'critic', 'vip'],
        orders: ['plain', 'marshmallow'],
        news: 'THE MOTHERSHIP IS COMING',
      },
    ],
    boss: 'mothership',
    bonus: 'stack',
    golden: 'THE STARLIGHT MUG',
  },
  {
    id: 'clocktower',
    name: 'CLOCKTOWER TEA ROOM',
    tagline: 'TEA BEFORE THE NEXT CHIME',
    counters: [
      { feature: 'beltFast' },
      { feature: 'turntable' },
      { feature: 'beltSlow' },
      { feature: 'turntable' },
    ],
    menu: { plain: 'tea', marshmallow: 'cocoa' },
    patrons: ['gear', 'cuckoo'],
    shifts: [
      {
        patrons: ['thirsty', 'gear'],
        orders: ['plain', 'marshmallow'],
        news: 'GEARS ONLY WANT TEA; WATCH THE BELTS',
      },
      {
        patrons: ['thirsty', 'gear', 'cuckoo'],
        orders: ['plain', 'marshmallow'],
        news: 'CUCKOOS SEND AN EXTRA EMPTY ON THE CHIME',
      },
      {
        patrons: [
          'thirsty',
          'toddler',
          'trio',
          'surfer',
          'seagull',
          'vip',
          'blob',
          'teleporter',
          'critic',
          'gear',
          'cuckoo',
        ],
        orders: ['plain', 'marshmallow'],
        news: 'TURNTABLES SEND EMPTIES TO THE NEXT ROW',
      },
      {
        patrons: ['gear', 'cuckoo', 'critic', 'teleporter', 'vip'],
        orders: ['plain', 'marshmallow'],
        news: 'GRANDFATHER CLOCK IS ALMOST HERE',
      },
    ],
    boss: 'clock',
    bonus: 'leaves',
    golden: 'THE PENDULUM MUG',
  },
  {
    id: 'campfire',
    name: 'CAMPFIRE CANTEEN',
    tagline: 'SWEET COCOA UNDER THE STARS',
    counters: [
      { feature: 'bumper' },
      { feature: 'bumper' },
      { feature: 'bumper' },
      { feature: 'bumper' },
    ],
    menu: { plain: 'cocoa', marshmallow: 'marshmallow', swirl: 'peppermint' },
    patrons: ['bear', 'raccoon'],
    shifts: [
      {
        patrons: ['thirsty', 'bear'],
        orders: ['plain', 'marshmallow'],
        news: 'SLEEPY BEARS LEAVE BIG TIPS',
      },
      {
        patrons: ['bear', 'raccoon', 'thirsty'],
        orders: ['plain', 'marshmallow'],
        news: 'RACCOONS POCKET UNCLAIMED TIPS',
      },
      {
        patrons: ['bear', 'raccoon', 'blob', 'gear', 'vip'],
        orders: ['plain', 'marshmallow', 'swirl'],
        news: 'LOG BUMPERS BOOST PASSING MUGS',
      },
      {
        patrons: ['bear', 'raccoon', 'critic', 'teleporter', 'vip'],
        orders: ['plain', 'marshmallow', 'swirl'],
        news: 'THE BIG BEAR PICNIC IS COMING',
      },
    ],
    boss: 'picnic',
    bonus: 'toast',
    golden: 'THE CAMPFIRE MUG',
  },
  {
    id: 'rainbow',
    name: 'RAINBOW DINER',
    tagline: 'THE WHOLE VALLEY CAME TO SING',
    counters: [
      { feature: 'boardwalk', gap: { x: 110, w: 14 } },
      { feature: 'gravity' },
      { feature: 'beltFast' },
      { feature: 'turntable' },
    ],
    menu: { plain: 'cocoa', marshmallow: 'marshmallow', swirl: 'peppermint' },
    patrons: [
      'thirsty',
      'toddler',
      'trio',
      'surfer',
      'seagull',
      'vip',
      'blob',
      'teleporter',
      'gear',
      'cuckoo',
      'critic',
      'bear',
      'raccoon',
    ],
    shifts: [
      {
        patrons: ['thirsty', 'bear', 'blob'],
        orders: ['plain', 'marshmallow', 'swirl'],
        news: 'EVERY COUNTER HAS A DIFFERENT SURFACE',
      },
      {
        patrons: ['raccoon', 'gear', 'cuckoo', 'surfer'],
        orders: ['plain', 'marshmallow', 'swirl'],
        news: 'OLD FRIENDS, NEW ORDERS',
      },
      {
        patrons: ['toddler', 'trio', 'seagull', 'teleporter', 'critic', 'vip'],
        orders: ['plain', 'marshmallow', 'swirl'],
        news: 'THE WHOLE CROWD RETURNS',
      },
      {
        patrons: ['thirsty', 'bear', 'raccoon', 'blob', 'vip'],
        orders: ['plain', 'marshmallow', 'swirl'],
        news: 'ONE LAST SHIFT TOGETHER',
      },
    ],
    boss: 'rainbow',
    bonus: 'toast',
    golden: 'THE RAINBOW MUG',
  },
]

export const MAIN_VENUES = VENUES.filter((v) => v.id !== 'rainbow')
export function rainbowUnlocked(golden: ReadonlySet<string>) {
  return MAIN_VENUES.every((v) => golden.has(v.id))
}

export type UpgradeDef = {
  id: UpgradeId
  name: string
  does: string
  price: number
}

/** The Cafe Fund shop between venues: tips earned in play buy these (never real money). */
export const UPGRADES: readonly UpgradeDef[] = [
  { id: 'pour', name: 'FASTER POUR', does: 'EVERY POUR IS QUICKER', price: 6 },
  {
    id: 'mop',
    name: 'A THIRD MOP',
    does: 'THE MOP-BOT MOPS 3 SPILLS',
    price: 5,
  },
  {
    id: 'sticky',
    name: 'STICKY COUNTER',
    does: 'A MUG PUSHES ROBOTS BACK FURTHER',
    price: 6,
  },
  {
    id: 'cozy',
    name: 'BIGGER COZY METER',
    does: 'SING FOR 8 SECONDS',
    price: 8,
  },
  {
    id: 'card',
    name: "REGULAR'S CARD",
    does: "SHOWS EACH SHIFT'S PATRONS",
    price: 4,
  },
]

/** Pour ticks with the faster pour; how much further a sticky counter pushes. */
export const FAST_POUR_TICKS = 7
export const STICKY_PUSH = 1.35
export const BIG_SING_TICKS = 480

/** Endless Shift: the venue rotates every this many rounds. */
export const ROUNDS_PER_VENUE = 4

/** One rung of the Endless Shift ladder: something new each round until the roster is complete. */
export type Unlock =
  | { kind: 'patron'; patron: PatronId; banner: string }
  | { kind: 'topping'; topping: Topping; banner: string }

/** Rung i unlocks at round i + 1. Later slices append their patrons here. */
export const ENDLESS_LADDER: readonly Unlock[] = [
  { kind: 'patron', patron: 'thirsty', banner: 'COCOA ORDERS: TAP A' },
  {
    kind: 'topping',
    topping: 'marshmallow',
    banner: 'NEW ORDER! MARSHMALLOWS: HOLD A',
  },
  {
    kind: 'topping',
    topping: 'swirl',
    banner: 'NEW ORDER! PEPPERMINT: HOLD A + B',
  },
  { kind: 'patron', patron: 'toddler', banner: 'NEW: TODDLER-BOTS' },
  { kind: 'patron', patron: 'trio', banner: 'NEW: THE TRIO' },
  { kind: 'patron', patron: 'surfer', banner: 'NEW: SURFER-BOTS' },
  { kind: 'patron', patron: 'seagull', banner: 'NEW: SEAGULL-BOTS' },
  { kind: 'patron', patron: 'vip', banner: 'NEW: VIPS' },
  { kind: 'patron', patron: 'blob', banner: 'NEW: BLOB ALIEN' },
  { kind: 'patron', patron: 'teleporter', banner: 'NEW: TELEPORTER-BOT' },
  { kind: 'patron', patron: 'gear', banner: 'NEW: GRUMPY GEAR' },
  { kind: 'patron', patron: 'cuckoo', banner: 'NEW: CUCKOO-BOT' },
  { kind: 'patron', patron: 'critic', banner: 'NEW: CRITIC-BOT' },
  { kind: 'patron', patron: 'bear', banner: 'NEW: SLEEPY BEAR-BOT' },
  { kind: 'patron', patron: 'raccoon', banner: 'NEW: RACCOON-BOT' },
]

/** The round the old curves stopped climbing at. */
export const OLD_PLATEAU = 12

export type RushStepId = 'crowd' | 'pace' | 'orders' | 'arrivals' | 'empties'

/** Past the plateau every round adds one of these, in turn, on top of all the earlier ones. */
export const RUSH_STEPS: readonly { id: RushStepId; banner: string }[] = [
  { id: 'crowd', banner: 'RUSH! A BIGGER CROWD' },
  { id: 'pace', banner: 'RUSH! QUICKER FEET' },
  { id: 'orders', banner: 'RUSH! FANCIER ORDERS' },
  { id: 'arrivals', banner: 'RUSH! CLOSER ARRIVALS' },
  { id: 'empties', banner: 'RUSH! FASTER EMPTIES' },
]

/** What each rush step adds, and where it stops. */
export const RUSH = {
  /** The crowd has no limit: once every other step is maxed, each round brings more robots. */
  crowd: { step: 2, limit: Number.POSITIVE_INFINITY },
  pace: { step: 0.05, limit: 0.45 },
  orders: { step: 0.08, limit: 0.3 },
  arrivals: { step: -4, limit: -18 },
  empties: { step: 0.08, limit: 0.7 },
} as const satisfies Record<RushStepId, { step: number; limit: number }>

export const COZY = {
  max: 100,
  /** A caught empty. */
  empty: 3,
  /** A tip picked up. */
  tip: 12,
  juggle: 5,
  /** The Sing-along, in ticks (5 s). */
  singTicks: 300,
} as const

export const RUSH_COMBO = {
  /** Clean serves per multiplier step. */
  step: 4,
  max: 5,
} as const

/** A pour that ends within this many ticks of an empty being caught is a juggle. */
export const JUGGLE_WINDOW = 8
export const JUGGLE_POINTS = 200

/** Scores that award an extra mug-bot. */
export const EXTRA_MUG_BOTS: readonly number[] = [30_000, 80_000, 150_000]

/** Catching your own handed-back mug before it falls. */
export const HANDBACK_CATCH_POINTS = 25
