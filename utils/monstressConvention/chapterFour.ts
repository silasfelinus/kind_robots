/**
 * MONSTRIQUE, Chapter 4: Silver Bite. Laguna's look-alike contract was
 * countersigned up the hill in Fang Heights, so Norb goes up the hill, but
 * first to the one star Odette could never buy: Cleo Pappatra, erased from
 * the 1986 Night Creatures billing, who now runs a couture house on the Mile
 * and has sold greasepaint since 1964. Up the hill, Countess Draculina,
 * dropped from the 1994 Silver Bite line-up, has told every paper in town
 * she was on camera at home all night. Behind the motel, in the hot-tub
 * "losers' lounge", Dr. Vespa Vane and Blobzo have grievances of their own,
 * and they were in the tub the night of the murders.
 *
 * Four required clues, each with at least two routes: the 1986 credit
 * erasure (Cleo's royalty barcode under a reissue decal), the makeup on the
 * Beach Hex knife (Pappatra No. 0, "the shade for people with no shade"),
 * Draculina's tape (an empty armchair, her voice and an unbroken timecode)
 * and the hot tub's statement. The chapter ends when the Countess tells
 * Iris, on camera, where she was: the shade is for people with no shade, and
 * yet the vampire seems cleared. Seeming cleared is not cleared, and nothing
 * in this chapter convicts anybody.
 *
 * No new NPC: Cleo, Draculina, Vespa and Blobzo are all franchise stars.
 * Everyone with a line is an adult. The opt-in mature hot-tub beat (romance
 * flag `tub-dip`) is side content in romance.ts; every clue it sits near is
 * reached by asking in either edition.
 * Story canon: conductor projects/monstress-convention/STORY-BIBLE.md.
 *
 * Every hotspot coordinate lives in CHAPTER_FOUR_ROOMS below, fitted to the
 * delivered paintings of round CH4-SILVER-BITE-R1 (utils/monstrique/
 * stageArt.ts): each pip sits on its painted prop. Like
 * chapterThree.ts, this module has no runtime import from prologue.ts.
 */
import type {
  CaseEnding,
  CaseResult,
  CaseState,
  HotelRoom,
  Verb,
} from './prologue'

export type ChapterFourRoomId =
  | 'couture-house'
  | 'couture-atelier'
  | 'mansion-parlour'
  | 'mansion-screening'
  | 'mansion-vanity'
  | 'hot-tub'

export type ChapterFourEnding = 'on-camera'

export const CHAPTER_FOUR_ENDING: ChapterFourEnding = 'on-camera'

/** The Chapter Three ending that earns the hill. */
export const CHAPTER_FOUR_OPENERS: readonly CaseEnding[] = ['real-laguna']

/** The four clues the Countess must hear before she says where she was. */
export const CHAPTER_FOUR_REQUIRED = [
  'billing-1986',
  'no-shade',
  'alibi-tape',
  'tub-statement',
] as const

export const CHAPTER_FOUR_ROOM_IDS: readonly ChapterFourRoomId[] = [
  'couture-house',
  'couture-atelier',
  'mansion-parlour',
  'mansion-screening',
  'mansion-vanity',
  'hot-tub',
]

export const CHAPTER_FOUR_ROOMS: Record<ChapterFourRoomId, HotelRoom> = {
  'couture-house': {
    id: 'couture-house',
    label: 'Maison Pappatra',
    district: 'THE MILE',
    floor: 0,
    caption:
      'Maison Pappatra on the Mile: ivory walls with gold hieroglyph borders, three mannequins in towering pleated linen, a cosmetics counter of gold-capped jars and, in a gilt frame, a 1986 chrome-and-neon record sleeve with a silver star stuck over one corner.',
    exits: ['city-map', 'couture-atelier'],
    hotspots: [
      {
        id: 'cleo',
        label: 'Cleo Pappatra, by her throne',
        x: 45,
        y: 62,
        verbs: ['look', 'talk', 'ask', 'flirt'],
      },
      {
        id: 'night-creatures-sleeve',
        label: 'Framed Night Creatures sleeve, 1986',
        x: 12,
        y: 30,
        verbs: ['look', 'use', 'photograph'],
      },
      {
        id: 'cosmetics-counter',
        label: 'Cosmetics counter and tester pots',
        x: 18,
        y: 72,
        verbs: ['look', 'use', 'photograph'],
      },
      {
        id: 'garment-steamer',
        label: 'Garment steamer on wheels',
        x: 87,
        y: 52,
        verbs: ['look', 'take', 'use'],
      },
      {
        id: 'mannequins',
        label: 'Mannequins in pleated linen',
        x: 55,
        y: 45,
        verbs: ['look', 'photograph'],
      },
    ],
  },
  'couture-atelier': {
    id: 'couture-atelier',
    label: 'Cleo’s Atelier',
    district: 'THE MILE',
    floor: 0,
    caption:
      'The workroom behind the curtain: racks of stage costumes in garment bags tagged 1964, 1974 and 1986, a cutting table under bolts of linen, a wall of greasepaint tins from porcelain to deep brown and a fat leather order book on a lectern.',
    exits: ['couture-house'],
    hotspots: [
      {
        id: 'costume-archive',
        label: 'Costume archive, by year',
        x: 10,
        y: 40,
        verbs: ['look', 'use', 'photograph'],
      },
      {
        id: 'order-book',
        label: 'The shade order book',
        x: 68,
        y: 70,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'greasepaint-wall',
        label: 'Wall of greasepaint tins',
        x: 88,
        y: 40,
        verbs: ['look', 'use', 'photograph'],
      },
      {
        id: 'telegram',
        label: 'Framed telegram',
        x: 62,
        y: 20,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'cutting-table',
        label: 'Cutting table',
        x: 40,
        y: 55,
        verbs: ['look', 'use'],
      },
    ],
  },
  'mansion-parlour': {
    id: 'mansion-parlour',
    label: 'Draculina’s Parlour',
    district: 'FANG HEIGHTS',
    floor: 1,
    caption:
      'The parlour of a gothic mansion on the hill, the whole city glittering below. Crimson damask, a black velvet chaise and a row of ornate gilded frames with nothing in them but wall. Blue television light flickers from a doorway; a dressing room waits behind another.',
    exits: ['city-map', 'mansion-screening', 'mansion-vanity'],
    hotspots: [
      {
        id: 'draculina',
        label: 'Countess Draculina, by her chaise',
        x: 42,
        y: 64,
        verbs: ['look', 'talk', 'ask', 'flirt'],
      },
      {
        id: 'empty-frames',
        label: 'Gilded frames with nothing in them',
        x: 31,
        y: 36,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'calling-cards',
        label: 'Tray of calling cards',
        x: 91,
        y: 80,
        verbs: ['look', 'take'],
      },
      {
        id: 'fan-letters',
        label: 'Stack of pink fan letters',
        x: 61,
        y: 63,
        verbs: ['look'],
      },
      {
        id: 'bell-pull',
        label: 'Tasselled bell pull',
        x: 88,
        y: 62,
        verbs: ['look', 'use'],
      },
    ],
  },
  'mansion-screening': {
    id: 'mansion-screening',
    label: 'The Screening Room',
    district: 'FANG HEIGHTS',
    floor: 1,
    caption:
      'A private cinema: crimson velvet seats, shelves of labelled video tapes, an old projector and a boxy television on a brass cart, showing an empty armchair and a timecode.',
    exits: ['mansion-parlour'],
    hotspots: [
      {
        id: 'alibi-monitor',
        label: 'Television on a brass cart',
        x: 18,
        y: 32,
        verbs: ['look', 'use', 'photograph'],
      },
      {
        id: 'tape-shelf',
        label: 'Shelves of video tapes',
        x: 40,
        y: 22,
        verbs: ['look', 'take', 'photograph'],
      },
      {
        id: 'silver-bite-sleeve',
        label: 'Framed Silver Bite sleeve, 1994',
        x: 87,
        y: 30,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'screening-projector',
        label: 'Old film projector',
        x: 68,
        y: 37,
        verbs: ['look', 'use'],
      },
    ],
  },
  'mansion-vanity': {
    id: 'mansion-vanity',
    label: 'Draculina’s Dressing Room',
    district: 'FANG HEIGHTS',
    floor: 1,
    caption:
      'Centuries of fashion in glass wardrobes, a white-and-gold vanity with a painted portrait where its mirror should be, a row of little gold-capped jars and a corkboard of instant photographs of dresses on an empty chair.',
    exits: ['mansion-parlour'],
    hotspots: [
      {
        id: 'portrait-vanity',
        label: 'Vanity with a portrait for a mirror',
        x: 65,
        y: 40,
        verbs: ['look', 'use', 'photograph'],
      },
      {
        id: 'foundation-jars',
        label: 'Gold-capped foundation jars',
        x: 66,
        y: 77,
        verbs: ['look', 'take', 'photograph'],
      },
      {
        id: 'photo-board',
        label: 'Corkboard of instant photographs',
        x: 90,
        y: 40,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'fashion-archive',
        label: 'Wardrobes of every century',
        x: 18,
        y: 35,
        verbs: ['look'],
      },
      {
        id: 'jewel-coffin',
        label: 'Coffin-shaped jewellery box',
        x: 89,
        y: 85,
        verbs: ['look', 'take'],
      },
    ],
  },
  'hot-tub': {
    id: 'hot-tub',
    label: 'The Losers’ Lounge',
    district: 'MOTEL ROW',
    floor: 0,
    caption:
      'Behind the Last Call Motor Lodge, a fenced concrete deck and a big round hot tub steaming under half-dead patio lights. A plywood sign: LOSERS’ LOUNGE, AUDITIONS NIGHTLY. Above the fence, the steel stairs climb to the balcony and Room 205.',
    exits: ['city-map'],
    hotspots: [
      {
        id: 'vespa',
        label: 'Dr. Vespa Vane, in the tub',
        x: 40,
        y: 60,
        verbs: ['look', 'talk', 'ask', 'flirt'],
      },
      {
        id: 'blobzo',
        label: 'Blobzo, mostly in the tub',
        x: 57,
        y: 60,
        verbs: ['look', 'talk', 'ask', 'flirt'],
      },
      {
        id: 'tub',
        label: 'The hot tub',
        x: 35,
        y: 70,
        verbs: ['look', 'use', 'photograph'],
      },
      {
        id: 'headshot-board',
        label: 'Corkboard of hopefuls’ headshots',
        x: 14,
        y: 50,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'ice-cooler',
        label: 'Cooler of motel ice',
        x: 75,
        y: 60,
        verbs: ['look', 'take'],
      },
      {
        id: 'motel-stairs',
        label: 'Stairs up to the balcony',
        x: 76,
        y: 24,
        verbs: ['look', 'photograph'],
      },
    ],
  },
}

