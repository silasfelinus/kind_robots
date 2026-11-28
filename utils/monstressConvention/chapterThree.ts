/**
 * MONSTRIQUE, Chapter 3: Brine Bottoms. Francesca made five knives and four
 * went on the poster, so Norb accounts for the four everyone photographed,
 * starting with the lagoon girl nobody has seen on stage since 1974. Laguna
 * Brine, pushed out of Monstrique in 1974, lives in a stilted single-wide at
 * Brine Bottoms with her brood and her adult daughters Delta (airboat tours,
 * bait and pawn) and Cherie (the Gator Bait Bar & Grill). Odette sold her face
 * to Lagoon Lass Fish Sticks and, from 2017, to a licensed look-alike who
 * sings as "Laguna" at the Velvet Crypt in the Low End.
 *
 * Four required clues, each with at least two routes: the reversed 1974
 * songwriting credit, the Lagoon Lass statement, the 2017 look-alike contract
 * (countersigned at Fang Heights) and Laguna's Hexblade, pawned at Delta's
 * shop. The chapter ends when Laguna says it out loud on her porch: the
 * Laguna on stage isn't Laguna. Accounted for is not acquitted: this chapter
 * clears and convicts nobody.
 *
 * Coral Pike, the look-alike, is a supporting character proposed for this
 * chapter. Everyone with a line is an adult; Laguna's younger kids are
 * scenery only (tadpoles in the pool, toys in the yard) and never a target.
 * Story canon: conductor projects/monstress-convention/STORY-BIBLE.md.
 *
 * Every hotspot coordinate lives in CHAPTER_THREE_ROOMS below, so the art
 * pass (round monstrique-ch3-brine-bottoms-1) re-places them in one place.
 * Like chapterTwo.ts, this module has no runtime import from prologue.ts.
 */
import type {
  CaseEnding,
  CaseResult,
  CaseState,
  HotelRoom,
  Verb,
} from './prologue'

export type ChapterThreeRoomId =
  | 'brine-bottoms'
  | 'laguna-trailer'
  | 'bait-shop'
  | 'airboat-dock'
  | 'gator-bait-bar'
  | 'velvet-crypt'
  | 'crypt-dressing-room'

export type ChapterThreeEnding = 'real-laguna'

export const CHAPTER_THREE_ENDING: ChapterThreeEnding = 'real-laguna'

/** The Chapter Two ending that earns the bayou lead. */
export const CHAPTER_THREE_OPENERS: readonly CaseEnding[] = ['five-knives']

/** The four clues Laguna must hear before she says it out loud. */
export const CHAPTER_THREE_REQUIRED = [
  'reversed-credit',
  'lagoon-lass',
  'lookalike-contract',
  'pawned-hexblade',
] as const

export const CHAPTER_THREE_ROOM_IDS: readonly ChapterThreeRoomId[] = [
  'brine-bottoms',
  'laguna-trailer',
  'bait-shop',
  'airboat-dock',
  'gator-bait-bar',
  'velvet-crypt',
  'crypt-dressing-room',
]

export const CHAPTER_THREE_ROOMS: Record<ChapterThreeRoomId, HotelRoom> = {
  'brine-bottoms': {
    id: 'brine-bottoms',
    label: 'Brine Bottoms Mobile Home Park',
    district: 'BRINE BOTTOMS',
    floor: 0,
    caption:
      'Brine Bottoms, past the city limits where the stopped clocks can’t reach. Cypress, Spanish moss, a crawdad boil, two plastic flamingos and a turquoise single-wide on stilts with gold records nailed round the skirting like hubcaps.',
    exits: ['city-map', 'laguna-trailer', 'bait-shop', 'gator-bait-bar'],
    hotspots: [
      {
        id: 'laguna',
        label: 'Laguna Brine, on her porch',
        x: 30,
        y: 62,
        verbs: ['look', 'talk', 'ask', 'flirt'],
      },
      {
        id: 'gold-records',
        label: 'Gold records on the skirting',
        x: 18,
        y: 52,
        verbs: ['look', 'use', 'photograph'],
      },
      {
        id: 'garden-hose',
        label: 'Garden hose on a reel',
        x: 42,
        y: 66,
        verbs: ['look', 'use'],
      },
      {
        id: 'tadpole-pool',
        label: 'Kiddie pool of tadpoles',
        x: 52,
        y: 80,
        verbs: ['look'],
      },
      {
        id: 'crawdad-boil',
        label: 'Crawdad boil and race board',
        x: 78,
        y: 60,
        verbs: ['look', 'use'],
      },
    ],
  },
  'laguna-trailer': {
    id: 'laguna-trailer',
    label: 'Laguna’s Single-Wide',
    district: 'BRINE BOTTOMS',
    floor: 1,
    caption:
      'Wood panelling, a humming humidifier, a plaid couch and a console TV. A chest freezer of Lagoon Lass Fish Sticks smiles from the corner with Laguna’s own 1974 face, and the kitchen table is all coasters.',
    exits: ['brine-bottoms'],
    hotspots: [
      {
        id: 'chest-freezer',
        label: 'Chest freezer of Lagoon Lass',
        x: 9,
        y: 52,
        verbs: ['look', 'take', 'photograph'],
      },
      {
        id: 'statement-coasters',
        label: 'Coasters on the kitchen table',
        x: 30,
        y: 58,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'guitar-case',
        label: 'Open guitar case on the couch',
        x: 52,
        y: 60,
        verbs: ['look', 'take'],
      },
      {
        id: 'family-photos',
        label: 'Family photographs',
        x: 50,
        y: 24,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'console-tv',
        label: 'Console television',
        x: 84,
        y: 46,
        verbs: ['look', 'use'],
      },
    ],
  },
  'bait-shop': {
    id: 'bait-shop',
    label: 'Brine Bottoms Bait & Pawn',
    district: 'BRINE BOTTOMS',
    floor: 0,
    caption:
      'A tin shed on the water: bubbling minnow tanks, a freezer of fish sticks sold as gator bait, pawned guitars on hooks and a glass case with one jewelled dagger in it, pommel to the wall.',
    exits: ['brine-bottoms', 'airboat-dock'],
    hotspots: [
      {
        id: 'delta',
        label: 'Delta Brine, airboat captain',
        x: 64,
        y: 70,
        verbs: ['look', 'talk', 'ask', 'flirt'],
      },
      {
        id: 'pawn-case',
        label: 'Glass pawn case',
        x: 46,
        y: 52,
        verbs: ['look', 'use', 'photograph'],
      },
      {
        id: 'pawn-ledger',
        label: 'Pawn ledger',
        x: 58,
        y: 50,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'route-map',
        label: 'Airboat route map',
        x: 48,
        y: 22,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'bait-freezer',
        label: 'Gator bait freezer',
        x: 14,
        y: 56,
        verbs: ['look', 'take'],
      },
    ],
  },
  'airboat-dock': {
    id: 'airboat-dock',
    label: 'Airboat Dock',
    district: 'BRINE BOTTOMS',
    floor: 0,
    caption:
      'A weathered dock in a cypress swamp. Delta’s airboat waits with its caged propeller, an empty mooring post waits for Earl, and two lazy eyes in the water wait for whoever brought snacks.',
    exits: ['bait-shop', 'crypt-dressing-room'],
    hotspots: [
      {
        id: 'airboat',
        label: 'Delta’s airboat',
        x: 64,
        y: 58,
        verbs: ['look', 'use'],
      },
      {
        id: 'earls-spot',
        label: 'Earl’s empty mooring',
        x: 16,
        y: 58,
        verbs: ['look'],
      },
      {
        id: 'boudreaux',
        label: 'Boudreaux, the dock alligator',
        x: 40,
        y: 84,
        verbs: ['look', 'use'],
      },
      {
        id: 'canal',
        label: 'Channel toward the Low End',
        x: 86,
        y: 40,
        verbs: ['look'],
      },
    ],
  },
  'gator-bait-bar': {
    id: 'gator-bait-bar',
    label: 'Gator Bait Bar & Grill',
    district: 'BRINE BOTTOMS',
    floor: 0,
    caption:
      'A roadhouse under a neon gator in sunglasses. Sawdust, a pool table, chili-pepper lights and a TV over the bar where a glamorous green diva sings every night as “Laguna”.',
    exits: ['brine-bottoms'],
    hotspots: [
      {
        id: 'cherie',
        label: 'Cherie Brine, waiting tables',
        x: 46,
        y: 70,
        verbs: ['look', 'talk', 'ask', 'flirt'],
      },
      {
        id: 'bar-tv',
        label: 'TV over the bar',
        x: 50,
        y: 22,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'tabloid-board',
        label: 'Corkboard of tabloid clippings',
        x: 20,
        y: 40,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'kitchen-pass',
        label: 'Kitchen pass and order bell',
        x: 8,
        y: 48,
        verbs: ['look', 'use'],
      },
      {
        id: 'pool-table',
        label: 'Pool table',
        x: 80,
        y: 64,
        verbs: ['look', 'use'],
      },
    ],
  },
  'velvet-crypt': {
    id: 'velvet-crypt',
    label: 'The Velvet Crypt',
    district: 'THE LOW END',
    floor: 0,
    caption:
      'The Velvet Crypt: a 1974 glam-rock club in a crypt basement, now the friendliest gay bar in the Low End. Purple velvet, candelabras, a mirror ball, a wall of mirror tiles and, on the little arched stage, “Laguna”.',
    exits: ['city-map', 'crypt-dressing-room'],
    hotspots: [
      {
        id: 'coral',
        label: '“Laguna”, on stage',
        x: 52,
        y: 64,
        verbs: ['look', 'talk', 'ask', 'flirt'],
      },
      {
        id: 'crypt-sleeve',
        label: 'Framed 1974 Velvet Crypt sleeve',
        x: 14,
        y: 36,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'mirror-wall',
        label: 'Wall of mirror tiles',
        x: 86,
        y: 44,
        verbs: ['look', 'use', 'photograph'],
      },
      {
        id: 'stage-door',
        label: 'Stage door with a gold star',
        x: 95,
        y: 56,
        verbs: ['look', 'use'],
      },
      {
        id: 'mirror-ball',
        label: 'Mirror ball',
        x: 50,
        y: 10,
        verbs: ['look'],
      },
    ],
  },
  'crypt-dressing-room': {
    id: 'crypt-dressing-room',
    label: 'Velvet Crypt Dressing Room',
    district: 'THE LOW END',
    floor: 1,
    caption:
      'Backstage at the Velvet Crypt: a bulb-ringed vanity, pots of green body paint, three wig heads in pink latex gill frills and a back door onto a canal landing. The top drawer is stuffed with paper and one gold seal.',
    exits: ['velvet-crypt', 'airboat-dock'],
    hotspots: [
      {
        id: 'dressing-drawer',
        label: 'Half-open dressing-table drawer',
        x: 50,
        y: 58,
        verbs: ['look', 'use', 'photograph'],
      },
      {
        id: 'gill-wigs',
        label: 'Wig heads in latex gill frills',
        x: 80,
        y: 40,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'vanity-mirror',
        label: 'Bulb-ringed vanity and body paint',
        x: 46,
        y: 30,
        verbs: ['look', 'use'],
      },
      {
        id: 'back-door',
        label: 'Back door to the canal',
        x: 8,
        y: 50,
        verbs: ['look', 'use'],
      },
    ],
  },
}

