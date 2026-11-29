/**
 * MONSTRIQUE stage art: painted room backgrounds, cut-out cast figures and
 * dialogue portraits delivered by rounds CH1-CAST-AND-MOTEL-R1 (Chapter One),
 * CH2-BEACH-HEX-R1 (Chapter Two), CH3-BRINE-BOTTOMS-R1 (Chapter Three) and
 * CH4-SILVER-BITE-R1 (Chapter Four). Every file is general-safe (ArtImage
 * isMature false) and served statically, so both editions share it. The
 * mature hot-tub panel (CH4-HOT-TUB-MATURE-R1) is never one of them: it is a
 * gated cutscene panel (utils/monstrique/cutscenePanels.ts). Rooms or
 * characters missing here keep the vector fallback; the main-game standard
 * keeps SVG only for missing art.
 *
 * Stage coordinates are percentages of the painting (1344x768), the same
 * space as hotspots and walk areas.
 */
import type { RoomId } from '../monstressConvention/prologue'
import type { MonstriqueCharacterId } from './characterModels'

export const STAGE_WIDTH = 1344
export const STAGE_HEIGHT = 768

export interface StageBackdrop {
  src: string
  alt: string
  artImageId: number
}
export interface StageFigure {
  src: string
  alt: string
  artImageId: number
  width: number
  height: number
  float?: boolean
}
/** Where a stage character stands: feet on the floor, `cut` hides the bottom. */
export interface StageMark {
  x: number
  y: number
  cut?: number
}
export interface StagePortrait {
  src: string
  alt: string
}

const ROOMS = '/monstress-convention/rooms/'
const CAST = '/monstress-convention/cast/'
const PORTRAITS = '/monstress-convention/portraits/'