export const CHAPTER_FOUR_TOPICS: Record<string, string> = {
  'night-creatures': 'Night Creatures, 1986',
  'the-makeup': 'The greasepaint on the knife',
  draculina: 'Countess Draculina',
  'countess-alibi': '“On camera all night”',
  'silver-bite': 'Silver Bite, 1994',
  'her-face': 'Her face, since 1890',
  'leaked-interview': 'Vespa’s 2006 interview',
  unmarketable: '“Unmarketable”, 2017',
  'tub-night': 'What the hot tub saw',
  'on-camera': 'Where the Countess was all night',
  'harker-file-four': 'Harker File #4',
  'silver-findings': 'What the hill turned up',
}

export const CHAPTER_FOUR_EVIDENCE: Record<string, string> = {
  'billing-1986':
    'Night Creatures reissue: Cleo’s 1986 royalty barcode under a silver launch decal',
  'no-shade':
    'Pappatra No. 0, “the shade for people with no shade”: the greasepaint on the knife',
  'alibi-tape':
    'The mansion tape: an empty armchair, her voice and an unbroken timecode, 9 p.m. to dawn',
  'tub-statement':
    'Vespa and Blobzo, in the tub all night: nobody took the stairs to 205, only the ice bucket went up',
  'shade-accounts':
    'No. 0 standing orders: Fang Heights since 1964, a Motel Row post box since 1965',
  'alibi-still': 'A still of the tape: the armchair, 3:10 a.m., still empty',
  'tour-insert':
    'Silver Bite, 1994: a torn tour insert, every date stamped CANCELLED BY MANAGEMENT',
  'telegram-1986':
    'Telegram, 1986: “TOO OLD-FASHIONED FOR MUSIC TELEVISION. STOP.”',
  'empty-dresses':
    'Forty years of instant photos: dresses on an empty chair, never the woman in them',
  'harker-file-4': 'Harker File #4: the Night Creatures reissue',
}

export const CHAPTER_FOUR_ITEMS: Record<string, string> = {
  'hand-steamer': 'Cleo’s hand steamer',
  'motel-ice': 'A scoop of motel ice',
  'printers-proof': 'Vespa’s 1986 printer’s proof',
  'comeback-invite': 'A 2006 comeback-party invitation',
}

export const CHAPTER_FOUR_GRACES: Record<
  string,
  { name: string; max: number }
> = {
  cleo: { name: 'Cleo Pappatra', max: 1 },
  draculina: { name: 'Countess Draculina', max: 1 },
  vespa: { name: 'Dr. Vespa Vane', max: 1 },
  blobzo: { name: 'Blobzo', max: 1 },
}

/** Who answers which Chapter Four topic (merged into availableTopics). */
export const CHAPTER_FOUR_TOPIC_TARGETS: Record<string, string[]> = {
  cleo: [
    'night-creatures',
    'the-makeup',
    'draculina',
    'silver-bite',
    'iris-neck',
  ],
  draculina: [
    'on-camera',
    'her-face',
    'silver-bite',
    'night-creatures',
    'iris-neck',
    'iris-tattoo',
  ],
  vespa: [
    'leaked-interview',
    'night-creatures',
    'tub-night',
    'countess-alibi',
    'iris-neck',
  ],
  blobzo: [
    'unmarketable',
    'tub-night',
    'draculina',
    'countess-alibi',
    'iris-tattoo',
  ],
  'odette-ghost': [
    'harker-file-four',
    'silver-findings',
    'the-makeup',
    'countess-alibi',
  ],
  'violet-ghost': ['silver-findings', 'countess-alibi'],
  nico: ['on-camera', 'silver-findings'],
}

/** Flags that only the mature edition can set (romance payoffs). */
export const CHAPTER_FOUR_MATURE_HOTSPOTS: readonly string[] = []
export const CHAPTER_FOUR_MATURE_FLAGS = ['tub-dip', 'countess-matinee']

/**
 * Chapter Four's own Sierra score: ninety-four points in the mature edition,
 * for Silver Bite's 1994, and ninety in the general edition. Like the other
 * chapters, it is derived from evidence and flags, so saves need no field.
 */
export const CHAPTER_FOUR_SCORE_TABLE: Array<{
  key: string
  points: number
  mature?: true
  /** Flags that earn the same points: a romance's friendship alternate. */
  alt?: readonly string[]
}> = [
  { key: 'billing-1986', points: 8 },
  { key: 'no-shade', points: 8 },
  { key: 'alibi-tape', points: 8 },
  { key: 'tub-statement', points: 8 },
  { key: 'cleo-met', points: 2 },
  { key: 'countess-met', points: 2 },
  { key: 'vespa-met', points: 1 },
  { key: 'blobzo-met', points: 1 },
  { key: 'atelier-access', points: 3 },
  { key: 'mansion-invite', points: 3 },
  { key: 'vanity-access', points: 3 },
  { key: 'decal-lifted', points: 2 },
  { key: 'shade-accounts', points: 3 },
  { key: 'alibi-still', points: 2 },
  { key: 'tour-insert', points: 3 },
  { key: 'telegram-1986', points: 2 },
  { key: 'empty-dresses', points: 2 },
  { key: 'harker-file-4', points: 4 },
  { key: 'billing-restored', points: 3 },
  { key: 'countess-portrait', points: 2 },
  { key: 'vespa-portrait', points: 2 },
  { key: 'blobzo-solid', points: 2 },
  { key: 'vespa-heard', points: 3 },
  { key: 'blobzo-heard', points: 3 },
  { key: 'invite-kept', points: 2 },
  { key: 'ghosts-heard-silver', points: 2 },
  { key: 'chapter-four-filed', points: 6 },
  { key: 'tub-dip', points: 2, mature: true, alt: ['friend-vespa'] },
  {
    key: 'countess-matinee',
    points: 2,
    mature: true,
    alt: ['friend-draculina'],
  },
]