export const CHAPTER_THREE_TOPICS: Record<string, string> = {
  laguna: 'Laguna Brine',
  'real-laguna': 'Who has been Laguna since 2017',
  'lagoon-lullaby': 'Lagoon Lullaby, 1974',
  'fish-sticks': 'Lagoon Lass Fish Sticks',
  'fake-laguna': 'The Laguna on stage',
  'the-contract': 'Coral’s contract',
  'pawned-knife': 'The dagger in the pawn case',
  'boat-route': 'The canal to the Low End',
  earl: 'Earl, out on the boat',
  'harker-file-three': 'Harker File #3',
  'brine-findings': 'What Brine Bottoms turned up',
}

export const CHAPTER_THREE_EVIDENCE: Record<string, string> = {
  'reversed-credit':
    'Lagoon Lullaby, 1974: written by Laguna Brine, credited to Harker Music',
  'lagoon-lass':
    'Lagoon Lass: Laguna’s 1974 face licensed by Harker, talent share $0.00',
  'lookalike-contract':
    '2017 contract: Coral Pike licensed to be “Laguna”, countersigned at Fang Heights',
  'pawned-hexblade':
    'Hexblade No. 3, pawned by L. Brine in 1975 and never redeemed',
  'pawn-ledger': 'Pawn ledger, 1975: one jewelled dagger, No. 3, forty dollars',
  'latex-gills': 'Latex gill frills, size M, property of Harker Licensing',
  'tabloid-2017':
    'Tabloid, 2017: “LAGUNA’S AMAZING NEW LOOK”, forty years younger',
  'harker-file-3': 'Harker File #3: the Lagoon Lass licence',
}

export const CHAPTER_THREE_ITEMS: Record<string, string> = {
  'fish-stick-box': 'Box of Lagoon Lass Fish Sticks',
  'pawn-ticket': 'Laguna’s 1975 pawn ticket',
}

export const CHAPTER_THREE_GRACES: Record<
  string,
  { name: string; max: number }
> = {
  delta: { name: 'Delta Brine', max: 1 },
  cherie: { name: 'Cherie Brine', max: 1 },
}

/** Who answers which Chapter Three topic (merged into availableTopics). */
export const CHAPTER_THREE_TOPIC_TARGETS: Record<string, string[]> = {
  laguna: [
    'real-laguna',
    'lagoon-lullaby',
    'fish-sticks',
    'pawned-knife',
    'earl',
    'iris-neck',
  ],
  delta: ['laguna', 'pawned-knife', 'boat-route', 'earl', 'iris-neck'],
  cherie: [
    'laguna',
    'fake-laguna',
    'fish-sticks',
    'earl',
    'iris-neck',
    'iris-tattoo',
  ],
  coral: ['fake-laguna', 'the-contract', 'lagoon-lullaby', 'iris-neck'],
  'odette-ghost': ['harker-file-three', 'brine-findings', 'fish-sticks'],
  'violet-ghost': ['brine-findings'],
  nico: ['real-laguna', 'brine-findings'],
}

/** Flags that only the mature edition can set (flirt payoffs). */
export const CHAPTER_THREE_MATURE_HOTSPOTS: readonly string[] = []
export const CHAPTER_THREE_MATURE_FLAGS = ['cherie-kiss', 'delta-spin']

/**
 * Chapter Three's own Sierra score: seventy-four points in the mature
 * edition, for 1974, and seventy in the general edition. Like the other
 * chapters, it is derived from evidence and flags, so saves need no field.
 */
export const CHAPTER_THREE_SCORE_TABLE: Array<{
  key: string
  points: number
  mature?: true
}> = [
  { key: 'reversed-credit', points: 8 },
  { key: 'lagoon-lass', points: 8 },
  { key: 'lookalike-contract', points: 8 },
  { key: 'pawned-hexblade', points: 8 },
  { key: 'trailer-welcome', points: 3 },
  { key: 'crypt-lead', points: 2 },
  { key: 'backstage-access', points: 3 },
  { key: 'records-hosed', points: 2 },
  { key: 'harker-file-3', points: 4 },
  { key: 'latex-gills', points: 3 },
  { key: 'tabloid-2017', points: 2 },
  { key: 'airboat-ride', points: 2 },
  { key: 'pawn-ledger', points: 2 },
  { key: 'coral-told', points: 3 },
  { key: 'gator-fed', points: 2 },
  { key: 'cherie-headshot', points: 2 },
  { key: 'ghosts-heard-brine', points: 2 },
  { key: 'chapter-three-filed', points: 6 },
  { key: 'cherie-kiss', points: 2, mature: true },
  { key: 'delta-spin', points: 2, mature: true },
]

export function chapterThreeMaxScore(
  audience: 'general' | 'mature' = 'mature',
): number {
  return CHAPTER_THREE_SCORE_TABLE.filter(
    (row) => audience === 'mature' || !row.mature,
  ).reduce((sum, row) => sum + row.points, 0)
}

export function chapterThreeScore(
  state: CaseState,
  audience: 'general' | 'mature' = 'mature',
): number {
  return CHAPTER_THREE_SCORE_TABLE.reduce(
    (sum, row) =>
      (audience === 'mature' || !row.mature) &&
      (state.evidence.includes(row.key) || state.flags.includes(row.key))
        ? sum + row.points
        : sum,
    0,
  )
}