export const ROOM_BACKDROPS: Partial<Record<RoomId, StageBackdrop>> = {
  'motel-exterior': {
    src: ROOMS + 'motel-exterior.webp',
    alt: 'The Last Call Motor Lodge at night in the rain: a neon MOTEL LODGE sign, a pin-up billboard, two floors of doors and a rusting sedan in the wet parking lot.',
    artImageId: 280905,
  },
  'front-office': {
    src: ROOMS + 'front-office.webp',
    alt: 'The motel front office: a long wooden counter with a cash register and bell, a key rack, a neon-lit window and a glass case of Beach Hex memorabilia.',
    artImageId: 280906,
  },
  'ice-alcove': {
    src: ROOMS + 'ice-alcove.webp',
    alt: 'A grimy stairwell alcove: a green ice machine spilling cubes, a clipboard maintenance log, a padlocked sewer hatch and a glowing pink vending machine.',
    artImageId: 280907,
  },
  balcony: {
    src: ROOMS + 'balcony.webp',
    alt: 'The rain-soaked second-floor walkway: wet footprints lead to a door crossed with yellow tape, past a window where an old TV flickers.',
    artImageId: 280908,
  },
  'odette-room': {
    src: ROOMS + 'odette-room.webp',
    alt: 'Room 205: flamingo wallpaper, a dresser with an ice bucket, a vampire cape on a chair, and a sheet-covered bed with a jewelled knife on it.',
    artImageId: 280909,
  },
  'investigators-room': {
    src: ROOMS + 'investigators-room.webp',
    alt: 'Room 207: an evidence desk of photographs and red string, one cramped bed, a plastic-wrapped suitcase and a sliding door to the balcony.',
    artImageId: 280910,
  },
  'neighbor-room': {
    src: ROOMS + 'neighbor-room.webp',
    alt: 'Room 204: a superfan’s den with a wall clock, signed headshots, a shelf of dolls, an old TV playing a beach movie and a floral armchair.',
    artImageId: 280911,
  },
  'drive-in': {
    src: ROOMS + 'drive-in.webp',
    alt: 'The Starlite Drive-In at night: a weathered screen showing a beach-party monster picture, a shooting-star neon sign, speaker posts, a rusty convertible and the projection booth.',
    artImageId: 281126,
  },
  'projection-booth': {
    src: ROOMS + 'projection-booth.webp',
    alt: 'The plywood projection booth: two green carbon-arc projectors, a rewind bench, a coil of film on the floor and a rack of film cans with one rusty can marked 1964.',
    artImageId: 281127,
  },
  'snack-bar': {
    src: ROOMS + 'snack-bar.webp',
    alt: 'The drive-in snack bar: a chrome and turquoise counter, a popcorn machine, a dancing hot dog cut-out, a jukebox and a framed surf-record sleeve with one face scratched away.',
    artImageId: 281128,
  },
  'starlite-office': {
    src: ROOMS + 'starlite-office.webp',
    alt: 'The forgotten Starlite Pictures office: a desk with a green banker’s lamp and a stack of carbon invoices, grey filing cabinets, publicity stills, an iron safe and a crate of sea-monster props.',
    artImageId: 281129,
  },
  'science-cinema': {
    src: ROOMS + 'science-cinema.webp',
    alt: 'The Bolt Street science-cinema lobby: a brass ticket window, a candy counter with a Tesla coil in a bell jar, science-horror lobby cards and purple Midnight Show curtains.',
    artImageId: 281130,
  },
  'francesca-lab': {
    src: ROOMS + 'francesca-lab.webp',
    alt: 'Francesca’s lab behind the cinema screen: a blueprint of five numbered daggers over a workbench, an open velvet case with five empty dagger-shaped hollows, a tin robot costume and two Tesla coils.',
    artImageId: 281131,
  },
  'brine-bottoms': {
    src: ROOMS + 'brine-bottoms.webp',
    alt: 'Brine Bottoms at night: a turquoise single-wide on stilts with a screened porch, gold records nailed along the skirting, a coiled garden hose, a kiddie pool of tadpoles between two plastic flamingos and a steaming crawdad pot by a chalkboard of race odds.',
    artImageId: 281531,
  },
  'laguna-trailer': {
    src: ROOMS + 'laguna-trailer.webp',
    alt: 'Inside Laguna’s single-wide: a frosty chest freezer stacked with fish-stick boxes printed with her own face, iced tea on a stack of folded statements, an open guitar case with a pawn ticket on a plaid couch, family photos and a glowing console TV.',
    artImageId: 281532,
  },
  'bait-shop': {
    src: ROOMS + 'bait-shop.webp',
    alt: 'Delta’s bait and pawn shed: bubbling minnow tanks, a freezer of fish sticks marked gator bait, a glass pawn case holding a jewelled dagger, an open ledger by a brass till and a bayou map of airboat routes.',
    artImageId: 281533,
  },
  'airboat-dock': {
    src: ROOMS + 'airboat-dock.webp',
    alt: 'A lantern-lit dock in the cypress swamp: an airboat with a caged propeller, an empty lawn chair by a mooring post with a HOME sign, and two alligator eyes in the black water.',
    artImageId: 281534,
  },
  'gator-bait-bar': {
    src: ROOMS + 'gator-bait-bar.webp',
    alt: 'The Gator Bait Bar & Grill: a neon gator in sunglasses over the bar, a TV showing a green diva on stage, a corkboard of tabloid clippings, fish sticks steaming at the kitchen pass and a pool table by red booths.',
    artImageId: 281535,
  },
  'velvet-crypt': {
    src: ROOMS + 'velvet-crypt.webp',
    alt: 'The Velvet Crypt: purple velvet and stone arches, a framed 1974 record sleeve of four sequinned silhouettes, a little gold-curtained stage with a microphone, a wall of mirror tiles, a mirror ball and a door with a gold star.',
    artImageId: 281536,
  },
  'crypt-dressing-room': {
    src: ROOMS + 'crypt-dressing-room.webp',
    alt: 'The Velvet Crypt dressing room: a bulb-ringed vanity with pots of green body paint, a half-open drawer of papers with a gold-sealed document, wig heads under a plume of pink frills, sequinned gowns and a back door onto the canal.',
    artImageId: 281537,
  },
  'couture-house': {
    src: ROOMS + 'couture-house.webp',
    alt: 'Maison Pappatra on the Mile: ivory walls with gold hieroglyph borders, a gilt-framed 1986 record sleeve with a silver star stuck on it, three mannequins in pleated linen gowns, a gilded throne chair, a glass cosmetics counter of gold-capped jars and a brass loupe, and a garment steamer by a blue velvet curtain.',
    artImageId: 281775,
  },
  'couture-atelier': {
    src: ROOMS + 'couture-atelier.webp',
    alt: 'Cleo’s atelier: garment-bagged costumes on racks tagged 1964, 1974 and 1986, a cutting table with a sewing machine and patterns, a fat order book of glued colour swatches on a lectern under a green banker’s lamp, a framed telegram and shelves of greasepaint tins.',
    artImageId: 281776,
  },
  'mansion-parlour': {
    src: ROOMS + 'mansion-parlour.webp',
    alt: 'Draculina’s parlour: crimson damask, a black marble staircase, gilded frames with nothing in them, a black velvet chaise with a fur throw, a tea table with a stack of pink letters, a doorway of blue television light, a dressing room door ajar and a tray of calling cards.',
    artImageId: 281777,
  },
  'mansion-screening': {
    src: ROOMS + 'mansion-screening.webp',
    alt: 'The private screening room: a boxy television on a brass cart showing an empty crimson armchair by candlelight and a white timecode, shelves of video tapes, crimson velvet seats, an old film projector and a gilt-framed record sleeve with a torn tour insert.',
    artImageId: 281778,
  },
  'mansion-vanity': {
    src: ROOMS + 'mansion-vanity.webp',
    alt: 'Draculina’s dressing room: glass wardrobes of gowns from every century, a white-and-gold vanity holding a painted portrait where its mirror should be, a row of little gold-capped foundation jars, a coffin-shaped jewel box of pearls and a corkboard of instant photos of dresses.',
    artImageId: 281779,
  },
  'hot-tub': {
    src: ROOMS + 'hot-tub.webp',
    alt: 'The losers’ lounge behind the Last Call motel on a rainy night: a steaming tiled hot tub under patio lights, a plywood sign reading Losers’ Lounge, auditions nightly, a corkboard of monster headshots, a red cooler of motel ice, striped loungers and the stairs up to the balcony.',
    artImageId: 281780,
  },
}