export function chapterFourMaxScore(
  audience: 'general' | 'mature' = 'mature',
): number {
  return CHAPTER_FOUR_SCORE_TABLE.filter(
    (row) => audience === 'mature' || !row.mature,
  ).reduce((sum, row) => sum + row.points, 0)
}

export function chapterFourScore(
  state: CaseState,
  audience: 'general' | 'mature' = 'mature',
): number {
  return CHAPTER_FOUR_SCORE_TABLE.reduce(
    (sum, row) =>
      (audience === 'mature' || !row.mature) &&
      (state.evidence.includes(row.key) ||
        state.flags.includes(row.key) ||
        !!row.alt?.some((flag) => state.flags.includes(flag)))
        ? sum + row.points
        : sum,
    0,
  )
}

/** The four threads, in the words Norb uses. */
const REQUIRED_NAMES: Record<(typeof CHAPTER_FOUR_REQUIRED)[number], string> = {
  'billing-1986': 'Cleo’s 1986 billing',
  'no-shade': 'the makeup on the knife',
  'alibi-tape': 'the tape',
  'tub-statement': 'the hot tub’s statement',
}

export function missingChapterFourClues(state: CaseState): string[] {
  return CHAPTER_FOUR_REQUIRED.filter(
    (clue) => !state.evidence.includes(clue),
  ).map((clue) => REQUIRED_NAMES[clue])
}

function listOf(parts: readonly string[]): string {
  if (parts.length < 2) return parts.join('')
  return parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1)!
}

/** Every wrong combination gets a joke, Chapter Four edition. */
export const CHAPTER_FOUR_WRONG_ITEM: Record<string, Record<string, string>> = {
  'hand-steamer': {
    cleo: 'Cleo: Steam ME, darling? I have been pressed by experts. Use it on something with a crease.',
    draculina:
      'Draculina: Steam? On linen? Darling, I am wearing nineteen-sixty-four. It does not crease. It obeys.',
    vespa:
      'Vespa: My wings are already damp, sweetie. Any more and I’ll be a moth.',
    blobzo: 'Blobzo: Ooh, warm! No, wait, I’m going runny. Stop, stop!',
    nico: 'Norb: Point that at me and I will resign.',
    'alibi-monitor':
      'Iris steams the television. It fogs up and goes on showing an empty chair. Norb: You have made the alibi humid, Iris. Not wrong.',
    'portrait-vanity':
      'Iris steams the portrait. The oil paint glistens and the painted Countess looks, if anything, smugger.',
    tub: 'Iris adds steam to the hot tub. The hot tub has plenty, thanks.',
  },
  'motel-ice': {
    vespa:
      'Vespa: Ice? Darling, I’m cold-blooded. I’d be dead by the second cube.',
    cleo: 'Cleo: Put that down before it touches the linen.',
    draculina:
      'Draculina: Motel ice. How rustic. I’ll have it framed with the other things I’ll never use.',
    tub: 'Iris drops a cube in the tub. It is gone before it lands. So, very nearly, is Blobzo.',
    nico: 'Norb: That ice has been in a motel cooler, Iris. It has a criminal record.',
    'odette-ghost':
      'Odette: Ice from the motel, darling? I have had quite enough of the ice from the motel.',
    'violet-ghost':
      'Violet: Honey, the last bucket of motel ice that came up here was the worst thing that ever happened to me.',
  },
  'printers-proof': {
    vespa:
      'Vespa: Keep it, sweetie. I’ve looked at it every day for forty years. It’s someone else’s turn.',
    draculina:
      'Draculina: Night Creatures. Cleo’s little sabbatical. Was she on it? I genuinely forget, darling, and I forget so little.',
    nico: 'Norb: A proof is evidence. I will read it over your shoulder at a respectful distance.',
  },
  'comeback-invite': {
    cleo: 'Cleo: Her 2006 party. I went. She seated me next to the coffin. Not in it, darling. Next to it.',
    vespa:
      'Vespa: Oh, the comeback party! I wasn’t invited. I went anyway. I was on the ceiling most of the night.',
    nico: 'Norb: An engraved card. Engraving is a surface. Keep it in the pocket you do not use for food.',
  },
}

const NARRATOR_TAKE =
  'Iris reaches for it. Norb clears his throat in a way that means grand larceny.'

function add(list: string[], value: string): void {
  if (!list.includes(value)) list.push(value)
}
function drop(list: string[], value: string): void {
  const index = list.indexOf(value)
  if (index >= 0) list.splice(index, 1)
}
function has(state: CaseState, value: string): boolean {
  return (
    state.evidence.includes(value) ||
    state.flags.includes(value) ||
    state.inventory.includes(value)
  )
}
function done(state: CaseState, line: string): CaseResult {
  return {
    state: { ...state, transcript: [...state.transcript, line] },
    line,
    changed: true,
  }
}
function refuse(state: CaseState, line: string): CaseResult {
  return { state, line, changed: false }
}
function thank(
  state: CaseState,
  who: 'cleo' | 'draculina' | 'vespa' | 'blobzo',
): void {
  const max = CHAPTER_FOUR_GRACES[who]!.max
  state.gratitude[who] = Math.min(max, (state.gratitude[who] ?? 0) + 1)
}

/** Any Chapter Four clue the ghosts and Norb can react to. */
function hasSilverFindings(state: CaseState): boolean {
  return [
    ...CHAPTER_FOUR_REQUIRED,
    'shade-accounts',
    'tour-insert',
    'telegram-1986',
    'empty-dresses',
  ].some((clue) => state.evidence.includes(clue))
}

/** Topics that open whenever a Chapter Four clue lands in the notebook. */
function noteFindings(state: CaseState): void {
  if (hasSilverFindings(state)) add(state.topics, 'silver-findings')
  if (state.evidence.includes('billing-1986'))
    add(state.topics, 'night-creatures')
  if (state.evidence.includes('tour-insert')) add(state.topics, 'silver-bite')
}

function finish(state: CaseState, line: string): CaseResult {
  noteFindings(state)
  return done(state, line)
}

/** The tape, however Iris comes to see it. */
const THE_TAPE =
  'Nine p.m.: an empty high-backed crimson armchair by candlelight, and the Countess’s voice reading Byron to the room. Nobody in the chair. The timecode runs on without a single break until 6:12 a.m., when the voice says, “Goodnight, darlings,” and the candles go out.'

/** Cleo puts her loupe to the knife: Pappatra No. 0. */
const NO_SHADE =
  'Pappatra Number Zero. I mixed it in 1964 for the Beach Hex set, for the ones the cameras could not find, and I relaunched it in 1986 when I needed a business more than a band. The shade for people with no shade, darling. For the ones who don’t show up in a mirror, and the ones who don’t show up at all.'

/**
 * Chapter Four answers to Ask. Returns null for a target/topic pair this
 * chapter does not own, so the earlier chapters can answer instead.
 */