/** The four threads, in the words Norb uses. */
const REQUIRED_NAMES: Record<(typeof CHAPTER_THREE_REQUIRED)[number], string> =
  {
    'reversed-credit': 'proof she wrote Lagoon Lullaby',
    'lagoon-lass': 'the fish-stick statement',
    'lookalike-contract': 'the look-alike’s contract',
    'pawned-hexblade': 'her knife',
  }

export function missingChapterThreeClues(state: CaseState): string[] {
  return CHAPTER_THREE_REQUIRED.filter(
    (clue) => !state.evidence.includes(clue),
  ).map((clue) => REQUIRED_NAMES[clue])
}

function listOf(parts: readonly string[]): string {
  if (parts.length < 2) return parts.join('')
  return parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1)!
}

/** Every wrong combination gets a joke, Chapter Three edition. */
export const CHAPTER_THREE_WRONG_ITEM: Record<
  string,
  Record<string, string>
> = {
  'fish-stick-box': {
    delta:
      'Delta: We sell those as gator bait, sugar. Boudreaux won’t eat anything else. Says it reminds him of home.',
    cherie:
      'Cherie: Honey, I carry forty of those a night. Don’t bring me work on my break.',
    nico: 'Norb: Breaded, frozen and licensed. Three things I do not touch.',
    'odette-ghost':
      'Odette: Lagoon Lass! Our best-selling product in 1976, darling. Don’t look at me like that, I didn’t eat them.',
    'violet-ghost':
      'Violet: Fish sticks. The night of, she ordered room service and sent them back because the box was looking at her.',
  },
  'pawn-ticket': {
    laguna:
      'Laguna: I know what it says, sugar. I signed it. Take it to Delta, she’s the pawnbroker in this family.',
    cherie:
      'Cherie: Mama’s ticket? Don’t bring it in here, Earl’ll try to bet it.',
    coral:
      'Coral: A pawn ticket? Oh, honey, I can’t pawn anything. Section twelve. My jewellery belongs to the brand.',
    nico: 'Norb: Fifty years in a guitar case. I will read it from here.',
    'odette-ghost': 'Odette: A pawn ticket, darling? I never pawn. I license.',
  },
}

const NARRATOR_TAKE =
  'Iris reaches for it. Norb clears his throat in a way that means federal offence.'

function copy(state: CaseState): CaseState {
  return {
    ...state,
    flags: [...state.flags],
    evidence: [...state.evidence],
    topics: [...state.topics],
    inventory: [...state.inventory],
    asked: [...state.asked],
    transcript: [...state.transcript],
    gratitude: { ...state.gratitude },
    filed: state.filed ? [...state.filed] : state.filed,
    ...(state.deductions ? { deductions: [...state.deductions] } : {}),
  }
}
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
function thank(state: CaseState, who: 'delta' | 'cherie'): void {
  const max = CHAPTER_THREE_GRACES[who]!.max
  state.gratitude[who] = Math.min(max, (state.gratitude[who] ?? 0) + 1)
}

/** Any Chapter Three clue the ghosts and Norb can react to. */
function hasBrineFindings(state: CaseState): boolean {
  return [
    ...CHAPTER_THREE_REQUIRED,
    'latex-gills',
    'tabloid-2017',
    'pawn-ledger',
  ].some((clue) => state.evidence.includes(clue))
}

/** Topics that open whenever a Chapter Three clue lands in the notebook. */
function noteFindings(state: CaseState): void {
  if (hasBrineFindings(state)) add(state.topics, 'brine-findings')
  if (state.evidence.includes('lagoon-lass')) add(state.topics, 'fish-sticks')
  if (state.evidence.includes('reversed-credit'))
    add(state.topics, 'lagoon-lullaby')
  if (
    state.evidence.includes('lookalike-contract') ||
    state.evidence.includes('tabloid-2017')
  )
    add(state.topics, 'fake-laguna')
}

function finish(state: CaseState, line: string): CaseResult {
  noteFindings(state)
  return done(state, line)
}

/** The bayou lead to the Velvet Crypt, with the topic that goes with it. */
function openCrypt(state: CaseState): void {
  add(state.flags, 'crypt-lead')
  add(state.topics, 'fake-laguna')
}

/** Delta opens the pawn case, or reads Mama's ticket: knife No. 3. */
const KNIFE_THREE =
  'A jewelled 1964 stage dagger, and on the pommel, a little engraved 3. Norb: Number three. Not number five. The knife in Room 205 had a 5. This one has been in a bait shop since 1975. Accounted for, Iris. Not acquitted.'

/**
 * Chapter Three answers to Ask. Returns null for a target/topic pair this
 * chapter does not own, so the earlier chapters can answer instead.
 */