export const CAST_FIGURES: Partial<Record<MonstriqueCharacterId, StageFigure>> =
  {
    marta: {
      src: CAST + 'marta.webp',
      alt: 'Marta, the night manager, in a red headscarf and sunglasses, holding an ice bucket.',
      artImageId: 280900,
      width: 605,
      height: 1138,
    },
    dolores: {
      src: CAST + 'dolores.webp',
      alt: 'Dolores in curlers, a pink quilted robe covered in fan buttons and fluffy slippers, remote in hand.',
      artImageId: 280901,
      width: 668,
      height: 1160,
    },
    gavin: {
      src: CAST + 'gavin.webp',
      alt: 'Gavin in a rain jacket and convention lanyards, aiming a long-lens camera.',
      artImageId: 280902,
      width: 580,
      height: 1153,
    },
    odette: {
      src: CAST + 'odette.webp',
      alt: 'Odette’s ghost, pale blue in a grey suit and pearls, fanning contracts and a cigarette holder.',
      artImageId: 280903,
      width: 677,
      height: 1122,
      float: true,
    },
    violet: {
      src: CAST + 'violet.webp',
      alt: 'Violet’s ghost in a rented vampire cape and fishnets, arms crossed, trailing violet smoke.',
      artImageId: 280904,
      width: 713,
      height: 1139,
      float: true,
    },
    francesca: {
      src: CAST + 'francesca.webp',
      alt: 'Francesca Stein, pale green with a lightning-streaked beehive, in a lab coat over a purple dress, soldering iron in hand and a blueprint under her arm.',
      artImageId: 281132,
      width: 530,
      height: 1186,
    },
    clem: {
      src: CAST + 'clem.webp',
      alt: 'Clem the projectionist in a film-reel bowling shirt, knitted vest and tartan slippers, hugging a silver film reel.',
      artImageId: 281134,
      width: 541,
      height: 1192,
    },
    deedee: {
      src: CAST + 'deedee.webp',
      alt: 'Dee Dee the bat-woman carhop on roller skates, a tray of root-beer floats held high, a hand cupped to share some gossip.',
      artImageId: 281135,
      width: 651,
      height: 1162,
    },
    laguna: {
      src: CAST + 'laguna.webp',
      alt: 'Laguna Brine, a big pregnant lagoon woman with pink gills, in a gold-sequin robe and flip-flops, one webbed hand on her belly and a beat-up guitar in the other.',
      artImageId: 281538,
      width: 670,
      height: 1160,
    },
    delta: {
      src: CAST + 'delta.webp',
      alt: 'Delta Brine in grease-stained coveralls and rubber boots, a red bandana in her hair, a big wrench over one shoulder and a bait bucket in hand.',
      artImageId: 281540,
      width: 523,
      height: 1177,
    },
    cherie: {
      src: CAST + 'cherie.webp',
      alt: 'Cherie Brine in a red plaid shirt, denim cutoffs and cowboy boots, big honey-blonde hair, an order pad in one hand and a plate of fish sticks in the other.',
      artImageId: 281541,
      width: 787,
      height: 1216,
    },
    coral: {
      src: CAST + 'coral.webp',
      alt: '“Laguna” on stage: a tall singer in green body paint, a platinum-green bob wig and a gold sequin gown, pink frills round her shoulders and a microphone in a green-gloved hand.',
      artImageId: 281542,
      width: 457,
      height: 1171,
    },
    cleo: {
      src: CAST + 'cleo.webp',
      alt: 'Cleo Pappatra, a dignified mummy grande dame in a striped gold-and-lapis headdress and a fitted lapis gown, one hand on her hip and the other on a tall gold cane topped with a fountain pen.',
      artImageId: 281781,
      width: 573,
      height: 1184,
    },
    draculina: {
      src: CAST + 'draculina.webp',
      alt: 'Countess Draculina, a poised pale starlet with a glossy black bob, a black 1960s coat with a red brooch and long black gloves, giving a sweet little wave.',
      artImageId: 281783,
      width: 456,
      height: 1179,
    },
    vespa: {
      src: CAST + 'vespa.webp',
      alt: 'Dr. Vespa Vane, a fly woman with huge red compound eyes and glassy wings, in a chrome suit and flip-flops, a striped towel over one shoulder and a clipboard under her arm.',
      artImageId: 281785,
      width: 449,
      height: 1175,
    },
    blobzo: {
      src: CAST + 'blobzo.webp',
      alt: 'Blobzo, a bubbly pink slime woman with heart-shaped sunglasses on her head and a black choker, waving, a rubber-duck waterproof pouch at her hip.',
      artImageId: 281786,
      width: 746,
      height: 1146,
    },
  }