export function chapterFourInterview(
  state: CaseState,
  next: CaseState,
  target: string,
  topic: string,
): CaseResult | null {
  const iris = state.actor === 'iris'
  switch (target + ':' + topic) {
    case 'draculina:on-camera': {
      const missing = missingChapterFourClues(next)
      if (missing.length)
        return refuse(
          state,
          'Draculina: Darling, a lady does not account for her evening to a girl who hasn’t done her homework. Come back when you know where everybody ELSE was. Norb: We still need ' +
            listOf(missing) +
            '.',
        )
      next.ending = CHAPTER_FOUR_ENDING
      add(next.flags, 'chapter-four-filed')
      add(next.topics, 'on-camera')
      return done(
        next,
        'Draculina: Where was I? Here, darling. On camera. All night. She pats the empty velvet seat beside her as the tape plays it again: the armchair, the candles, her voice and the timecode. Draculina: Fang Heights, nine until dawn, and the whole city has watched it twice. Iris: Cleo says Number Zero is made for people who don’t show up in a mirror. Draculina: Darling, everyone who matters wears Number Zero. Norb: Cleo’s billing was buried by a reissue, the makeup on the knife is a shade for people with no shade, and two witnesses in the hot tub watched nobody climb the stairs. And on the evidence, the Countess was on camera at Fang Heights from nine until dawn. The shade is for people with no shade, Iris, and yet the vampire seems cleared. Chapter Four is filed. Next, the convention.',
      )
    }
    case 'draculina:her-face':
      add(next.flags, 'vanity-access')
      return finish(
        next,
        'Draculina: My face? I last saw it in 1890, in a puddle, by accident. Everyone tells me it’s wonderful. Everyone is very scared of me, so who can say. Come and see my dressing room, darling, it’s where I keep the portraits. People paint me. Cameras sulk.',
      )
    case 'draculina:silver-bite':
      return finish(
        next,
        has(next, 'tour-insert')
          ? 'Draculina: Cancelled by management. She smiles with every one of her teeth. Draculina: Management was a twenty-six-year-old girl with a clipboard and a crush, darling. I was creative, they were different, and the press release said amicable. It was amicable. I was very nice about it. Ask anyone who’s still around.'
          : 'Draculina: Silver Bite. 1994. Grunge, darling. Everyone looked like a wet cardigan. They let me go for creative differences, and in 2006 they begged me back on worse terms. I said yes, because I am generous. Write that down.',
      )
    case 'draculina:night-creatures':
      return finish(
        next,
        'Draculina: Cleo’s little sabbatical! She went off to sell lipstick and the band got lasers. I sent flowers. Lilies. She’ll tell you they were for a funeral. They were for a funeral, darling. Hers, professionally.',
      )
    case 'draculina:iris-neck':
      return finish(
        next,
        'Draculina: Who did THAT? Sloppy. Two bites where one would do, and no follow-through. Tell your boyfriend to call me, darling. For pointers.',
      )
    case 'draculina:iris-tattoo':
      return finish(
        next,
        'Draculina: Is that our logo? On your lower back? Darling, that’s the sweetest, saddest thing I have seen since the Hindenburg.',
      )
    case 'cleo:night-creatures':
      if (has(next, 'billing-1986') && !has(next, 'billing-restored')) {
        add(next.flags, 'billing-restored')
        thank(next, 'cleo')
        return finish(
          next,
          'Cleo looks at the barcode for a long time, then signs the photograph across the corner like a contract. Cleo: Forty years they called it a fashion sabbatical. It was a reissue and a sticker. I will have it on every pressing by spring, darling, and my lawyers will have it by Tuesday. That is one I owe you.',
        )
      }
      return finish(
        next,
        has(next, 'billing-restored')
          ? 'Cleo: My barcode is on file, my lawyers are delighted and I am, for the first time since 1986, slightly cheerful. Do not tell anyone.'
          : 'Cleo: Night Creatures. Lasers, darling, and shoulder pads you could land a jet on. I sang on four tracks and designed every costume, and the reissue says I was on a fashion sabbatical. My royalty barcode was on the original sleeve. Somebody put a sticker on my income.',
      )
    case 'cleo:the-makeup':
      add(next.evidence, 'no-shade')
      return finish(
        next,
        'Cleo takes a brass loupe to Iris’s photograph of the knife and looks at the hilt for a long, silent minute. Cleo: ' +
          NO_SHADE +
          ' Who buys it is in my order book, and my order book is in the back.',
      )
    case 'cleo:draculina':
      add(next.flags, 'mansion-invite')
      return finish(
        next,
        'Cleo picks up a gold telephone and dials without looking. Cleo: Darling. It’s Cleo. ...Yes, still alive, in my way. I am sending you two journalists, one presentable. ...She hangs up. Cleo: You’re expected at Fang Heights. Don’t eat anything she offers, and don’t believe anything she compliments.',
      )
    case 'cleo:silver-bite':
      return finish(
        next,
        'Cleo: 1994. They dropped the Countess for creative differences, which meant she wanted billing and the masters and her manager wanted her in a cupboard. She came back in 2006 on worse terms and smiled the whole time. She is very good at smiling, darling. I am very good at noticing.',
      )
    case 'cleo:iris-neck':
      return finish(
        next,
        'Cleo: A bite on the neck and a plaster on the bite. Darling, in my day we wore a scarf and lied. It was more elegant.',
      )
    case 'vespa:leaked-interview':
      add(next.flags, 'vespa-heard')
      add(next.topics, 'tub-night')
      return finish(
        next,
        'Vespa rubs her hands together. Vespa: 2006! A journalist asked if I ever got tired of the franchise, and I said, darling, I have four thousand eyes and I am tired with every one of them. They printed the tired part. Somebody sent it to every paper in town with a bow on it. I went to television, where they like a woman with opinions and compound eyes.',
      )
    case 'vespa:night-creatures':
      if (has(next, 'printers-proof') || has(next, 'billing-1986'))
        return finish(
          next,
          'Vespa: My decal on Cleo’s barcode. I was the new girl, sweetie. I didn’t ask whose barcode. I should have asked.',
        )
      add(next.inventory, 'printers-proof')
      add(next.evidence, 'billing-1986')
      return finish(
        next,
        'Vespa: Night Creatures, my first sleeve. She digs a laminated card out of her towel. Vespa: The 1986 printer’s proof. Cleo’s royalty barcode, bottom corner, clear as day. On the reissue they stuck my launch decal right over it, a big silver star with my face in it. I kept this for forty years. Guilt, darling. It laminates beautifully. Norb: A barcode under a sticker. Somebody kept a woman’s royalties for forty years with a piece of shiny paper.',
      )
    case 'vespa:tub-night':
      if (!has(next, 'vespa-heard'))
        return refuse(
          state,
          'Vespa: The night of? Sweetie, you haven’t even asked about ME yet. I am a star. We do the career first, then the murders.',
        )
      add(next.evidence, 'tub-statement')
      return finish(
        next,
        'Vespa: We were in this tub from ten until the sun came up. I see in every direction at once, darling, and that staircase is in all of them. Nobody climbed to 205 all night. The only thing that went up was the ice bucket, at the double clank, all by itself. Floating. I assumed it was Blobzo. Blobzo: It wasn’t me! Vespa: And the steam rolling up the stairs, thickest we ever had. Blobzo: That WAS me. I was nervous.',
      )
    case 'vespa:countess-alibi':
      add(next.evidence, 'alibi-tape')
      return finish(
        next,
        'Vespa: Her publicist couriered the tape to my show at four in the morning. I aired forty seconds between the psychic and the knife ad. Here’s my station log, sweetie. ' +
          THE_TAPE +
          ' Norb: An alibi with a timecode, logged by a television station. That is a better alibi than most of the living have.',
      )
    case 'vespa:iris-neck':
      return finish(
        next,
        'Vespa: Oh, a hickey! I can see it from eleven angles. Your boyfriend favours the left, sweetie.',
      )
    case 'blobzo:unmarketable':
      add(next.flags, 'blobzo-heard')
      add(next.topics, 'tub-night')
      return finish(
        next,
        'Blobzo wobbles indignantly. Blobzo: Unmarketable! In 2017! They said idols have to hold a shape. I said I hold LOTS of shapes. They took me off the photocards and the fans made their own, with me on every one. I have two million followers and a cooking channel. I am very marketable, I just don’t stay in the box.',
      )
    case 'blobzo:tub-night':
      if (!has(next, 'blobzo-heard'))
        return refuse(
          state,
          'Blobzo: That night? Ooh, I’ll tell you everything! After you ask about me. Ask about me first. Please? Nobody ever asks about me first.',
        )
      add(next.evidence, 'tub-statement')
      return finish(
        next,
        'Blobzo: We were right here all night, me and Vespa. Nobody went up those stairs, I would’ve seen, I was facing them, I’m facing every way. Just the ice bucket, at the double clank. It went up all by itself, bobbing like a duck. And then the steam got really thick. That was me. I get nervous around murder.',
      )
    case 'blobzo:draculina':
      if (has(next, 'invite-kept'))
        return finish(
          next,
          'Blobzo: The Countess? She’s scary! She’s nice to me. That’s the scary part.',
        )
      add(next.flags, 'invite-kept')
      add(next.flags, 'mansion-invite')
      add(next.inventory, 'comeback-invite')
      return finish(
        next,
        'Blobzo reaches inside herself and pulls out a sticky engraved card. Blobzo: Her 2006 comeback party! Plus one! It never expired. She says invitations are forever, which is either romantic or a threat. Take it! Show it at the door, they’ll let you right in.',
      )
    case 'blobzo:countess-alibi':
      return finish(
        next,
        'Blobzo: We watched it on Vespa’s show, on the little TV by the cooler! A chair, all night. Very relaxing. I fell asleep and slid into the filter.',
      )
    case 'blobzo:iris-tattoo':
      return finish(
        next,
        'Blobzo: You have the logo on your BACK? I had it on my front once. It sank.',
      )
    case 'odette-ghost:harker-file-four':
      add(next.evidence, 'harker-file-4')
      add(next.evidence, 'billing-1986')
      add(next.topics, 'night-creatures')
      return finish(
        next,
        iris
          ? 'Odette: File Four, darling: Night Creatures. When I inherited the catalogue I reissued it, and the reissue needed a launch, and the launch needed a decal. It went where it went. Cleo’s barcode was underneath. I never peeled it off. Violet: You never peel anything off. Odette: I peel off ten percent, darling.'
          : 'Odette: File Four, little man. The Night Creatures reissue, one silver decal and forty years of a royalty nobody collected. Write it down. Do not lick the sleeve.',
      )
    case 'odette-ghost:silver-findings':
      if (has(next, 'alibi-tape'))
        return finish(
          next,
          'Odette, a little too quickly: She was home. She is always home, darling, she is always on camera, I made very sure of that for thirty years. Next question.',
        )
      return finish(
        next,
        'Odette: Cleo, darling? She was too old-fashioned for music television in 1986. She is still too old-fashioned. She is also, I am told, very rich. Some people have no gratitude.',
      )
    case 'odette-ghost:the-makeup':
      return finish(
        next,
        'Odette: Pappatra, darling? Everyone wore Pappatra in 1964. Even the girls you couldn’t see.',
      )
    case 'odette-ghost:countess-alibi':
      return finish(
        next,
        'Odette: On camera all night? Of course she was. Darling, I spent thirty years making sure that woman was never off camera. Violet: That’s not a career, that’s a fixation. Odette: It’s management.',
      )
    case 'violet-ghost:silver-findings':
      add(next.flags, 'ghosts-heard-silver')
      if (has(next, 'tub-statement'))
        return finish(
          next,
          'Violet: The ice came up by itself? Honey, the ice came IN by itself. I heard it, I smelled cold cream, and I never saw a soul carry it. Odette: Nobody tips the ice, darling. Violet: You never tipped anybody.',
        )
      if (has(next, 'no-shade'))
        return finish(
          next,
          'Violet: The shade for people with no shade? My costume kit had a white base, honey, vampire white, from the joke shop. Nothing tan. Odette: Your costume kit was a disgrace. Violet: It was licensed.',
        )
      return finish(
        next,
        'Violet: A couture house and a mansion on the hill? You get all the glamour and I get Room 205 for eternity. Bring me a dress next time. Something I can haunt in.',
      )
    case 'violet-ghost:countess-alibi':
      return finish(
        next,
        'Violet: On camera all night. Honey, I played her for one night, cape and accent and all, and even I would want an alibi. The accent’s mostly vowels. The cape is mostly cape.',
      )
    case 'nico:on-camera': {
      const missing = missingChapterFourClues(next)
      return finish(
        next,
        missing.length
          ? 'Norb: The Countess will tell us where she was when we can show her where everybody else was. We need ' +
              listOf(missing) +
              '. Then we ask her, on her own chaise.'
          : 'Norb: The billing, the makeup, the tape and the hot tub. Go and ask the Countess where she was all night, Iris. I will stand on the towel and not look at the frames.',
      )
    }
    case 'nico:silver-findings':
      return finish(
        next,
        has(next, 'shade-accounts')
          ? 'Norb: Two standing orders for a shade made for people with no shade: one up the hill, one in a post box on Motel Row. I underline neither. A shade is a clue to a face, Iris, not to a hand.'
          : has(next, 'billing-1986')
            ? 'Norb: A woman’s royalties buried under a sticker for forty years. That is a grudge with a barcode. It is not yet a murderer, and I will not print it as one.'
            : 'Norb: A couture house, a hot tub and a mansion. Three places with excellent motives and terrible lighting. Keep looking, Iris.',
      )
  }
  return null
}