export function chapterThreeInterview(
  state: CaseState,
  next: CaseState,
  target: string,
  topic: string,
): CaseResult | null {
  const iris = state.actor === 'iris'
  switch (target + ':' + topic) {
    case 'laguna:real-laguna': {
      const missing = missingChapterThreeClues(next)
      if (missing.length)
        return refuse(
          state,
          'Laguna: Sugar, you want me to say a thing like that out loud on my own porch, you bring me more than a hunch and a little man on a towel. Norb: We still need ' +
            listOf(missing) +
            '.',
        )
      next.ending = CHAPTER_THREE_ENDING
      add(next.flags, 'chapter-three-filed')
      add(next.topics, 'real-laguna')
      return done(
        next,
        'Laguna: That girl ain’t me. She sets the guitar on the bump and looks a long time at the TV through the screen door. Laguna: I wrote Lagoon Lullaby on this porch in ’73. Odette sold my face to the fish sticks in ’75, the same year I pawned my knife to keep the lights on, and in 2017 she sold the rest of me to a sweet girl in green paint. I been right here the whole time. Norb: Then the Laguna on stage isn’t Laguna, her contract was countersigned in Fang Heights, and Hexblade number three never left the bayou. Accounted for, not acquitted. Chapter Three is filed, Iris. Next we go up the hill.',
      )
    }
    case 'laguna:lagoon-lullaby':
      openCrypt(next)
      return finish(
        next,
        'Laguna: Lagoon Lullaby. Wrote it right here in ’73 with a Coke bottle for a slide. Label gave me a gold record for it, and Odette’s sleeve gave her the credit. It’s out there on the skirting under fifty years of gator mud. That girl at the Velvet Crypt in the Low End sings it six nights a week. Sings it pretty, too. Hate that.',
      )
    case 'laguna:fish-sticks':
      return finish(
        next,
        has(next, 'trailer-welcome')
          ? 'Laguna: Every quarter Harker Licensing mails me a statement. Talent share, zero dollars and zero cents. Have a fishy day. I use ’em for coasters. They’re on the kitchen table, sugar, help yourself.'
          : 'Laguna: Every quarter Harker Licensing mails me a statement says I made zero dollars. I use ’em for coasters. They’re inside, and nobody goes inside till I know who they are. Ask Delta or Cherie about me.',
      )
    case 'laguna:pawned-knife':
      if (has(next, 'pawn-ticket') || has(next, 'pawned-hexblade'))
        return finish(
          next,
          'Laguna: Forty dollars in ’75. Delta’s been holding it for me since she bought the shop. Says it’s my retirement plan. It’s a knife, baby. It ain’t a plan.',
        )
      add(next.inventory, 'pawn-ticket')
      add(next.topics, 'pawned-knife')
      return finish(
        next,
        'Laguna: My Beach Hex knife? Pawned it in ’75, the first winter the checks didn’t come. She reaches into the guitar case without looking and hands Iris a soft old ticket. Laguna: Delta’s got it in the case now. Tell her Mama said show you.',
      )
    case 'laguna:earl':
      return finish(
        next,
        'Laguna: Earl’s out on the boat. Iris: Since when? Laguna: Since about 1981, sugar. He calls on birthdays. Some of ’em.',
      )
    case 'laguna:iris-neck':
      return finish(
        next,
        'Laguna: That a hickey or a leech? Iris: Boyfriend. Laguna: Out here we call that a leech. Put some salt on it.',
      )
    case 'delta:laguna':
      add(next.flags, 'trailer-welcome')
      return finish(
        next,
        'Delta: Mama don’t open the door since the Harker people came with the summons. She ate the summons. She’ll let you in if I say so. Delta hollers across the yard: Mama, these two are all right. The short one’s scared of the boat. Laguna, from the porch: Then come on in.',
      )
    case 'delta:pawned-knife':
      if (has(next, 'pawned-hexblade') || has(next, 'pawn-case-open'))
        return finish(
          next,
          'Delta: Number three. Mama’s. It ain’t for sale and it ain’t evidence, it’s her retirement. Take your picture and put the camera down.',
        )
      add(next.flags, 'pawn-case-open')
      return finish(
        next,
        'Delta unlocks the case with a key on a bootlace and turns the dagger round so the pommel faces out. Delta: That’s Mama’s. Pawned it the year before I was born. I bought the shop so nobody else could buy the knife. Take a picture. Don’t touch.',
      )
    case 'delta:boat-route':
      add(next.flags, 'airboat-ride')
      openCrypt(next)
      return finish(
        next,
        iris
          ? 'Delta: Thursdays I run bait up the Low End canal to the Velvet Crypt’s kitchen. Their back landing is right under the dressing room, and the girl who plays Mama never locks it. Boat’s at the dock. Get in when you’re ready. Norb: I will need a life jacket. Delta: You’ll need two.'
          : 'Delta: You want the canal to the Low End? Boat’s at the dock. You ride in the front where I can see you not touching anything.',
      )
    case 'delta:earl':
      return finish(
        next,
        'Delta: Daddy’s out on the boat. Iris: Which boat? Delta: Nobody knows. That’s the beauty of it.',
      )
    case 'delta:iris-neck':
      return finish(
        next,
        'Delta: Gator bite? Iris: Boyfriend. Delta: Same thing, slower.',
      )
    case 'cherie:laguna':
      add(next.flags, 'trailer-welcome')
      return finish(
        next,
        'Cherie: Mama? She’s on the porch with the hose, where else. I’ll call her. Cherie dials. Cherie: Mama, two reporters, one cute, one... squinty. They want to talk about the fish sticks. ...She says come on in and wipe your feet.',
      )
    case 'cherie:fake-laguna':
      add(next.flags, 'backstage-access')
      openCrypt(next)
      add(next.topics, 'the-contract')
      return finish(
        next,
        'Cherie: The one on TV? That’s Coral. She eats here Sundays in a hat and sunglasses, tips good, cries in the bathroom. Says her whole life is in a contract in her dressing-table drawer at the Velvet Crypt. Stage-door knock is two short and a long, and you say you’re from wardrobe. Not that I’ve tried it. Twice.',
      )
    case 'cherie:fish-sticks':
      return finish(
        next,
        'Cherie: We serve ’em as the Laguna Platter. Mama’s face on the menu, Mama’s face in the freezer, Mama’s face on the TV, and Mama ain’t been paid for any of it. You want tartar sauce?',
      )
    case 'cherie:earl':
      return finish(
        next,
        'Cherie: Daddy? Out on the boat. He sends a postcard every Christmas. Same postcard. I think he bought a box.',
      )
    case 'cherie:iris-neck':
      return finish(
        next,
        'Cherie: Ooh, somebody’s been nibbled. Iris: New boyfriend. Real necker. Cherie: Honey, out here that’s a love letter.',
      )
    case 'cherie:iris-tattoo':
      return finish(
        next,
        'Cherie: Is that the Monstrique logo? On your BACK? Iris: Since high school. Cherie: Mama’s gonna love you. Or kill you. Fifty-fifty.',
      )
    case 'coral:fake-laguna':
      add(next.topics, 'the-contract')
      return finish(
        next,
        'Coral: I’m Laguna! The one and only, the queen of the lagoon, since 1964! She smiles the stage smile. Coral, quieter: Section nine says I have to say that every time somebody asks. Every. Time.',
      )
    case 'coral:the-contract':
      if (has(next, 'coral-told'))
        return finish(
          next,
          'Coral: You’ve got my copy. Read section four. They own my face until 2037. They own the frills forever.',
        )
      return finish(
        next,
        'Coral: Contract says I can’t discuss the contract. It’s in my dressing-table drawer, which I am also not allowed to mention. Oops. Unless... is she real? The first one? Nobody will tell me if she’s real.',
      )
    case 'coral:lagoon-lullaby':
      return finish(
        next,
        'Coral: I sing it six nights a week. Credits say Harker Music. Between you and me, the words don’t sound like a woman who ever owned a lagoon. They sound like somebody who lived in one.',
      )
    case 'coral:iris-neck':
      return finish(
        next,
        'Coral: Is that a bite? Contract says I can’t date anyone with gills or fangs. Section fourteen. I think a lawyer wrote it after a very bad date.',
      )
    case 'odette-ghost:harker-file-three':
      add(next.evidence, 'harker-file-3')
      add(next.evidence, 'lagoon-lass')
      add(next.topics, 'fish-sticks')
      return finish(
        next,
        iris
          ? 'Odette: File Three, darling: fish sticks. Lagoon Lass licensed her 1974 face in 1975, through me, and every quarter she gets a statement. Talent share: nothing. I am not a monster, darling. I send the statements. Violet: That IS the monster part.'
          : 'Odette: File Three, little man. Lagoon Lass Fish Sticks, a 1975 likeness licence and fifty years of very small statements. Write it down. Do not touch the box.',
      )
    case 'odette-ghost:brine-findings':
      if (has(next, 'lookalike-contract'))
        return finish(
          next,
          'Odette: Coral? Lovely girl. Cheaper than the original, and she doesn’t write songs about it. Countersigned in Fang Heights? Darling, half of Monstrique keeps a pied-à-terre in Fang Heights. Next question.',
        )
      return finish(
        next,
        'Odette: The bayou? I sent a car for her once, in 1976. She sent it back full of tadpoles.',
      )
    case 'odette-ghost:fish-sticks':
      return finish(
        next,
        'Odette: Fish sticks are an honour, darling. Have YOU ever been on a box?',
      )
    case 'violet-ghost:brine-findings':
      add(next.flags, 'ghosts-heard-brine')
      if (has(next, 'lookalike-contract'))
        return finish(
          next,
          'Violet: A licensed look-alike? Honey, that’s my whole trade. She booked that girl for seven years and me for one night, and only one of us got a contract. Odette: You got a cape. Violet: I got eternity in Room 205.',
        )
      if (has(next, 'pawned-hexblade'))
        return finish(
          next,
          'Violet: Number three, in a pawn shop since 1975? Then it isn’t ours. Ours had a 5 on it, honey. I count things.',
        )
      return finish(
        next,
        'Violet: Fish sticks with a face on the box? The night of, she ordered room service and sent them back because the box was looking at her. I ate them. Professional courtesy.',
      )
    case 'nico:real-laguna': {
      const missing = missingChapterThreeClues(next)
      return finish(
        next,
        missing.length
          ? 'Norb: Mrs. Brine will not say it on our word alone, and neither will I in print. We need ' +
              listOf(missing) +
              '. Then we ask her who has been Laguna since 2017.'
          : 'Norb: The credit, the statement, the contract and the knife. Go and ask Laguna who has been Laguna since 2017, Iris. I will stand on the towel.',
      )
    }
    case 'nico:brine-findings':
      return finish(
        next,
        has(next, 'pawned-hexblade')
          ? 'Norb: A songwriter robbed of a song, a face sold twice and a knife in hock since 1975. A motive with a fish on the box, Iris. And her knife is number three, which tells us where it has been, not where she was. Accounted for is not acquitted.'
          : 'Norb: A songwriter robbed of a song and a face sold to a freezer. That is a grudge with a mailing address. It is not yet a murderer, and I will not print it as one.',
      )
  }
  return null
}

const CHAPTER_THREE_HOTSPOTS = new Set(
  Object.values(CHAPTER_THREE_ROOMS).flatMap((room) =>
    room.hotspots.map((hotspot) => hotspot.id),
  ),
)