/** Feet positions for characters standing in painted rooms, by hotspot id. */
export const STAGE_MARKS: Record<string, StageMark> = {
  gavin: { x: 60, y: 82 },
  marta: { x: 40, y: 64, cut: 0.3 },
  neighbor: { x: 70, y: 98 },
  nico: { x: 48, y: 86 },
  'odette-ghost': { x: 21, y: 90 },
  'violet-ghost': { x: 84, y: 91 },
  clem: { x: 26, y: 95 },
  deedee: { x: 57, y: 97 },
  francesca: { x: 62, y: 91 },
  laguna: { x: 13, y: 66 },
  delta: { x: 72, y: 90 },
  cherie: { x: 70, y: 86 },
  coral: { x: 46, y: 75 },
  cleo: { x: 45, y: 88 },
  draculina: { x: 42, y: 86 },
  vespa: { x: 40, y: 72, cut: 0.4 },
  blobzo: { x: 57, y: 72, cut: 0.45 },
}

export const CAST_PORTRAITS: Partial<
  Record<MonstriqueCharacterId, Record<string, StagePortrait>>
> = {
  odette: {
    neutral: { src: PORTRAITS + 'odette-neutral.webp', alt: 'Odette' },
    scheming: {
      src: PORTRAITS + 'odette-scheming.webp',
      alt: 'Odette, scheming',
    },
    'double-take': {
      src: PORTRAITS + 'odette-double-take.webp',
      alt: 'Odette, doing a double take',
    },
    annoyed: { src: PORTRAITS + 'odette-annoyed.webp', alt: 'Odette, annoyed' },
  },
  violet: {
    neutral: { src: PORTRAITS + 'violet-neutral.webp', alt: 'Violet' },
    deadpan: { src: PORTRAITS + 'violet-deadpan.webp', alt: 'Violet, deadpan' },
    'double-take': {
      src: PORTRAITS + 'violet-double-take.webp',
      alt: 'Violet, doing a double take',
    },
    laughing: {
      src: PORTRAITS + 'violet-laughing.webp',
      alt: 'Violet, laughing',
    },
  },
  marta: {
    neutral: { src: PORTRAITS + 'marta-neutral.webp', alt: 'Marta' },
  },
  dolores: {
    neutral: { src: PORTRAITS + 'dolores-neutral.webp', alt: 'Dolores' },
  },
  gavin: {
    neutral: { src: PORTRAITS + 'gavin-neutral.webp', alt: 'Gavin' },
  },
  francesca: {
    neutral: { src: PORTRAITS + 'francesca-neutral.webp', alt: 'Francesca' },
    annoyed: {
      src: PORTRAITS + 'francesca-annoyed.webp',
      alt: 'Francesca, scowling',
    },
    laughing: {
      src: PORTRAITS + 'francesca-laughing.webp',
      alt: 'Francesca, grinning behind her goggles',
    },
    rueful: {
      src: PORTRAITS + 'francesca-rueful.webp',
      alt: 'Francesca, smiling ruefully',
    },
  },
  clem: {
    neutral: { src: PORTRAITS + 'clem-neutral.webp', alt: 'Clem' },
  },
  deedee: {
    neutral: { src: PORTRAITS + 'deedee-neutral.webp', alt: 'Dee Dee' },
  },
  laguna: {
    neutral: { src: PORTRAITS + 'laguna-neutral.webp', alt: 'Laguna' },
    weary: {
      src: PORTRAITS + 'laguna-weary.webp',
      alt: 'Laguna, sighing',
    },
    laughing: {
      src: PORTRAITS + 'laguna-laughing.webp',
      alt: 'Laguna, laughing',
    },
    annoyed: {
      src: PORTRAITS + 'laguna-annoyed.webp',
      alt: 'Laguna, glaring',
    },
  },
  delta: {
    neutral: { src: PORTRAITS + 'delta-neutral.webp', alt: 'Delta' },
  },
  cherie: {
    neutral: { src: PORTRAITS + 'cherie-neutral.webp', alt: 'Cherie' },
  },
  coral: {
    neutral: { src: PORTRAITS + 'coral-neutral.webp', alt: 'Coral' },
  },
  cleo: {
    neutral: { src: PORTRAITS + 'cleo-neutral.webp', alt: 'Cleo' },
    deadpan: {
      src: PORTRAITS + 'cleo-deadpan.webp',
      alt: 'Cleo, unimpressed',
    },
    laughing: {
      src: PORTRAITS + 'cleo-laughing.webp',
      alt: 'Cleo, laughing',
    },
    annoyed: {
      src: PORTRAITS + 'cleo-annoyed.webp',
      alt: 'Cleo, glaring',
    },
  },
  draculina: {
    neutral: {
      src: PORTRAITS + 'draculina-neutral.webp',
      alt: 'The Countess, smiling sweetly',
    },
    deadpan: {
      src: PORTRAITS + 'draculina-deadpan.webp',
      alt: 'The Countess, rolling her eyes',
    },
    'double-take': {
      src: PORTRAITS + 'draculina-double-take.webp',
      alt: 'The Countess, gasping with delight',
    },
  },
  vespa: {
    neutral: { src: PORTRAITS + 'vespa-neutral.webp', alt: 'Vespa' },
  },
  blobzo: {
    neutral: { src: PORTRAITS + 'blobzo-neutral.webp', alt: 'Blobzo' },
  },
}

const EXPRESSIONS_FOR_MOOD: Record<string, string[]> = {
  shock: ['double-take'],
  smirk: ['scheming', 'laughing'],
  recoil: ['annoyed', 'deadpan'],
  deduce: ['deadpan', 'annoyed'],
  wistful: ['rueful', 'weary'],
  grudge: ['annoyed'],
}

export function backdropFor(room: RoomId): StageBackdrop | null {
  return ROOM_BACKDROPS[room] ?? null
}

export function figureFor(
  character: MonstriqueCharacterId,
): StageFigure | null {
  return CAST_FIGURES[character] ?? null
}

/** The painted dialogue portrait for a speaker's mood, or null for vector. */
export function portraitFor(
  character: MonstriqueCharacterId,
  mood?: string,
): StagePortrait | null {
  const set = CAST_PORTRAITS[character]
  if (!set) return null
  const expression = (EXPRESSIONS_FOR_MOOD[mood ?? ''] ?? []).find(
    (name) => set[name],
  )
  return set[expression ?? 'neutral'] ?? null
}