const CHAPTER_FOUR_HOTSPOTS = new Set(
  Object.values(CHAPTER_FOUR_ROOMS).flatMap((room) =>
    room.hotspots.map((hotspot) => hotspot.id),
  ),
)

/** Chapter Four answers to Look, Take, Use, Photograph and Talk. */
export function chapterFourVerb(
  state: CaseState,
  next: CaseState,
  verb: Verb,
  target: string,
): CaseResult | null {
  if (!CHAPTER_FOUR_HOTSPOTS.has(target)) return null
  const iris = state.actor === 'iris'
  if (verb === 'look') {
    switch (target) {
      case 'cleo':
        return finish(
          next,
          'Iris: Seventy if she’s a day and three thousand if she’s a minute: aged linen bandages, a lapis couture sheath, a gold collar and a fountain pen she holds like a sceptre. She has noticed my shoes and forgiven nothing.',
        )
      case 'night-creatures-sleeve':
        add(next.topics, 'night-creatures')
        if (has(state, 'decal-lifted'))
          return finish(
            next,
            'Iris: The silver star is curling off the corner, and under it a little printed barcode: ROYALTY, C. PAPPATRA. That is a picture.',
          )
        if (!iris)
          return finish(
            next,
            'Norb: A 1986 sleeve, a reissue, and a sticker in exactly the corner where a royalty barcode goes. A sticker is a lid, Iris. Steam lifts lids.',
          )
        return finish(
          next,
          'Iris: Night Creatures, 1986: chrome, lasers and a fly woman in shoulder pads. A glossy silver star decal is stuck over the bottom corner, with Vespa’s face in it.',
        )
      case 'cosmetics-counter':
        add(next.topics, 'the-makeup')
        return finish(
          next,
          'Iris: Gold-capped jars in every skin shade on earth and a few that aren’t. The tester for No. 0 is missing. A little card says ASK MADAME.',
        )
      case 'garment-steamer':
        return finish(
          next,
          has(state, 'hand-steamer')
            ? 'Iris: A big chrome steamer on wheels. Its little hand-held cousin is in my coat.'
            : 'Iris: A big chrome garment steamer on wheels, puffing away, and clipped to its side a little hand-held one. Steam lifts creases. And stickers, probably.',
        )
      case 'mannequins':
        return finish(
          next,
          'Iris: Three mannequins in towering pleated linen and gold collars. They look more alive than half the people at the convention.',
        )
      case 'costume-archive':
        return finish(
          next,
          'Iris: Garment bags on rolling racks, tagged by year: 1964, 1974, 1986. Sequins, chrome and linen glint through the plastic. Every label says PROPERTY OF C. PAPPATRA.',
        )
      case 'order-book':
        add(next.topics, 'the-makeup')
        if (!iris)
          return finish(
            next,
            'Norb: An order book with a swatch glued beside every shade. Page for No. 0, a little tan square. I have looked at that hilt every night this week, Iris. Photograph the page.',
          )
        return finish(
          next,
          'Iris: A fat leather order book on a lectern. Every shade has a little square of greasepaint glued beside it and a list of standing orders underneath. No. 0 has two.',
        )
      case 'greasepaint-wall':
        return finish(
          next,
          'Iris: A hundred round tins of greasepaint, porcelain to deep brown, all labelled. All but one on the end: tan, unlabelled, nearly empty.',
        )
      case 'telegram':
        return finish(
          next,
          'Iris: A yellowed telegram in a black frame, 1986: TOO OLD-FASHIONED FOR MUSIC TELEVISION. STOP. THANK YOU FOR YOUR SERVICE. STOP. Cleo has framed it the way some people frame a diploma.',
        )
      case 'cutting-table':
        return finish(
          next,
          'Iris: Pattern paper, chalk, shears and a bolt of ivory linen. The shears are older than the city.',
        )
      case 'draculina':
        return finish(
          next,
          'Iris: Porcelain skin, a razor-sharp black bob, red lipstick, two neat fangs and a 1960s starlet coat with the collar up. She looks twenty, sits like a queen and smiles like she’s already decided which table you’re sitting at in the cafeteria.',
        )
      case 'empty-frames':
        return finish(
          next,
          'Iris: A row of gorgeous gilded frames with nothing in them but damask. Draculina: Mirrors are so judgemental, darling. I had them all taken out in 1890.',
        )
      case 'calling-cards':
        return finish(
          next,
          'Iris: An ivory tray of engraved calling cards: COUNTESS DRACULINA, AT HOME. Just that. Always at home.',
        )
      case 'fan-letters':
        return finish(
          next,
          'Iris: A teetering stack of pink fan letters. The top one is from 1971 and still unopened. Draculina: I read them on the anniversary of their sending. It builds suspense.',
        )
      case 'bell-pull':
        return finish(
          next,
          'Iris: A tasselled bell pull by the dressing-room door. Somewhere in the house, presumably, a bell.',
        )
      case 'alibi-monitor':
        if (!iris)
          return finish(
            next,
            'Norb: A television, a tape deck and a timecode. A tape is a witness that cannot change its story, Iris. Play it from the beginning.',
          )
        return finish(
          next,
          has(state, 'tape-played')
            ? 'Iris: The armchair again. Still empty. Still candlelit. Still very much her voice.'
            : 'Iris: A boxy old television on a brass cart, showing an empty crimson armchair in candlelight and a white timecode in the corner. A tape is waiting in the deck.',
        )
      case 'tape-shelf':
        return finish(
          next,
          'Iris: Floor-to-ceiling video tapes, every spine labelled in silver ink: SCREEN TEST 1964, AWARDS 1986, MONSTRIQUE MANOR 1999, and a whole shelf of white spines that just say HOME.',
        )
      case 'silver-bite-sleeve':
        add(next.topics, 'silver-bite')
        return finish(
          next,
          'Iris: Silver Bite, 1994: rain-soaked motel photos, very grunge. A torn paper tour insert is tucked in the frame, every date stamped with the same red word.',
        )
      case 'screening-projector':
        return finish(
          next,
          'Iris: An old film projector on a pedestal, pointed at a pull-down screen, a reel still threaded.',
        )
      case 'portrait-vanity':
        return finish(
          next,
          'Iris: A white-and-gold vanity. Where the mirror should be, an oil portrait of the Countess in the same pose she’d be in if she could sit and look. She has been doing her makeup by portrait since 1890.',
        )
      case 'foundation-jars':
        add(next.topics, 'the-makeup')
        return finish(
          next,
          'Iris: A neat row of little gold-capped jars, one open: a warm tan greasepaint. The lids say PAPPATRA.',
        )
      case 'photo-board':
        return finish(
          next,
          'Iris: A corkboard of instant photographs: a Dior coat on an empty chair, a beaded flapper dress on an empty chair, forty years of outfits on an empty chair. Never the woman wearing them.',
        )
      case 'fashion-archive':
        return finish(
          next,
          'Iris: Glass wardrobes of every century: a 1700s ball gown, a 1920s flapper dress, a 1960s mod coat, a 1990s slip dress. She has kept everything, darling. Everything.',
        )
      case 'jewel-coffin':
        return finish(
          next,
          'Iris: A coffin-shaped jewellery box, open, pearls spilling out like it’s been robbed by somebody very relaxed.',
        )
      case 'vespa':
        return finish(
          next,
          'Iris: A fly head with huge red compound eyes, curling antennae, pink lipstick on tidy mandibles and wings folded down her back, in a chrome power suit she has absolutely worn into the hot tub. She is watching me from every angle at once.',
        )
      case 'blobzo':
        return finish(
          next,
          'Iris: Bubblegum-pink goo in a cheerful womanly shape, heart-shaped sunglasses on top, a rubber duck floating somewhere inside her. She is about forty percent in the tub and sixty percent tub.',
        )
      case 'tub':
        return finish(
          next,
          'Iris: A big round hot tub, chipped turquoise tiles, steam like a fog machine and a faint pink tint that is probably Blobzo.',
        )
      case 'headshot-board':
        add(next.topics, 'unmarketable')
        return finish(
          next,
          'Iris: Dog-eared headshots of every hopeful in the losers’ lounge: a banshee, a gill-man, a woman who is mostly hair. One photocard is pinned in the middle, home-made, of Blobzo, captioned STILL MARKETABLE.',
        )
      case 'ice-cooler':
        return finish(
          next,
          'Iris: A battered red cooler full of motel ice, with a scoop. A sign on the lid: FOR GUESTS. Somebody has added: AND BLOBZO.',
        )
      case 'motel-stairs':
        return finish(
          next,
          'Iris: The steel stairs up to the balcony and Room 205, in full view of the tub. Anyone climbing them would be climbing them in front of an audience.',
        )
    }
    return null
  }
  if (verb === 'take') {
    if (target === 'garment-steamer') {
      if (has(state, 'hand-steamer'))
        return refuse(
          state,
          'Iris: One steamer is plenty. Norb: One steamer is a great deal of steam.',
        )
      add(next.inventory, 'hand-steamer')
      return finish(
        next,
        'Iris unclips the little hand steamer from the big one. Cleo: Bring it back, darling. It is older than your blog.',
      )
    }
    if (target === 'ice-cooler') {
      if (has(state, 'motel-ice'))
        return refuse(
          state,
          'Iris: I’ve got a scoop already, and it’s melting into my pocket.',
        )
      add(next.inventory, 'motel-ice')
      return finish(
        next,
        'Iris scoops a handful of motel ice into a paper cup. Blobzo, wistfully: Ooh. Ice.',
      )
    }
    const jokes: Record<string, string> = {
      'calling-cards':
        'Iris pockets a calling card. Draculina: Darling, those are for leaving, not taking. Iris puts it back.',
      'tape-shelf':
        'Draculina, from the parlour: I count them, darling. Every night.',
      'foundation-jars':
        'Draculina: Four hundred dollars a jar, darling, and it’s made for a complexion you don’t have. Put it down.',
      'jewel-coffin':
        'Iris lifts a string of pearls. The coffin lid slams on her fingers. Norb: Even the furniture here has opinions.',
    }
    return refuse(state, jokes[target] ?? NARRATOR_TAKE)
  }
  if (verb === 'photograph') {
    switch (target) {
      case 'night-creatures-sleeve':
        if (!has(state, 'decal-lifted'))
          return refuse(
            state,
            'Iris photographs the sleeve. Vespa’s silver star smiles back. Norb: A fine picture of a sticker. What is under it, Iris?',
          )
        add(next.evidence, 'billing-1986')
        return finish(
          next,
          'Iris photographs the corner: ROYALTY CODE 1986, C. PAPPATRA, VOCALS AND WARDROBE. Norb: A barcode under a launch decal on a reissue. Somebody kept a woman’s royalties for forty years with a piece of shiny paper.',
        )
      case 'cosmetics-counter':
        return finish(
          next,
          'Iris: Click. A rainbow of skin, and a gap where No. 0 should be.',
        )
      case 'mannequins':
        return finish(
          next,
          'Iris: Click. Linen, gold and attitude. These are going on the blog whether Norb likes it or not.',
        )
      case 'costume-archive':
        return finish(
          next,
          'Iris: Click. Three decades of costumes, and every label says she owns them.',
        )
      case 'order-book':
        add(next.evidence, 'no-shade')
        add(next.evidence, 'shade-accounts')
        return finish(
          next,
          'Iris photographs the page: PAPPATRA No. 0, SINCE 1964, “THE SHADE FOR PEOPLE WITH NO SHADE”, a little tan swatch the colour of the knife’s hilt, and two standing orders. FANG HEIGHTS, MONTHLY, SINCE 1964. P.O. BOX 13, MOTEL ROW, CASH, SINCE 1965. Norb: That is the shade on the hilt. Two buyers. Underline neither.',
        )
      case 'greasepaint-wall':
        return finish(
          next,
          'Iris: Click. A hundred shades and one nobody bothered to name. Norb: Cleo will know its name, Iris. Or her book will.',
        )
      case 'telegram':
        add(next.evidence, 'telegram-1986')
        return finish(
          next,
          'Iris photographs the telegram: TOO OLD-FASHIONED FOR MUSIC TELEVISION. STOP. Cleo, from the curtain: Frame that one too, darling. It’s my favourite review.',
        )
      case 'empty-frames':
        return finish(
          next,
          'Iris: Click. Frames photograph perfectly. It’s only mirrors she has a problem with.',
        )
      case 'alibi-monitor':
        if (!has(state, 'tape-played'))
          return refuse(
            state,
            'Iris photographs the screen: a paused armchair and a frozen timecode. Norb: A picture of a pause, Iris. Play the tape.',
          )
        add(next.evidence, 'alibi-still')
        return finish(
          next,
          'Iris photographs the screen at 3:10 a.m.: the armchair, the candles, the timecode. Empty. Draculina, from the doorway: That’s my good side, darling.',
        )
      case 'tape-shelf':
        return finish(
          next,
          'Iris: Click. A whole shelf of white spines labelled HOME. She records a lot of evenings in.',
        )
      case 'silver-bite-sleeve':
        add(next.evidence, 'tour-insert')
        add(next.topics, 'silver-bite')
        return finish(
          next,
          'Iris photographs the torn tour insert: SILVER BITE WORLD TOUR 1994, twenty-two dates, and every one stamped CANCELLED BY MANAGEMENT in red. Norb: Somebody wanted her very much at home, Iris, and very much off the stage.',
        )
      case 'portrait-vanity':
        return finish(
          next,
          'Iris: Click. A photograph of a painting of a woman who can’t see either. Norb: That is three removes from a face. I find it restful.',
        )
      case 'foundation-jars':
        add(next.evidence, 'no-shade')
        return finish(
          next,
          'Iris photographs an open jar: PAPPATRA No. 0, “THE SHADE FOR PEOPLE WITH NO SHADE”. A warm, old tan. Norb: The colour of the hilt, Iris. Exactly the colour of the hilt.',
        )
      case 'photo-board':
        add(next.evidence, 'empty-dresses')
        return finish(
          next,
          'Iris photographs the corkboard: forty years of dresses on an empty chair. Norb: She has never once been in her own photograph, Iris. Make a note of how that feels before you make a note of anything else.',
        )
      case 'tub':
        return finish(next, 'Iris: Click. Steam, mostly. And a duck.')
      case 'headshot-board':
        return finish(
          next,
          'Iris: Click. Every hopeful in the lounge, and Blobzo’s home-made photocard right in the middle.',
        )
      case 'motel-stairs':
        return finish(
          next,
          'Iris: Click. From the tub, the whole staircase up to 205 is in the frame. Norb: A staircase in full view of two professional observers. Ask them what they observed.',
        )
    }
    return null
  }
  if (verb === 'talk') {
    switch (target) {
      case 'cleo':
        add(next.flags, 'cleo-met')
        add(next.flags, 'atelier-access')
        add(next.topics, 'night-creatures')
        add(next.topics, 'the-makeup')
        add(next.topics, 'draculina')
        add(next.topics, 'silver-bite')
        add(next.topics, 'iris-neck')
        return finish(
          next,
          iris
            ? 'Cleo: Reporters. In my house. She looks Iris up and down. Cleo: The coat is cheap and the confidence is not. Sit. Not there, that chair is from 1350 BC. The curtain at the back is open to people who ask good questions.'
            : 'Cleo: A small man in gloves who does not touch my linen. Darling, you may be the most civilised person ever to enter this house. Norb: I try. Cleo: Don’t. It shows.',
        )
      case 'draculina':
        add(next.flags, 'countess-met')
        add(next.topics, 'on-camera')
        add(next.topics, 'her-face')
        add(next.topics, 'silver-bite')
        add(next.topics, 'night-creatures')
        add(next.topics, 'iris-neck')
        add(next.topics, 'iris-tattoo')
        return finish(
          next,
          iris
            ? 'Draculina: Oh, a reporter! How brave of you to wear that. She pats the chaise. Draculina: Sit, darling. Everyone wants to know where I was the night poor Odette died. I adore being asked. Ask me last, though. Do everyone else first. It’s more fun for me.'
            : 'Draculina: And you must be the little detective who doesn’t touch anyone. Darling, how restful. We’ll get along. I don’t touch anyone either. Not in daylight.',
        )
      case 'vespa':
        add(next.flags, 'vespa-met')
        add(next.topics, 'leaked-interview')
        add(next.topics, 'night-creatures')
        add(next.topics, 'countess-alibi')
        add(next.topics, 'iris-neck')
        return finish(
          next,
          'Vespa: Press! In the losers’ lounge! Sweetie, sit on the edge, the water’s lovely and only slightly Blobzo. Dr. Vespa Vane, Night Creatures 1986, Back From the Grave until they weren’t, and now three nights a week on channel nine at four a.m.',
        )
      case 'blobzo':
        add(next.flags, 'blobzo-met')
        add(next.topics, 'unmarketable')
        add(next.topics, 'draculina')
        add(next.topics, 'countess-alibi')
        add(next.topics, 'iris-tattoo')
        return finish(
          next,
          'Blobzo: HI! Oh my gosh, hi! I’m Blobzo! Silver Bite, Back From the Grave, Blood Moon for about a week! Sorry, I’m a bit runny tonight, it’s the hot water.',
        )
    }
    return null
  }
  if (verb === 'use') {
    switch (target) {
      case 'night-creatures-sleeve':
        return refuse(
          state,
          has(state, 'decal-lifted')
            ? 'Iris smooths the curling decal back. It curls again. The barcode wants to be seen.'
            : 'Iris picks at the silver star with a fingernail. It has been there since the reissue and has no intention of leaving for a fingernail. Cleo: Steam, darling. Everything comes off with steam. Husbands, stickers.',
        )
      case 'cosmetics-counter':
        return finish(
          next,
          'Iris swatches three testers up her wrist. Cleo: Not that one, darling, that one is for people who have been embalmed. ...I’ll allow it.',
        )
      case 'garment-steamer':
        if (!has(state, 'atelier-access')) {
          add(next.flags, 'atelier-access')
          return finish(
            next,
            'Iris wheels the big steamer through the curtain into the back like she works here. Cleo: Darling, if you are going to break into my atelier, at least steam something on the way.',
          )
        }
        return finish(
          next,
          'Iris steams a mannequin’s pleats. They were already perfect. Cleo: They were already perfect.',
        )
      case 'costume-archive':
        return finish(
          next,
          'Iris unzips 1986: a chrome jumpsuit with shoulders like a bridge, and a label inside, PROPERTY OF C. PAPPATRA, NOT THE STUDIO, NOT EVER.',
        )
      case 'greasepaint-wall':
        return finish(
          next,
          'Iris dabs the unlabelled tan tin onto the back of her hand. It vanishes into her skin like it was never there. Norb: That is either very good makeup or a very bad sign.',
        )
      case 'cutting-table':
        return finish(
          next,
          'Iris lifts the shears. They weigh as much as a small dog. Norb: Put those down slowly, Iris, as one would a small dog.',
        )
      case 'bell-pull':
        if (!has(state, 'vanity-access')) {
          add(next.flags, 'vanity-access')
          return finish(
            next,
            'Iris pulls the bell. Far away, a bell. Nobody comes. The dressing-room door swings open by itself. Draculina: Oh, the house likes you, darling. It doesn’t like anyone.',
          )
        }
        return finish(
          next,
          'Iris pulls the bell again. Far away, a bell, and very faintly, someone sighing.',
        )
      case 'alibi-monitor':
        if (has(state, 'tape-played'))
          return finish(
            next,
            'Iris fast-forwards. The armchair stays empty at every speed. Draculina, from the doorway: I am very relaxing to watch.',
          )
        add(next.flags, 'tape-played')
        add(next.evidence, 'alibi-tape')
        return finish(
          next,
          'Iris presses play. ' +
            THE_TAPE +
            ' Draculina, from the doorway: That’s me in the chair, darling. Iris: It’s a chair. Draculina: It’s a chair I am IN. Norb: Continuous, timecoded and in her voice. On the face of it, Iris, she was home all night.',
        )
      case 'screening-projector':
        return finish(
          next,
          'Iris flicks the projector on. SCREEN TEST, 1964: a beach, a surfboard, a beach umbrella and a voice saying, “Am I in focus?” Nobody on screen. Draculina: I got the part, darling. They wrote around me.',
        )
      case 'portrait-vanity':
        return finish(
          next,
          'Iris sits at the vanity and checks her lipstick in the portrait. The portrait’s lipstick is perfect. Hers is not.',
        )
      case 'tub':
        return finish(
          next,
          'Iris dips a toe. It comes out pink. Norb, from the far side of the fence: Absolutely not, Iris. Not the tub. Not with your toe. Not with anything.',
        )
    }
    return null
  }
  return null
}