/** Chapter Three answers to Look, Take, Use, Photograph and Talk. */
export function chapterThreeVerb(
  state: CaseState,
  next: CaseState,
  verb: Verb,
  target: string,
): CaseResult | null {
  if (!CHAPTER_THREE_HOTSPOTS.has(target)) return null
  const iris = state.actor === 'iris'
  if (verb === 'look') {
    switch (target) {
      case 'laguna':
        return finish(
          next,
          'Iris: Green-and-gold, heavily pregnant, feathery pink gills and a 1974 sequin gown cut down into a house robe. She hoses herself off mid-sentence and remembers every clause she ever signed.',
        )
      case 'gold-records':
        add(next.topics, 'lagoon-lullaby')
        return finish(
          next,
          has(state, 'records-hosed')
            ? 'Iris: Hosed and shining. The middle one has a plaque: LAGOON LULLABY, 1974, PRESENTED TO LAGUNA BRINE, SONGWRITER. That is a picture.'
            : 'Iris: Gold records nailed round the skirting like hubcaps, crusted in fifty years of gator mud. There are plaques under there somewhere.',
        )
      case 'garden-hose':
        return finish(
          next,
          'Iris: A green garden hose on a reel. Laguna sprays herself with it to keep from drying out. It also sprays everything else.',
        )
      case 'tadpole-pool':
        return finish(
          next,
          'Iris: A blue kiddie pool of tadpoles, a hundred little commas. Norb: Do not count them, Iris. They are counting us.',
        )
      case 'crawdad-boil':
        return finish(
          next,
          'Iris: A pot of crawdads the size of a hot tub, and a chalkboard of crawdad race odds. Odds-on favourite: Lil’ Pinchy, 3 to 1. Norb: Gambling, shellfish and open flame. A trifecta of things I refuse.',
        )
      case 'chest-freezer':
        add(next.topics, 'fish-sticks')
        return finish(
          next,
          'Iris: A chest freezer stacked with Lagoon Lass Fish Sticks. On every box, a smiling green lagoon girl from 1974. Laguna: The kids call the box Mama. It’s cheaper than therapy.',
        )
      case 'statement-coasters':
        add(next.topics, 'fish-sticks')
        if (!iris)
          return finish(
            next,
            'Norb: Those are not coasters, Iris. Those are quarterly royalty statements with iced tea on them. Photograph them before the tea finishes the job.',
          )
        return finish(
          next,
          'Iris: Coasters, soaked through with tea rings. Folded paper, printed in columns. HARKER LICENSING across the top.',
        )
      case 'guitar-case':
        add(next.topics, 'pawned-knife')
        return finish(
          next,
          has(state, 'pawn-ticket') || has(state, 'pawned-hexblade')
            ? 'Iris: A battered guitar case lined with fake velvet. The spot where the pawn ticket was is a little cleaner than the rest.'
            : 'Iris: A battered guitar case lined with fake velvet. Tucked into the lid, a soft old pawn ticket from 1975.',
        )
      case 'family-photos':
        return finish(
          next,
          'Iris: A crooked gallery of family photos. Graduations, a crawdad race, Delta with a trophy bass. In every single one, the same man is a blur at the back of a boat. Norb: Earl, presumably. Consistent, I will give him that.',
        )
      case 'console-tv':
        openCrypt(next)
        return finish(
          next,
          'Iris: A wooden console TV. On it, a glamorous green diva in gold sequins sings Lagoon Lullaby. LIVE FROM THE VELVET CRYPT, says the caption. LAGUNA, says the other caption. Laguna, from the porch: Turn that off, baby.',
        )
      case 'delta':
        return finish(
          next,
          'Iris: Coveralls tied at the waist, gill frills behind her ears, a wrench over one shoulder and a stare that could gut a catfish. She’s already decided whether she likes us. She hasn’t said.',
        )
      case 'pawn-case':
        add(next.topics, 'pawned-knife')
        if (has(state, 'pawn-case-open') || has(state, 'pawned-hexblade'))
          return finish(
            next,
            'Iris: The jewelled dagger lies pommel out now. A little engraved 3. Delta is watching my hands.',
          )
        if (!iris)
          return finish(
            next,
            'Norb: A jewelled 1964 stage dagger, pommel turned to the wall, so nobody reads its number. A pawned thing has a ticket, Iris, and a ticket has an owner. Or ask the woman with the key.',
          )
        return finish(
          next,
          'Iris: A glass case of pawned reels, a harmonica and one jewelled 1960s stage dagger, its pommel turned to the wall. I know that shape. Four went on the poster.',
        )
      case 'pawn-ledger':
        add(next.topics, 'pawned-knife')
        return finish(
          next,
          'Iris: A fat pawn ledger going back to the Nixon years. Delta’s handwriting from 2016 on, somebody else’s before.',
        )
      case 'route-map':
        add(next.topics, 'boat-route')
        return finish(
          next,
          'Iris: A laminated map of the canals with tour routes in red marker. Sunset Gator Spotting, Moonlight Crawdad Run, and one line all the way up to the Low End: THURSDAYS, CRYPT KITCHEN.',
        )
      case 'bait-freezer':
        add(next.topics, 'fish-sticks')
        return finish(
          next,
          'Iris: Fish sticks, sold as gator bait. A card in Delta’s handwriting: GATORS ONLY TRUST MAMA.',
        )
      case 'airboat':
        add(next.topics, 'boat-route')
        return finish(
          next,
          'Iris: A flat-bottomed airboat with a propeller the size of a ceiling fan’s angry uncle and a driver’s seat up on a frame. Norb: That is a fan in a cage, attached to a bathtub.',
        )
      case 'earls-spot':
        return finish(
          next,
          'Iris: An empty mooring post with a little arrow sign: EARL. A folding chair beside it, a cooler, a fishing hat. Everything but Earl.',
        )
      case 'boudreaux':
        if (!iris)
          return finish(
            next,
            'Norb, from the top of the bait-shop steps: I see two eyes and a great many teeth, Iris, and I am deducing from here.',
          )
        return finish(
          next,
          'Iris: Two lazy eyes and a snout by the lily pads. Delta says his name is Boudreaux and he’s sulking.',
        )
      case 'canal':
        add(next.topics, 'boat-route')
        return finish(
          next,
          'Iris: A black channel through the cypress, and way off down it, the neon of the Low End reflected on the water.',
        )
      case 'cherie':
        return finish(
          next,
          'Iris: Big teased honey-blonde hair, pink frills, a knotted plaid shirt and cowboy boots, and a plate of fish sticks balanced on one webbed hand. She has winked at everyone in the room, including the pool table.',
        )
      case 'bar-tv':
        openCrypt(next)
        return finish(
          next,
          'Iris: The TV over the bar. A green diva in gold sequins sings Lagoon Lullaby: LIVE FROM THE VELVET CRYPT, THE LOW END. Every head at the bar is turned away from it, on purpose.',
        )
      case 'tabloid-board':
        add(next.topics, 'fake-laguna')
        return finish(
          next,
          'Iris: Yellowed tabloid clippings. 1974: LAGUNA QUITS! 1975: LAGUNA’S FISHY NEW GIG! 2017: LAGUNA’S AMAZING NEW LOOK, with a glamorous green singer forty years younger. Somebody has drawn a moustache on her. Gently.',
        )
      case 'kitchen-pass':
        add(next.topics, 'fish-sticks')
        return finish(
          next,
          'Iris: The kitchen pass. A fryer basket of golden fish sticks waits under the bell. The menu board says LAGUNA PLATTER, $6.99.',
        )
      case 'pool-table':
        return finish(
          next,
          'Iris: A pool table with a cue taped together and the eight ball replaced by a crawdad.',
        )
      case 'coral':
        return finish(
          next,
          'Iris: A tall glamorous singer in gold sequins and shimmering green body paint that stops in a neat line at her wrists. Pink gill frills on her neck, one corner peeling. Golden contact lenses. Norb: Amphibians do not have tan lines, Iris.',
        )
      case 'crypt-sleeve':
        add(next.topics, 'lagoon-lullaby')
        add(next.flags, 'sleeve-backwards')
        if (!iris)
          return finish(
            next,
            'Norb: The original 1974 pressing. Lagoon Lullaby on the track list, and its writing credit printed backwards, letter for letter. Somebody at the printer wanted it to survive a sticker. Hold it up to a mirror, Iris. There is a whole wall of them.',
          )
        return finish(
          next,
          'Iris: The 1974 Velvet Crypt sleeve in a gilt frame: four velvet silhouettes and a column of tiny credits. LAGOON LULLABY, then a credit line printed backwards, and a reissue sticker over the forwards one that says HARKER MUSIC.',
        )
      case 'mirror-wall':
        return finish(
          next,
          'Iris: A whole wall of square mirror tiles. The stage, the candelabras and the mirror ball, all twice. The framed sleeve across the room shows up in it too, backwards. Which is to say, forwards.',
        )
      case 'stage-door':
        return finish(
          next,
          has(state, 'backstage-access')
            ? 'Iris: Two short and a long, and I’m from wardrobe. The dressing room is through here.'
            : 'Iris: A narrow door with a gold star and a sign: ARTISTS ONLY. Somebody on this bayou knows the knock.',
        )
      case 'mirror-ball':
        return finish(
          next,
          'Iris: A mirror ball the size of a beach ball, throwing stars across the velvet. Norb: Every one of those facets has been touched by a stepladder. I will not be looking up.',
        )
      case 'dressing-drawer':
        if (!iris)
          return finish(
            next,
            'Norb: Top drawer, gold seal, red ribbon. I can read the word LIKENESS from here. Photograph the last page, Iris. Witnesses sign on the last page.',
          )
        return finish(
          next,
          'Iris: A top drawer stuffed with fan mail, set lists and one thick document with a gold seal: AGREEMENT FOR THE LICENSED PERFORMANCE OF A LIKENESS.',
        )
      case 'gill-wigs':
        return finish(
          next,
          'Iris: Three foam heads in platinum-green wigs and pink feathery gill frills. The frills are latex. One has a tag on the inside.',
        )
      case 'vanity-mirror':
        return finish(
          next,
          'Iris: A bulb-ringed vanity, pots of green body paint, sponges, false eyelashes and a photo of the real thing in 1974, taped to the corner, for reference.',
        )
      case 'back-door':
        return finish(
          next,
          'Iris: The back door opens onto a little landing over the canal, with a lantern and a mooring rope. Delta’s Thursday stop.',
        )
    }
    return null
  }
  if (verb === 'take') {
    if (target === 'chest-freezer' || target === 'bait-freezer') {
      if (has(state, 'fish-stick-box'))
        return refuse(
          state,
          'Iris: One box of Mama is plenty. Norb: One box of anything frozen is plenty.',
        )
      add(next.inventory, 'fish-stick-box')
      add(next.topics, 'fish-sticks')
      return finish(
        next,
        target === 'bait-freezer'
          ? 'Iris takes a box of Lagoon Lass from the bait freezer and leaves two dollars on the counter. Delta: Gator bait. Don’t eat it. ...Fine, eat it. It’s the same box.'
          : 'Iris takes a box of Lagoon Lass from the freezer. Laguna, from the porch: Take two, baby, they’re cheaper than therapy.',
      )
    }
    if (target === 'guitar-case') {
      if (has(state, 'pawn-ticket') || has(state, 'pawned-hexblade'))
        return refuse(
          state,
          'Iris: Just a guitar case now. I am not stealing a woman’s guitar. I have SOME morals.',
        )
      add(next.inventory, 'pawn-ticket')
      add(next.topics, 'pawned-knife')
      return finish(
        next,
        'Iris slips the pawn ticket out of the lid: BRINE BOTTOMS BAIT & PAWN, 1975. ONE (1) JEWELLED DAGGER, $40. Laguna, from the porch: That’s mine, sugar. ...Go on, take it to Delta.',
      )
    }
    return refuse(state, NARRATOR_TAKE)
  }
  if (verb === 'photograph') {
    switch (target) {
      case 'gold-records':
        if (!has(state, 'records-hosed'))
          return refuse(
            state,
            'Iris photographs fifty years of gator mud. Norb: A fine study in brown. Wash it first, Iris. There is a hose.',
          )
        add(next.evidence, 'reversed-credit')
        openCrypt(next)
        return finish(
          next,
          'Iris photographs the plaque: LAGOON LULLABY, 1974, GOLD RECORD, PRESENTED TO LAGUNA BRINE, SONGWRITER. Norb: The label paid her a gold record for writing it, and Odette’s sleeve paid Harker Music the credit. Somebody reversed it, Iris, and kept the royalties for fifty years.',
        )
      case 'chest-freezer':
        add(next.topics, 'fish-sticks')
        return finish(
          next,
          'Iris: Click. A freezer full of Laguna smiling up at me. The fine print is on the back of the box, and the box is in the freezer.',
        )
      case 'statement-coasters':
        add(next.evidence, 'lagoon-lass')
        return finish(
          next,
          'Iris peels a coaster flat and photographs it: HARKER LICENSING, QUARTERLY STATEMENT. LAGOON LASS FISH STICKS, 4,112,880 UNITS. TALENT SHARE: $0.00. HAVE A FISHY DAY! Norb: Fifty years of statements, Iris, and every one of them says zero. That is not an accident. That is stationery.',
        )
      case 'family-photos':
        return finish(
          next,
          'Iris: Click. Earl is a blur in my photo too. Norb: Remarkable. He is out on the boat even in our evidence.',
        )
      case 'pawn-case':
        if (!has(state, 'pawn-case-open') && !has(state, 'pawned-hexblade'))
          return refuse(
            state,
            'Iris photographs the dagger through the glass. Pommel to the wall: no number. Delta: That case stays locked, sugar, unless Mama says or you ask me nice.',
          )
        add(next.evidence, 'pawned-hexblade')
        add(next.topics, 'pawned-knife')
        return finish(next, 'Iris photographs the pommel. ' + KNIFE_THREE)
      case 'pawn-ledger':
        add(next.evidence, 'pawn-ledger')
        add(next.topics, 'pawned-knife')
        return finish(
          next,
          'Iris photographs the 1975 page: ONE JEWELLED STAGE DAGGER, No. 3, L. BRINE, $40. NOT REDEEMED. Every year since, in different ink: STILL HERE.',
        )
      case 'route-map':
        add(next.topics, 'boat-route')
        return finish(
          next,
          'Iris: Click. One red line from this dock to the Velvet Crypt’s back door. Norb: A route. Delta will have to be asked; I am not driving a bathtub.',
        )
      case 'bar-tv':
        openCrypt(next)
        return finish(
          next,
          'Iris photographs the TV: the Laguna on stage, gold sequins, green paint, a perfect stage smile. Norb: Zoom on the wrists, Iris. Paint has edges. Skin does not.',
        )
      case 'tabloid-board':
        add(next.evidence, 'tabloid-2017')
        add(next.topics, 'fake-laguna')
        return finish(
          next,
          'Iris photographs the 2017 clipping: LAGUNA’S AMAZING NEW LOOK. Forty years younger overnight, “thanks to a luxury amphibian rebrand”. Norb: Nobody gets forty years younger, Iris. They get replaced.',
        )
      case 'crypt-sleeve':
        add(next.flags, 'sleeve-backwards')
        add(next.topics, 'lagoon-lullaby')
        return finish(
          next,
          'Iris: Click. In my photo the credit is still backwards. Who prints a credit backwards? Norb: Somebody who expected a sticker. Try the mirror wall.',
        )
      case 'mirror-wall':
      case 'dressing-drawer':
      case 'gill-wigs':
        break
    }
  }
  if (verb === 'photograph' || verb === 'use') {
    if (target === 'mirror-wall') {
      if (has(state, 'reversed-credit') && verb === 'use')
        return refuse(
          state,
          'Iris checks her lipstick in the mirror tiles. Norb: The credit is in the notebook, Iris. Your lipstick is not evidence.',
        )
      if (!has(state, 'sleeve-backwards'))
        return verb === 'use'
          ? refuse(
              state,
              'Iris checks her lipstick in the mirror tiles. Perfect. Now what is the backwards thing on the far wall?',
            )
          : finish(
              next,
              'Iris: Click. Me, the stage and the mirror ball, twice. Something backwards hangs on the far wall, too.',
            )
      add(next.evidence, 'reversed-credit')
      return finish(
        next,
        'Iris lines up the framed sleeve in the mirror tiles and shoots the reflection. Turned the right way round, the backwards credit reads: LAGOON LULLABY, WORDS AND MUSIC BY LAGUNA BRINE. The reissue sticker says HARKER MUSIC. Norb: The printer hid her name backwards so a sticker could not kill it. Reversed, Iris. The credit was reversed.',
      )
    }
  }
  if (verb === 'photograph') {
    switch (target) {
      case 'dressing-drawer':
        add(next.evidence, 'lookalike-contract')
        add(next.topics, 'fake-laguna')
        add(next.topics, 'the-contract')
        return finish(
          next,
          'Iris photographs the contract page by page. 2017: CORAL PIKE shall perform as “LAGUNA” under licence from HARKER LICENSING, likeness, voice, frills and song catalogue, until 2037. And on the last page, the witness line: a flourish nobody could read, over an address stamp, FANG HEIGHTS. Norb: Countersigned up the hill, Iris. Write that down. Do not underline it yet.',
        )
      case 'gill-wigs':
        add(next.evidence, 'latex-gills')
        return finish(
          next,
          'Iris turns a frill inside out and photographs the tag: LATEX GILL FRILL, SIZE M, PROPERTY OF HARKER LICENSING. DO NOT GET WET. Norb: Gills that must not get wet. That is the whole case in one label.',
        )
    }
    return null
  }
  if (verb === 'talk') {
    switch (target) {
      case 'laguna':
        add(next.flags, 'laguna-met')
        add(next.topics, 'real-laguna')
        add(next.topics, 'lagoon-lullaby')
        add(next.topics, 'fish-sticks')
        add(next.topics, 'pawned-knife')
        add(next.topics, 'earl')
        add(next.topics, 'iris-neck')
        return finish(
          next,
          iris
            ? 'Laguna: If you’re from Harker Licensing, I already ate the summons. She hoses her gills without looking up. Laguna: Reporters? Lord. Well. Sit on the step, not the flamingo. That one’s Earl’s.'
            : 'Laguna: A little man on a towel on my lawn. Sugar, you look like you need a hose-down worse than I do. Norb: I would rather die. Laguna: Out here, that’s on the menu.',
        )
      case 'delta':
        add(next.flags, 'delta-met')
        add(next.topics, 'laguna')
        add(next.topics, 'pawned-knife')
        add(next.topics, 'boat-route')
        add(next.topics, 'earl')
        add(next.topics, 'iris-neck')
        return finish(
          next,
          iris
            ? 'Delta: Bait’s in the tanks, pawn’s in the case, tours are on the map. You don’t look like any of those. Iris: Press. Delta: Worse.'
            : 'Delta: You gonna stand on that towel all night? Norb: Yes. Delta: ...Respect.',
        )
      case 'cherie':
        add(next.flags, 'cherie-met')
        add(next.topics, 'laguna')
        add(next.topics, 'fake-laguna')
        add(next.topics, 'fish-sticks')
        add(next.topics, 'earl')
        add(next.topics, 'iris-neck')
        add(next.topics, 'iris-tattoo')
        return finish(
          next,
          'Cherie: Welcome to the Gator Bait, y’all! Sit anywhere, ignore the TV, and don’t order the Laguna Platter unless you want to hear about it. You want to hear about it, don’t you? I can tell.',
        )
      case 'coral':
        add(next.flags, 'coral-met')
        add(next.topics, 'fake-laguna')
        add(next.topics, 'lagoon-lullaby')
        add(next.topics, 'iris-neck')
        return finish(
          next,
          iris
            ? 'Coral, between songs: Hi! I’m Laguna! Autographs after the second set, no flash, no touching the frills, they’re... sensitive. Iris: They’re latex. Coral: Section nine says they’re sensitive.'
            : 'Coral: Oh, a fan who doesn’t touch! You have no idea how rare you are.',
        )
    }
    return null
  }
  if (verb === 'use') {
    switch (target) {
      case 'garden-hose':
        if (has(state, 'laguna-met') && !has(state, 'trailer-welcome')) {
          add(next.flags, 'trailer-welcome')
          return finish(
            next,
            'Iris turns the hose on Laguna, nice and gentle. Her gills fluff up like a feather duster. Laguna: Ohhh, that’s the stuff. Nobody’s offered since Earl. All right, sugar. Come on in. Wipe your feet.',
          )
        }
        if (!has(state, 'records-hosed')) {
          add(next.flags, 'records-hosed')
          add(next.topics, 'lagoon-lullaby')
          return finish(
            next,
            'Iris hoses fifty years of gator mud off the gold records on the skirting. They come up shining like hubcaps, and the middle one has a little brass plaque.',
          )
        }
        return finish(
          next,
          'Iris waters the plastic flamingos. Norb, from behind the truck: They are plastic, Iris. Iris: Everybody deserves a drink.',
        )
      case 'gold-records':
        return refuse(
          state,
          has(state, 'records-hosed')
            ? 'Iris polishes the plaque with her sleeve. It was already clean. It’s a picture now.'
            : 'Iris spits on her thumb and rubs. Fifty years of gator mud laughs at her. There’s a hose right there.',
        )
      case 'crawdad-boil':
        return finish(
          next,
          'Iris drops a fiver on Lil’ Pinchy at 3 to 1. Lil’ Pinchy wanders off the track and into the boil. Norb: There is a lesson in that, and I decline to learn it.',
        )
      case 'console-tv':
        openCrypt(next)
        return finish(
          next,
          'Iris turns the TV off. Laguna, from the porch: Thank you, baby. Iris turns it back on to check the caption: LIVE FROM THE VELVET CRYPT. Laguna: Baby.',
        )
      case 'pawn-case':
        if (has(state, 'pawned-hexblade'))
          return refuse(
            state,
            'Delta: You got your picture. Hands off Mama’s knife.',
          )
        return refuse(
          state,
          'Iris tries the case. Locked, with a key on Delta’s bootlace. Delta: Ask nice, or bring me Mama’s ticket.',
        )
      case 'airboat':
        if (!has(state, 'airboat-ride'))
          return refuse(
            state,
            'Iris climbs into the driver’s seat. Delta, from the shop door: Nobody drives my boat but me, sugar. Ask me where you want to go.',
          )
        if (has(state, 'backstage-access'))
          return refuse(
            state,
            'Delta: Boat knows the way now. The Velvet Crypt landing’s straight up the canal from this dock.',
          )
        add(next.flags, 'backstage-access')
        openCrypt(next)
        return finish(
          next,
          'Delta yanks the cord and the propeller roars. Twenty minutes of cypress, fireflies and one very loud Norb in two life jackets, and the airboat noses up to a little landing under the Velvet Crypt. The back door is propped open with a brick. Delta: I’ll wait. Don’t steal nothing I’d have to pawn.',
        )
      case 'boudreaux':
        return refuse(
          state,
          'Iris leans over the dock toward Boudreaux. Delta: Don’t pet him, sugar, he’s sulking. He only eats for Mama’s face.',
        )
      case 'kitchen-pass':
        return finish(
          next,
          'Iris dings the order bell. A Laguna Platter appears instantly. Cherie: On the house, hon. Mama’s face is the only thing in here that’s free.',
        )
      case 'pool-table':
        return finish(
          next,
          'Iris breaks. The crawdad goes in the corner pocket. The bar applauds. Norb is standing on a chair.',
        )
      case 'stage-door':
        return finish(
          next,
          has(state, 'backstage-access')
            ? 'Iris knocks two short and a long. Iris: Wardrobe! The door swings open on the dressing room.'
            : 'Iris knocks. A voice: Password? Iris: Please? The voice: Cute. No. Somebody on the bayou knows how to knock on this door.',
        )
      case 'dressing-drawer':
        return finish(
          next,
          'Iris slides the drawer all the way open: fan mail, set lists, a sachet of glitter and the thick document with the gold seal. All it needs is a camera.',
        )
      case 'vanity-mirror':
        return finish(
          next,
          'Iris dabs a fingertip of green body paint on her nose. Norb: Iris. Iris: For the blog. Norb: Remove it before it goes in the blog.',
        )
      case 'back-door':
        return finish(
          next,
          has(state, 'airboat-ride')
            ? 'Iris looks out the back door. Delta’s airboat idles at the landing below. The way home is down there.'
            : 'Iris looks out on the canal landing. A boat could tie up here, if somebody on the bayou ran one this far.',
        )
    }
    return null
  }
  return null
}