/** Using an inventory item on a Chapter Four hotspot. */
export function chapterFourItem(
  state: CaseState,
  next: CaseState,
  item: string,
  target: string,
): CaseResult | null {
  if (item === 'hand-steamer' && target === 'night-creatures-sleeve') {
    if (has(state, 'decal-lifted'))
      return refuse(
        state,
        'Iris steams the corner again. The decal is already curling. Norb: Photograph it, Iris. Steam is not evidence.',
      )
    add(next.flags, 'decal-lifted')
    add(next.topics, 'night-creatures')
    return finish(
      next,
      'Iris gives the silver star a long hiss of steam. It curls up off the corner like a cat leaving a lap, and under it is a little printed barcode. Cleo, very quietly: There you are.',
    )
  }
  if (item === 'printers-proof' && target === 'cleo') {
    if (has(state, 'billing-restored'))
      return refuse(
        state,
        'Cleo: I have it, darling. Framed it, copied it and sent it to three lawyers. Keep that one for your blog.',
      )
    add(next.flags, 'billing-restored')
    thank(next, 'cleo')
    return finish(
      next,
      'Cleo reads the 1986 proof through her loupe, then sets it down very carefully. Cleo: The new girl kept it? For forty years? ...Tell Vespa she is forgiven. Tell her in a way that sounds grudging. I will have my barcode on every pressing by spring. That is one I owe you.',
    )
  }
  if (item === 'camera' && target === 'draculina') {
    if (has(state, 'countess-portrait'))
      return refuse(
        state,
        'Draculina: One portrait a century, darling. I don’t want to get used to it.',
      )
    add(next.flags, 'countess-portrait')
    thank(next, 'draculina')
    return finish(
      next,
      'Iris raises her silver-free camera. Draculina freezes like a cat seeing a cucumber, and then, for once, holds still. The print slides out and develops: a pale young woman with a black bob and a very startled mouth. Draculina stares at it for a long time. Draculina: Oh. Oh, darling. I’m devastating. That is one I owe you.',
    )
  }
  if (item === 'camera' && target === 'vespa') {
    if (has(state, 'vespa-portrait'))
      return refuse(
        state,
        'Vespa: You already held my eye, sweetie. All four thousand of them. A girl doesn’t forget.',
      )
    add(next.flags, 'vespa-portrait')
    thank(next, 'vespa')
    return finish(
      next,
      'Iris lines up the camera and looks straight into Vespa’s eyes, all of them, through the lens, and holds it. Vespa: You’re... not looking away. Nobody holds eye contact with me. Sweetie, that is the most romantic thing a camera has ever done. That is one I owe you.',
    )
  }
  if (item === 'motel-ice' && target === 'blobzo') {
    if (has(state, 'blobzo-solid'))
      return refuse(
        state,
        'Blobzo: I’m still solid from last time! Look! She holds a shape for nearly four seconds.',
      )
    drop(next.inventory, 'motel-ice')
    add(next.flags, 'blobzo-solid')
    thank(next, 'blobzo')
    return finish(
      next,
      'Iris tips the motel ice over Blobzo. She shivers, firms up and stands, actually stands, a whole shapely pink woman for the first time all night. Blobzo: I’m SOLID! Look at my elbows! I have ELBOWS! One night solid, that’s all I ever wanted. That is one I owe you!',
    )
  }
  if (item === 'camera' && target === 'blobzo')
    return refuse(
      state,
      'Blobzo: Wait, let me hold still. ...I can’t hold still. Something cold might help?',
    )
  if (item === 'camera' && target === 'cleo')
    return refuse(
      state,
      'Cleo: Front or three-quarter, darling. Never profile. And never without warning, which you have just failed to give.',
    )
  if (item === 'comeback-invite' && target === 'draculina')
    return refuse(
      state,
      'Draculina: My 2006 comeback! I wore the bob. Keep it, darling. Invitations are forever.',
    )
  const joke = CHAPTER_FOUR_WRONG_ITEM[item]?.[target]
  if (joke) return refuse(state, joke)
  return null
}