/** Using an inventory item on a Chapter Three hotspot. */
export function chapterThreeItem(
  state: CaseState,
  next: CaseState,
  item: string,
  target: string,
): CaseResult | null {
  if (
    item === 'pawn-ticket' &&
    (target === 'delta' || target === 'pawn-case')
  ) {
    if (has(state, 'pawned-hexblade'))
      return refuse(
        state,
        'Delta: Already showed you, sugar. Keep the ticket. Mama likes to know somebody’s holding it.',
      )
    drop(next.inventory, 'pawn-ticket')
    add(next.flags, 'pawn-case-open')
    add(next.flags, 'ticket-redeemed')
    add(next.evidence, 'pawned-hexblade')
    add(next.topics, 'pawned-knife')
    return finish(
      next,
      'Delta reads the ticket, then reads it again, and staples it into the 1975 page of the ledger. She unlocks the case and turns the dagger round. ' +
        KNIFE_THREE,
    )
  }
  if (item === 'fish-stick-box' && target === 'coral') {
    if (has(state, 'coral-told'))
      return refuse(
        state,
        'Coral: I know, honey. I keep looking at the box. She’s got my smile. I mean, I’ve got hers.',
      )
    add(next.flags, 'coral-told')
    add(next.evidence, 'lookalike-contract')
    add(next.topics, 'the-contract')
    add(next.topics, 'fake-laguna')
    return finish(
      next,
      'Coral stares at the box for a long time: a green lagoon girl, 1974, with her smile. Coral: She’s real. They told me she retired to a spa. She pulls a folded copy out of her glove and hands it over. Coral: My contract. Read the last page. I never met who signed it, they did it up in Fang Heights. Tell her I’m sorry I sing it flat in the bridge. Norb: Countersigned up the hill, Iris. Write it down. Do not underline it yet.',
    )
  }
  if (item === 'fish-stick-box' && target === 'boudreaux') {
    if (has(state, 'gator-fed'))
      return refuse(
        state,
        'Boudreaux is asleep on his back, belly full of Lagoon Lass. Delta: Don’t wake him. He’s happy.',
      )
    add(next.flags, 'gator-fed')
    thank(next, 'delta')
    return finish(
      next,
      'Iris tosses Boudreaux a fish stick. He looks at Mama’s face on the box, sighs, and eats the whole handful. Delta, from the shop door: He ain’t eaten in a week. ...Thank you. That’s one I owe you.',
    )
  }
  if (item === 'fish-stick-box' && target === 'laguna')
    return finish(
      next,
      'Laguna takes the box, looks at her own 1974 smile and hands it back. Laguna: Kids call it Mama. Don’t let ’em see you holding it, they’ll think you’re adopting.',
    )
  if (item === 'camera' && target === 'cherie') {
    if (has(state, 'cherie-headshot'))
      return refuse(
        state,
        'Cherie: I already sent the last one to six agents, hon. Two wrote back. One was Earl.',
      )
    add(next.flags, 'cherie-headshot')
    thank(next, 'cherie')
    return finish(
      next,
      'Iris shoots Cherie a proper headshot under the neon gator: chin down, eyes up, frills fanned. Cherie: Is that ME? I look like Mama on the old records! I’m sending this to every agent in Midnight City. Except that one. You know the one.',
    )
  }
  if (item === 'camera' && target === 'coral')
    return refuse(
      state,
      'Coral: No flash, honey! Section eleven. The paint goes see-through.',
    )
  const joke = CHAPTER_THREE_WRONG_ITEM[item]?.[target]
  if (joke) return refuse(state, joke)
  return null
}