/** Combining two pocket items; null when Chapter Four has nothing to say. */
export function chapterFourCombine(
  state: CaseState,
  first: string,
  second: string,
): CaseResult | null {
  const pair = [first, second].sort().join('+')
  const jokes: Record<string, string> = {
    'camera+hand-steamer':
      'Iris steams the camera lens. Every photo for the next minute is a cloud. Norb: Artistic, Iris. Inadmissible.',
    'camera+printers-proof':
      'Iris photographs the proof. Norb: It is already evidence, Iris. Now it is evidence of evidence.',
    'camera+motel-ice':
      'Iris photographs the ice. Norb: A portrait of a suspect that will be gone in four minutes. Very noir.',
    'camera+comeback-invite':
      'Iris photographs the invitation. Norb: For the blog’s society page. We do not have a society page.',
    'hand-steamer+motel-ice':
      'Iris points the steamer at the ice and thinks better of it. Norb: Thank you. That would have been water, and then it would have been my shoes.',
    'hand-steamer+printers-proof':
      'Iris raises the steamer at the laminated proof. Norb: It is laminated, Iris. It was laminated out of guilt. Respect that.',
    'comeback-invite+hand-steamer':
      'Iris steams the invitation. The engraving goes soft and slightly sinister. She stops.',
    'comeback-invite+motel-ice':
      'Iris puts the ice on the invitation. Norb: You are keeping it fresh. For what, Iris? 2006?',
    'comeback-invite+printers-proof':
      'Iris files the invitation with the proof. Norb: A party and a pressing. You have made a very small museum.',
    'motel-ice+printers-proof':
      'Iris chills the proof. Norb: It is laminated, Iris. It is the only document in this case that does not need you.',
  }
  const joke = jokes[pair]
  return joke ? refuse(state, joke) : null
}

/** Flirting with the Chapter Four cast who are not romance arcs. */
export function chapterFourFlirt(
  state: CaseState,
  next: CaseState,
  target: string,
): CaseResult | null {
  const lines: Record<string, string> = {
    cleo: 'Cleo: Darling, I have outlived four dynasties and two husbands. You are adorable, and you are a Tuesday. Sit down.',
    blobzo:
      'Blobzo: Ooh! Ooh, nobody flirts with me! Except the filter. Ask me again when I’ve got elbows!',
  }
  return lines[target] ? done(next, lines[target]!) : null
}

/** What Norb says when Iris tries to reach a Chapter Four room too soon. */
export const CHAPTER_FOUR_LOCKED: Record<ChapterFourRoomId, string> = {
  'couture-house':
    'Norb: The Mile and the hill are a later lead. Tonight we follow the one we have earned.',
  'couture-atelier':
    'Cleo: The back is for people who ask good questions, darling. Or for people who bring the steamer.',
  'mansion-parlour':
    'Norb: Nobody walks into a vampire’s house uninvited, Iris. Not even us. Find someone who can get us asked.',
  'mansion-screening':
    'Norb: Nobody walks into a vampire’s house uninvited, Iris.',
  'mansion-vanity':
    'Draculina: My dressing room, darling? Ask me nicely about my face first. Or ring for it.',
  'hot-tub':
    'Norb: The Mile and the hill are a later lead. Tonight we follow the one we have earned.',
}

/** The flag each Chapter Four room needs, beyond being in Chapter Four. */
export const CHAPTER_FOUR_GATES: Record<
  ChapterFourRoomId,
  { flag: string; fallback: string }
> = {
  'couture-house': { flag: 'silver-lead', fallback: 'city-map' },
  'couture-atelier': { flag: 'atelier-access', fallback: 'couture-house' },
  'mansion-parlour': { flag: 'mansion-invite', fallback: 'city-map' },
  'mansion-screening': { flag: 'mansion-invite', fallback: 'mansion-parlour' },
  'mansion-vanity': { flag: 'vanity-access', fallback: 'mansion-parlour' },
  'hot-tub': { flag: 'silver-lead', fallback: 'city-map' },
}

export function isChapterFourRoom(room: string): room is ChapterFourRoomId {
  return (CHAPTER_FOUR_ROOM_IDS as readonly string[]).includes(room)
}