/** Combining two pocket items; null when Chapter Three has nothing to say. */
export function chapterThreeCombine(
  state: CaseState,
  first: string,
  second: string,
): CaseResult | null {
  const pair = [first, second].sort().join('+')
  if (pair === 'camera+fish-stick-box') {
    if (has(state, 'lagoon-lass'))
      return refuse(state, 'Iris already has the fine print on film.')
    const next = copy(state)
    add(next.evidence, 'lagoon-lass')
    add(next.topics, 'fish-sticks')
    return finish(
      next,
      'Iris flips the box and shoots the fine print against her colour card: LAGOON LASS LIKENESS USED UNDER LICENCE FROM HARKER LICENSING, 1975. ROYALTY TO TALENT: WAIVED (H.L.). Norb: Waived, by the licensor, on the talent’s behalf. Odette signed away Laguna’s money for her, Iris. That is the statement in one line.',
    )
  }
  if (pair === 'camera+pawn-ticket')
    return refuse(
      state,
      'Iris photographs the ticket. Norb: A picture of a promise to collect a knife. Take the ticket to the knife.',
    )
  if (pair === 'fish-stick-box+pawn-ticket')
    return refuse(
      state,
      'Iris tucks the pawn ticket into the fish-stick box. Norb: You have filed a knife under fish. Please un-file it.',
    )
  return null
}

/** Flirting with the Chapter Three cast (mature edition only). */
export function chapterThreeFlirt(
  state: CaseState,
  next: CaseState,
  target: string,
): CaseResult | null {
  if (target === 'cherie') {
    const level = next.gratitude.cherie ?? 0
    if (level >= 1 && !has(next, 'cherie-kiss')) {
      add(next.flags, 'cherie-kiss')
      return done(
        next,
        'Cherie: You made me look like a star. C’mere. She plants a big pink kiss on Iris that leaves frosted lipstick and one gill-frill hair behind. The neon gator sign pops a tube in sympathy. Outside, Norb is sitting in the truck with the windows up.',
      )
    }
    if (level >= 1)
      return done(
        next,
        'Cherie: Again? Honey, I got tables. Come back at last call. It’s always last call.',
      )
    return done(
      next,
      'Cherie: Ooh, a city girl. You’re cute, but I don’t kiss anybody who hasn’t seen my good side. Take my picture sometime. Under the gator.',
    )
  }
  if (target === 'delta') {
    const level = next.gratitude.delta ?? 0
    if (level >= 1 && !has(next, 'delta-spin')) {
      add(next.flags, 'delta-spin')
      return done(
        next,
        'Delta looks at Iris for a long, flat moment. Delta: You fed my gator. Come on. She takes Iris out on the airboat and lets her hold the stick, and they spin donuts through the cypress until the fan coughs out and they drift laughing into the reeds. From the dock, in two life jackets, Norb counts alligators out loud to give them privacy.',
      )
    }
    if (level >= 1)
      return done(
        next,
        'Delta: Once round the bayou is a date. Twice is a tour, and tours cost twenty dollars.',
      )
    return done(
      next,
      'Delta: You’re a lot, sugar. Boudreaux’s been sulking all week. Make him happy and I might smile. Might.',
    )
  }
  const lines: Record<string, string> = {
    laguna:
      'Laguna: Sugar, I’m eight months along and Earl’s out on the boat. Sit down and have a fish stick. That’s the best offer on this porch.',
    coral:
      'Coral: Contract says no fraternising with the press. Section fourteen. I’ve read it a LOT.',
  }
  return lines[target] ? done(next, lines[target]!) : null
}

/** What Norb says when Iris tries to reach a Chapter Three room too soon. */
export const CHAPTER_THREE_LOCKED: Record<ChapterThreeRoomId, string> = {
  'brine-bottoms':
    'Norb: Brine Bottoms is a later lead. Tonight we follow the one we have earned.',
  'laguna-trailer':
    'Laguna, through the screen door: If you’re from Harker Licensing, I already ate the summons. Delta or Cherie will vouch for a body, or you could make yourself useful.',
  'bait-shop': 'Norb: First the bayou, Iris.',
  'airboat-dock': 'Norb: First the bayou, Iris.',
  'gator-bait-bar': 'Norb: First the bayou, Iris.',
  'velvet-crypt':
    'Norb: We have no reason yet to visit a nightclub in the Low End. I would like to keep it that way, but somebody on the bayou will give us one.',
  'crypt-dressing-room':
    'Iris: ARTISTS ONLY. Somebody on the bayou knows the knock, or knows the canal.',
}

/** The flag each Chapter Three room needs, beyond being in Chapter Three. */
export const CHAPTER_THREE_GATES: Record<
  ChapterThreeRoomId,
  { flag: string; fallback: string }
> = {
  'brine-bottoms': { flag: 'bayou-lead', fallback: 'city-map' },
  'laguna-trailer': { flag: 'trailer-welcome', fallback: 'brine-bottoms' },
  'bait-shop': { flag: 'bayou-lead', fallback: 'brine-bottoms' },
  'airboat-dock': { flag: 'bayou-lead', fallback: 'bait-shop' },
  'gator-bait-bar': { flag: 'bayou-lead', fallback: 'brine-bottoms' },
  'velvet-crypt': { flag: 'crypt-lead', fallback: 'city-map' },
  'crypt-dressing-room': {
    flag: 'backstage-access',
    fallback: 'velvet-crypt',
  },
}

/**
 * The canal between Delta's dock and the dressing room is a boat ride, so
 * that one doorway also needs Delta's say-so, whichever way Iris goes.
 */
export function chapterThreeCanalLock(
  state: CaseState,
  from: string,
  to: string,
): string | null {
  const canal =
    (from === 'airboat-dock' && to === 'crypt-dressing-room') ||
    (from === 'crypt-dressing-room' && to === 'airboat-dock')
  if (!canal || has(state, 'airboat-ride')) return null
  return from === 'airboat-dock'
    ? 'Delta: That’s twenty minutes of canal, sugar, and nobody drives my boat but me. Ask me first.'
    : 'Iris: The canal’s right there, but there’s no boat. Out the front door, then.'
}

export function isChapterThreeRoom(room: string): room is ChapterThreeRoomId {
  return (CHAPTER_THREE_ROOM_IDS as readonly string[]).includes(room)
}
