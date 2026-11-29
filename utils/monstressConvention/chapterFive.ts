/**
 * MONSTRIQUE, Chapter 5: Six Decades of Screams. The Countess was on camera
 * all night, so Norb goes where the franchise keeps its memory: the
 * convention's Six Decades exhibition and its NEXT idol stage. Siobhan
 * MacRae, dropped from the 2024 line-up after a feud Odette sold twice, says
 * she was on stage at the Pack's dive bar all night. And under the Last Call
 * Motor Lodge, behind a hatch by the ice machine, Albina "Allie Gator", a
 * billed 1963 roadshow founder erased before Beach Hex, has been singing to
 * an empty chair since Chapter One.
 *
 * Four required clues, each with at least two routes: Siobhan's alibi (on
 * stage at the Kennel, eleven till four), Albina's signed 1963 roadshow
 * program (her billing, and on drums "Little Miss Nobody"), the five
 * Hexblades (four accounted for, number five signed out to the drummer) and
 * the hatch (Room 205's missing ice bucket at the foot of the sewer ladder).
 * The chapter ends when Iris asks Marta about Little Miss Nobody: every clue
 * now points at the night manager. Pointing is not proof, and nothing in
 * this chapter convicts or clears anybody.
 *
 * "Little Miss Scapegoat" (accusing Marta) is a topic, not an ending. Every
 * accusation is refused with a hint and changes nothing (Silas, 2026-11-28:
 * no way to fail or stall a run).
 *
 * One new supporting NPC, canonical (approved by Silas 2026-11-29): Vixie Rae, the adult
 * were-fox who replaced Siobhan in 2024 and mimes to her vocals. She holds
 * no route on her own: every clue she gives has two other routes. Dolores
 * (Chapter One's neighbour) works a dealer's table at the convention. Everyone
 * with a line is an adult. The opt-in mature beats (romance flags
 * `kennel-encore` and `panther-waltz`) are side content in romance.ts.
 * Story canon: conductor projects/monstress-convention/STORY-BIBLE.md.
 *
 * Every hotspot coordinate lives in CHAPTER_FIVE_ROOMS below, fitted to the
 * delivered paintings of round CH5-SIX-DECADES-R1 (utils/monstrique/
 * stageArt.ts): each pip sits on its painted prop. Like
 * chapterFour.ts, this module has no runtime import from prologue.ts.
 */
import type {
  CaseEnding,
  CaseResult,
  CaseState,
  HotelRoom,
  Verb,
} from './prologue'

export type ChapterFiveRoomId =
  | 'exhibit-hall'
  | 'next-stage'
  | 'pack-dive-bar'
  | 'sewer-tunnel'
  | 'sewer-dressing-room'

export type ChapterFiveEnding = 'little-miss-nobody'

export const CHAPTER_FIVE_ENDING: ChapterFiveEnding = 'little-miss-nobody'

/**
 * The chapter's filing: a case file, a chapter card and a scrapbook page on
 * MONSTRIQUE's endings allowance (Silas, 2026-11-29), with its painted plate.
 */
export const CHAPTER_FIVE_ENDING_TITLE = 'Little Miss Nobody'

/** The Chapter Four ending that earns the convention. */
export const CHAPTER_FIVE_OPENERS: readonly CaseEnding[] = ['on-camera']

/** The four clues Marta must hear before the chapter files. */
export const CHAPTER_FIVE_REQUIRED = [
  'pack-alibi',
  'roadshow-program',
  'hexblade-tally',
  'hatch-bucket',
] as const

export const CHAPTER_FIVE_ROOM_IDS: readonly ChapterFiveRoomId[] = [
  'exhibit-hall',
  'next-stage',
  'pack-dive-bar',
  'sewer-tunnel',
  'sewer-dressing-room',
]

export const CHAPTER_FIVE_ROOMS: Record<ChapterFiveRoomId, HotelRoom> = {
  'exhibit-hall': {
    id: 'exhibit-hall',
    label: 'Six Decades of Screams',
    district: 'DOWNTOWN',
    floor: 1,
    caption:
      'The convention’s retrospective hall: velvet ropes, pink banners, five framed sleeves on easels, a glass vitrine of jewelled daggers and a timeline banner that starts in 1964, its first panel freshly rolled over in grey. A black stage door at the back says STAFF ONLY.',
    exits: ['city-map', 'next-stage'],
    hotspots: [
      {
        id: 'dolores-dealer',
        label: 'Dolores, at her trading-card table',
        x: 74,
        y: 62,
        verbs: ['look', 'talk', 'ask'],
      },
      {
        id: 'hexblade-vitrine',
        label: 'The Hexblade vitrine',
        x: 11,
        y: 46,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'sign-out-sheet',
        label: 'Yellowed sign-out sheet in the vitrine',
        x: 6,
        y: 24,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'timeline-banner',
        label: 'Timeline banner, painted over at one end',
        x: 25,
        y: 28,
        verbs: ['look', 'use', 'photograph'],
      },
      {
        id: 'sleeve-wall',
        label: 'Sleeves on easels',
        x: 49,
        y: 42,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'deluxe-vinyl',
        label: 'Deluxe vinyl box set, 2024',
        x: 73,
        y: 45,
        verbs: ['look', 'take', 'photograph'],
      },
      {
        id: 'staff-door',
        label: 'Stage door, STAFF ONLY',
        x: 87,
        y: 36,
        verbs: ['look', 'use'],
      },
    ],
  },
  'next-stage': {
    id: 'next-stage',
    label: 'The NEXT Stage',
    district: 'DOWNTOWN',
    floor: 1,
    caption:
      'Backstage at Monstrique: NEXT. A glossy little idol stage under a neon star, a mixing desk with a reel-to-reel turning on it, a wall of photocards with faces cut out and glued over, and a rehearsal whiteboard full of crossed-out names.',
    exits: ['exhibit-hall'],
    hotspots: [
      {
        id: 'vixie',
        label: 'Vixie Rae, rehearsing',
        x: 64,
        y: 40,
        verbs: ['look', 'talk', 'ask'],
      },
      {
        id: 'sound-desk',
        label: 'Mixing desk and reel-to-reel',
        x: 14,
        y: 48,
        verbs: ['look', 'take', 'use', 'photograph'],
      },
      {
        id: 'photocard-wall',
        label: 'Wall of photocards',
        x: 71,
        y: 22,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'rehearsal-board',
        label: 'Rehearsal whiteboard',
        x: 93,
        y: 34,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'stage-mic',
        label: 'Microphone on the stage',
        x: 52,
        y: 30,
        verbs: ['look', 'use'],
      },
    ],
  },
  'pack-dive-bar': {
    id: 'pack-dive-bar',
    label: 'The Kennel',
    district: 'THE UNDERGROUND',
    floor: 0,
    caption:
      'The Kennel, a basement dive bar under the city: band stickers, a half-bald disco ball, a corner stage a foot high with a tartan amp, a chalkboard set list, and a record sleeve torn in half and stapled back together crooked behind the bar.',
    exits: ['city-map'],
    hotspots: [
      {
        id: 'siobhan',
        label: 'Siobhan MacRae, on the corner stage',
        x: 30,
        y: 58,
        verbs: ['look', 'talk', 'ask', 'flirt'],
      },
      {
        id: 'nyx',
        label: 'Nyx Sable, at the end of the bar',
        x: 70,
        y: 66,
        verbs: ['look', 'talk', 'ask', 'flirt'],
      },
      {
        id: 'set-list',
        label: 'Chalkboard set list',
        x: 28,
        y: 30,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'torn-sleeve',
        label: 'Torn Pack sleeve behind the bar',
        x: 62,
        y: 26,
        verbs: ['look', 'use', 'photograph'],
      },
      {
        id: 'tip-jar',
        label: 'Tip jar',
        x: 46,
        y: 46,
        verbs: ['look', 'take', 'use'],
      },
      {
        id: 'kennel-jukebox',
        label: 'Jukebox',
        x: 92,
        y: 62,
        verbs: ['look', 'use'],
      },
    ],
  },
  'sewer-tunnel': {
    id: 'sewer-tunnel',
    label: 'Under the Last Call',
    district: 'MOTEL ROW',
    floor: 0,
    caption:
      'The storm sewer under the Last Call Motor Lodge: wet brick, a slow channel of water, an iron ladder up to a square hatch with light round its edges, a rusty junction box, a trail of peeling publicity stills and, at the far end, a dressing-room door with a tarnished star.',
    exits: ['city-map', 'sewer-dressing-room'],
    hotspots: [
      {
        id: 'hatch-ladder',
        label: 'Ladder up to the hatch',
        x: 17,
        y: 35,
        verbs: ['look', 'use', 'photograph'],
      },
      {
        id: 'sewer-bucket',
        label: 'Dented ice bucket',
        x: 31,
        y: 72,
        verbs: ['look', 'take', 'photograph'],
      },
      {
        id: 'junction-box',
        label: 'Junction box and lever',
        x: 39,
        y: 42,
        verbs: ['look', 'use'],
      },
      {
        id: 'gator-stills',
        label: 'Trail of publicity stills',
        x: 64,
        y: 45,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'star-door',
        label: 'Dressing-room door with a star',
        x: 92,
        y: 45,
        verbs: ['look', 'use'],
      },
    ],
  },
  'sewer-dressing-room': {
    id: 'sewer-dressing-room',
    label: 'Albina’s Dressing Room',
    district: 'MOTEL ROW',
    floor: 0,
    caption:
      'A star’s dressing room built into a sewer vault: velvet drapes on wet brick, a cracked bulb-ringed mirror in a spotlight, a gramophone of applause, film cans, a steamer trunk of contracts and a projector aimed at an empty gilt chair.',
    exits: ['sewer-tunnel'],
    hotspots: [
      {
        id: 'albina',
        label: 'Albina “Allie Gator”, in her spotlight',
        x: 31,
        y: 56,
        verbs: ['look', 'talk', 'ask', 'flirt'],
      },
      {
        id: 'projector-chair',
        label: 'Projector and the empty chair',
        x: 9,
        y: 40,
        verbs: ['look', 'use'],
      },
      {
        id: 'cracked-mirror',
        label: 'Cracked mirror under the spotlight',
        x: 49,
        y: 35,
        verbs: ['look', 'use', 'photograph'],
      },
      {
        id: 'gramophone',
        label: 'Gramophone of applause',
        x: 66,
        y: 40,
        verbs: ['look', 'use'],
      },
      {
        id: 'contract-trunk',
        label: 'Steamer trunk of contracts',
        x: 83,
        y: 65,
        verbs: ['look', 'photograph'],
      },
    ],
  },
}

export const CHAPTER_FIVE_TOPICS: Record<string, string> = {
  'siobhan-alibi': 'Where Siobhan was all night',
  'the-feud': 'Siobhan and Nyx',
  'six-decades': 'Six Decades of Screams, 2024',
  'pack-masters': 'The Pack’s masters',
  'five-hexblades': 'The five Hexblades',
  'roadshow-1963': 'The 1963 roadshow',
  'allie-gator': 'Allie Gator, billed 1963',
  'the-hatch': 'The hatch by the ice machine',
  'little-miss-nobody': 'Little Miss Nobody',
  'little-miss-scapegoat': '“Little Miss Scapegoat”: accuse Marta',
  'harker-file-five': 'Harker File #5',
  'decades-findings': 'What the convention turned up',
}

export const CHAPTER_FIVE_EVIDENCE: Record<string, string> = {
  'pack-alibi':
    'Siobhan, on stage at the Kennel from 11 p.m. to 4 a.m., on the record',
  'roadshow-program':
    'Albina’s signed 1963 roadshow program: billed founder, and on drums, “Little Miss Nobody”',
  'hexblade-tally':
    'The five Hexblades: Nos. 1, 2 and 4 on loan, No. 3 in a bait shop, No. 5 signed out to the drummer',
  'hatch-bucket':
    'Room 205’s missing ice bucket, at the foot of the sewer ladder under the ice-alcove hatch, tan greasepaint on the handle',
  'deluxe-insert':
    'Six Decades deluxe box, 2024: a Siobhan collector insert, shipped three months after she was dropped',
  'painted-1963':
    'The convention timeline starts in 1964; the panel before it is freshly painted over',
  'cut-photocards':
    'NEXT photocards: Siobhan’s face cut out of every one, a new face glued over the hole',
  'shrine-replicas':
    'The motel shrine’s four Hexblades are 1999 letter openers in 1964 velvet; the fifth dent once held a real one',
  'harker-file-5': 'Harker File #5: the Pack feud, leaked from both sides',
}

export const CHAPTER_FIVE_ITEMS: Record<string, string> = {
  'pack-master': 'The Pack’s master reel',
}

export const CHAPTER_FIVE_GRACES: Record<
  string,
  { name: string; max: number }
> = {
  siobhan: { name: 'Siobhan MacRae', max: 1 },
  nyx: { name: 'Nyx Sable', max: 1 },
  albina: { name: 'Albina “Allie Gator”', max: 1 },
}

/** Who answers which Chapter Five topic (merged into availableTopics). */
export const CHAPTER_FIVE_TOPIC_TARGETS: Record<string, string[]> = {
  siobhan: [
    'siobhan-alibi',
    'the-feud',
    'six-decades',
    'pack-masters',
    'iris-neck',
    'iris-tattoo',
  ],
  nyx: [
    'the-feud',
    'siobhan-alibi',
    'pack-masters',
    'six-decades',
    'iris-neck',
  ],
  vixie: ['siobhan-alibi', 'six-decades', 'pack-masters'],
  'dolores-dealer': [
    'five-hexblades',
    'roadshow-1963',
    'six-decades',
    'little-miss-nobody',
  ],
  albina: [
    'allie-gator',
    'roadshow-1963',
    'the-hatch',
    'five-hexblades',
    'little-miss-nobody',
    'iris-neck',
  ],
  marta: [
    'little-miss-nobody',
    'little-miss-scapegoat',
    'five-hexblades',
    'the-hatch',
  ],
  'odette-ghost': [
    'harker-file-five',
    'decades-findings',
    'little-miss-nobody',
    'little-miss-scapegoat',
  ],
  'violet-ghost': [
    'decades-findings',
    'little-miss-nobody',
    'little-miss-scapegoat',
  ],
  nico: ['little-miss-nobody', 'decades-findings', 'little-miss-scapegoat'],
}

/** Flags that only the mature edition can set (romance payoffs). */
export const CHAPTER_FIVE_MATURE_HOTSPOTS: readonly string[] = []
export const CHAPTER_FIVE_MATURE_FLAGS = ['kennel-encore', 'panther-waltz']

/**
 * Chapter Five's own Sierra score: one hundred and four points in the mature
 * edition and one hundred in the general edition. Like the other chapters, it
 * is derived from evidence and flags, so saves need no field.
 */
export const CHAPTER_FIVE_SCORE_TABLE: Array<{
  key: string
  points: number
  mature?: true
  /** Flags that earn the same points: a romance's friendship alternate. */
  alt?: readonly string[]
}> = [
  { key: 'pack-alibi', points: 10 },
  { key: 'roadshow-program', points: 10 },
  { key: 'hexblade-tally', points: 10 },
  { key: 'hatch-bucket', points: 10 },
  { key: 'siobhan-met', points: 2 },
  { key: 'nyx-met', points: 2 },
  { key: 'albina-met', points: 2 },
  { key: 'vixie-met', points: 1 },
  { key: 'dealer-met', points: 1 },
  { key: 'backstage-pass', points: 2 },
  { key: 'sewer-lead', points: 3 },
  { key: 'albina-invite', points: 3 },
  { key: 'power-on', points: 2 },
  { key: 'deluxe-insert', points: 2 },
  { key: 'painted-1963', points: 2 },
  { key: 'cut-photocards', points: 2 },
  { key: 'shrine-replicas', points: 3 },
  { key: 'harker-file-5', points: 6 },
  { key: 'siobhan-heard', points: 2 },
  { key: 'nyx-heard', points: 2 },
  { key: 'albina-heard', points: 2 },
  { key: 'masters-returned', points: 3 },
  { key: 'pack-truce', points: 3 },
  { key: 'albina-portrait', points: 2 },
  { key: 'billing-1963', points: 3 },
  { key: 'roadshow-film', points: 2 },
  { key: 'ghosts-heard-decades', points: 2 },
  { key: 'chapter-five-filed', points: 6 },
  { key: 'kennel-encore', points: 2, mature: true, alt: ['friend-siobhan'] },
  { key: 'panther-waltz', points: 2, mature: true, alt: ['friend-nyx'] },
]

export function chapterFiveMaxScore(
  audience: 'general' | 'mature' = 'mature',
): number {
  return CHAPTER_FIVE_SCORE_TABLE.filter(
    (row) => audience === 'mature' || !row.mature,
  ).reduce((sum, row) => sum + row.points, 0)
}

export function chapterFiveScore(
  state: CaseState,
  audience: 'general' | 'mature' = 'mature',
): number {
  return CHAPTER_FIVE_SCORE_TABLE.reduce(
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
const REQUIRED_NAMES: Record<(typeof CHAPTER_FIVE_REQUIRED)[number], string> = {
  'pack-alibi': 'Siobhan’s alibi',
  'roadshow-program': 'the 1963 program',
  'hexblade-tally': 'all five knives',
  'hatch-bucket': 'what went down the hatch',
}

export function missingChapterFiveClues(state: CaseState): string[] {
  return CHAPTER_FIVE_REQUIRED.filter(
    (clue) => !state.evidence.includes(clue),
  ).map((clue) => REQUIRED_NAMES[clue])
}

function listOf(parts: readonly string[]): string {
  if (parts.length < 2) return parts.join('')
  return parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1)!
}

/** Every wrong combination gets a joke, Chapter Five edition. */
export const CHAPTER_FIVE_WRONG_ITEM: Record<string, Record<string, string>> = {
  'pack-master': {
    vixie:
      'Vixie: Don’t give it to ME! I just move my mouth. That’s her. That’s all her.',
    nyx: 'Nyx: Give it to her, not me. She’ll cry. I’d rather not watch. ...I’ll watch.',
    albina:
      'Albina: A master reel? Darling, mine were melted down for a sponsor’s ashtray in 1964. Give it to someone who can still be saved.',
    'dolores-dealer':
      'Dolores: Oh, I couldn’t, sweetie. Well. I could. I’d get four figures for it. Give it to the wolf girl.',
    marta: 'Marta: Not my band, honey. Not any more.',
    nico: 'Norb: Magnetic tape is a dust museum. Keep it away from my jacket.',
    'odette-ghost':
      'Odette: My masters! Give them here, darling. Violet: She can’t hold anything. Odette: I can hold a grudge.',
    'sound-desk':
      'Iris threads the reel back on the desk. Norb: You stole it in order to return it to the people you stole it from. Take it to Siobhan, Iris.',
    'kennel-jukebox':
      'Iris tries to feed a master reel into a jukebox. The jukebox, sensibly, declines.',
  },
  camera: {
    'sewer-bucket':
      'Iris: I should photograph it right where it fell. Norb: You are holding the camera at it, Iris. Press the button.',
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
function thank(state: CaseState, who: 'siobhan' | 'nyx' | 'albina'): void {
  const max = CHAPTER_FIVE_GRACES[who]!.max
  state.gratitude[who] = Math.min(max, (state.gratitude[who] ?? 0) + 1)
}
const inChapterFive = (state: CaseState) => state.chapter === 5

/** Any Chapter Five clue the ghosts and Norb can react to. */
function hasDecadesFindings(state: CaseState): boolean {
  return [
    ...CHAPTER_FIVE_REQUIRED,
    'deluxe-insert',
    'painted-1963',
    'cut-photocards',
    'shrine-replicas',
  ].some((clue) => state.evidence.includes(clue))
}

/** Topics that open whenever a Chapter Five clue lands in the notebook. */
function noteFindings(state: CaseState): void {
  if (hasDecadesFindings(state)) add(state.topics, 'decades-findings')
  if (
    state.evidence.includes('roadshow-program') ||
    state.evidence.includes('hexblade-tally')
  ) {
    add(state.topics, 'little-miss-nobody')
    add(state.topics, 'little-miss-scapegoat')
  }
  if (state.evidence.includes('hatch-bucket')) add(state.topics, 'the-hatch')
  if (state.evidence.includes('roadshow-program'))
    add(state.topics, 'roadshow-1963')
}

function finish(state: CaseState, line: string): CaseResult {
  noteFindings(state)
  return done(state, line)
}

/** The 1963 roadshow program, however Iris comes to read it. */
const THE_PROGRAM =
  'A little printed program, foxed at the edges: MONSTRIQUE! THE 1963 ROADSHOW. DRACULINA, ROXIE LUPIN, ALLIE GATOR, LAGUNA BRINE, FRANCESCA STEIN, and along the bottom in smaller type, ON DRUMS: LITTLE MISS NOBODY. Every girl has signed it. In the drummer’s space there is no name, only a thumbprint of old tan greasepaint.'

/** Francesca's 1964 sign-out sheet, however Iris comes to read it. */
const THE_TALLY =
  'HEXBLADES, BEACH HEX SET, 1964, in Francesca’s square hand. No. 1, the Countess. No. 2, Roxie. No. 3, Laguna. No. 4, Cleo. No. 5, DRUMS, and for a signature, a smudge of tan greasepaint.'

/** Accusing Marta: refused every time, by whoever Iris tries it on. */
const SCAPEGOAT: Record<string, string> = {
  marta:
    'Iris: Marta, I think you— Marta: Honey, if you’re about to call me something, do it with proof or do it with a tip. I take both. Norb, from the doorway: Nobody is being accused, Iris. “Little Miss Scapegoat” is a headline, not a finding.',
  'odette-ghost':
    'Odette: The night girl? Darling, she brought the ice. One does not get murdered by the help. Violet: One does not get murdered by anyone, usually. Norb: Nobody in this room is accusing anybody, ghosts included. Keep asking, Iris.',
  'violet-ghost':
    'Violet: The quiet lady in the gloves? Honey, I get accused of things for a living. Bring me more than a feeling. Norb: Precisely. A feeling is not a finding.',
}

/**
 * Chapter Five answers to Ask. Returns null for a target/topic pair this
 * chapter does not own, so the earlier chapters can answer instead.
 */
export function chapterFiveInterview(
  state: CaseState,
  next: CaseState,
  target: string,
  topic: string,
): CaseResult | null {
  const iris = state.actor === 'iris'
  if (topic === 'little-miss-scapegoat') {
    if (target === 'nico') {
      const missing = missingChapterFiveClues(state)
      return refuse(
        state,
        'Norb: You want to print LITTLE MISS SCAPEGOAT. I can see the headline in your eyes, Iris, and the lawsuit behind it. A paper that names the first person every clue points at has stopped investigating and started decorating. ' +
          (missing.length
            ? 'We still need ' +
              listOf(missing) +
              '. Then we ask Marta, we do not tell her.'
            : 'We have all four. Ask Marta about Little Miss Nobody. Ask, Iris.'),
      )
    }
    const line = SCAPEGOAT[target]
    return line ? refuse(state, line) : null
  }
  switch (target + ':' + topic) {
    case 'marta:little-miss-nobody': {
      const missing = missingChapterFiveClues(next)
      if (missing.length)
        return refuse(
          state,
          'Marta: Little Miss who, honey? Sign the register or stop leaning on my counter. Norb: She will not talk to a hunch, Iris. We still need ' +
            listOf(missing) +
            '.',
        )
      next.ending = CHAPTER_FIVE_ENDING
      add(next.flags, 'chapter-five-filed')
      add(next.topics, 'little-miss-nobody')
      return done(
        next,
        'Marta doesn’t look up from the register. Marta: Little Miss Nobody. Nobody’s called me that since 1964, honey. She sets down her pen and peels off one long white glove, and there is no hand inside it. Then the other glove. Then the scarf, and there is nobody inside that either. The stool spins. The bell over the door rings once. On the open register the pen writes, all by itself: GONE FOR ICE. Norb: The drummer nobody photographed, a knife signed out with a smudge of tan greasepaint, a shade sent to a post box on Motel Row and a bucket at the bottom of her hatch. Every clue in Midnight City now points at the night manager, Iris. Which is exactly when a careful paper stops pointing and starts proving. Chapter Five is filed.',
      )
    }
    case 'marta:five-hexblades':
      return finish(
        next,
        'Marta: My shrine’s all there, honey. Four knives. Count them. Norb: Four letter openers, madam, and five dents. Marta: Velvet stretches.',
      )
    case 'marta:the-hatch':
      return finish(
        next,
        'Marta: That hatch has been locked since the Johnson administration, honey. The key’s on my rack. It’s always on my rack. She does not look at the rack.',
      )
    case 'siobhan:siobhan-alibi':
      add(next.flags, 'siobhan-heard')
      return finish(
        next,
        'Siobhan: Where was I? Right here, hen, eleven till they turfed us out at four, playing every song Odette ever told us we couldnae. Ask anyone. Ask HER, she never took her eyes off me. Norb: Her own word is a statement, Iris, not an alibi. Find someone who would rather not give her one.',
      )
    case 'siobhan:the-feud':
      add(next.flags, 'siobhan-heard')
      return finish(
        next,
        'Siobhan: She stole my solo. Blood Moon, track three, my melody, her name on it. Then she leaked our demo so it looked like ME going behind the band. Nyx, from the bar: I did not leak anything. Siobhan: Then who did, the demo fairy? Nyx: Odette. Siobhan: ...Aye, well. Maybe. Doesnae mean you didnae steal the solo.',
      )
    case 'siobhan:six-decades':
      return finish(
        next,
        'Siobhan: Six Decades of Screams. They dropped me in March for being “insufficiently controlled”. In June the box set shipped with a collector card of my face in it. I’m a collectible, hen. I’m just no a member.',
      )
    case 'siobhan:pack-masters':
      return finish(
        next,
        has(next, 'masters-returned')
          ? 'Siobhan: I’ve got my voice back in a biscuit tin. Never letting it out of my sight. Or the tin.'
          : 'Siobhan: Odette owned our masters. Every note we ever sang. The new girl up at the convention mimes to MY vocals, did you know that? Fourteen thousand fans singing along to me, and nobody knows it’s me.',
      )
    case 'siobhan:iris-neck':
      return finish(
        next,
        'Siobhan: Is that a love bite? Och, an amateur. A wolf would’ve left a mark you could see from Glasgow.',
      )
    case 'siobhan:iris-tattoo':
      return finish(
        next,
        'Siobhan: You’ve got the logo on your BACK? I’ve got it on my contract, which is worse, because a tattoo you can laser.',
      )
    case 'nyx:the-feud':
      add(next.flags, 'nyx-heard')
      add(next.topics, 'siobhan-alibi')
      return finish(
        next,
        'Nyx folds her hands on the bar. Nyx: I wrote the choreography and half the hooks. She wrote the other half and sang all of it. Odette told the papers I stole her solo, then told Siobhan I leaked our demo. Neither was true. Both sold records. Precision, darling. Odette was precise.',
      )
    case 'nyx:siobhan-alibi':
      if (!has(next, 'nyx-heard'))
        return refuse(
          state,
          'Nyx: Her alibi? You haven’t asked about me yet. Precision, darling. Me first, then the wolf.',
        )
      add(next.evidence, 'pack-alibi')
      return finish(
        next,
        'Nyx slides her phone across the bar. Nyx: I filmed the whole set. I film every set. To see what she gets wrong. Eleven-oh-two to three-fifty-eight, timecoded, and she was on that stage for every second, getting all of it wrong. Norb: An alibi from a rival. The most reliable kind.',
      )
    case 'nyx:pack-masters':
      return finish(
        next,
        'Nyx: The masters? I kept a copy of our demo. Every version. I never sent it to anybody. I listen to it on the bus. Don’t tell her.',
      )
    case 'nyx:six-decades':
      return finish(
        next,
        'Nyx: They replaced her with a fox who can hit every mark and no notes. I choreographed it. It’s very clean. It’s very dead.',
      )
    case 'nyx:iris-neck':
      return finish(
        next,
        'Nyx: Two marks, uneven spacing, a little to the left. He’s nervous. Teach him to commit.',
      )
    case 'vixie:siobhan-alibi':
      add(next.evidence, 'pack-alibi')
      return finish(
        next,
        'Vixie, in a whisper: I was THERE. At the Kennel. In a hoodie and sunglasses, management would fire me into the sun. She played eleven till four. I filmed it, look, timestamps. Every song. I know all the words. They’re my words too, sort of. I mime them.',
      )
    case 'vixie:six-decades':
      return finish(
        next,
        'Vixie: I’m the new Siobhan. Everyone calls me that. My mum calls me that. I’m a were-fox, I’m from Swindon, and I have never once been allowed to sing.',
      )
    case 'vixie:pack-masters':
      return finish(
        next,
        'Vixie: That reel on the desk? That’s her voice. I just move my mouth. If somebody took it, I’d have to... sing. Oh no. Oh, I’d love that.',
      )
    case 'dolores-dealer:five-hexblades':
      add(next.evidence, 'hexblade-tally')
      add(next.evidence, 'shrine-replicas')
      return finish(
        next,
        'Dolores lays a trading card on the table like a royal flush. Dolores: Starlite Pictures, 1964, card number five, the misprint. THE DRUMMER: a drum kit, two sticks in mid-air and nobody holding them. The set came in fours, sweetie, except it didn’t. Francesca signed out five knives: one to each girl on the poster and number five to the drummer. And Marta’s lobby shrine? Letter openers, 1999. I sold her two.',
      )
    case 'dolores-dealer:roadshow-1963':
      add(next.flags, 'sewer-lead')
      return finish(
        next,
        'Dolores: Before Beach Hex there was a roadshow. My mother saw it in Toledo in 1963: five girls in sequins, a drum kit playing itself, and a giant white alligator who sang like Judy Garland in a drainpipe. Allie Gator. They painted her off the posters. People say she lives under your motel, sweetie. You’ve heard her. Everybody on Motel Row has heard her.',
      )
    case 'dolores-dealer:six-decades':
      return finish(
        next,
        'Dolores: The deluxe box? Four hundred dollars, sweetie, and it comes with a collector card of the wolf girl they fired. That’s the franchise. They sell you the person they threw out.',
      )
    case 'dolores-dealer:little-miss-nobody':
      return finish(
        next,
        'Dolores: The drummer? Nobody’s got a card of her, sweetie. That’s rather the point, isn’t it?',
      )
    case 'albina:allie-gator':
      add(next.flags, 'albina-heard')
      add(next.topics, 'roadshow-1963')
      return finish(
        next,
        'Albina: Allie Gator, darling. Billed. Paid. Second on the bill in the 1963 Monstrique roadshow, under the vampire and over the wolf. Forty cities by Greyhound. Then a sponsor in Toledo wanted a “more photogenic lead”, and by the Beach Hex sleeve I had never existed. They painted me off the poster with a roller. I heard the roller, darling. I was standing behind the poster.',
      )
    case 'albina:roadshow-1963':
      add(next.evidence, 'roadshow-program')
      return finish(
        next,
        'Albina draws something from inside her stole and holds it out with both claws. ' +
          THE_PROGRAM +
          ' Albina: Keep it safe. It’s the only thing in this city that remembers me correctly. Norb: A founder’s billing, in print, from the year they say she never existed.',
      )
    case 'albina:the-hatch':
      add(next.evidence, 'hatch-bucket')
      return finish(
        next,
        'Albina: My upstairs door? The night girl has the only key, darling, and in sixty years she has never once come down to say hello. Except that night. At the double clank the hatch opened, someone came halfway down my ladder, crying, and dropped something that rang like a bell. Then up again, and the bolt. I did not look. A star never looks at the stage door. It’s still lying there: a motel ice bucket. I left it for the stagehands.',
      )
    case 'albina:five-hexblades':
      add(next.evidence, 'hexblade-tally')
      return finish(
        next,
        'Albina: Francesca’s daggers! I watched her sign them out on the Beach Hex set, from behind a flat. One each for the poster four, numbered, and number five to the drummer, because that poor girl had nothing of her own. I watched her sign for it. Well. I watched the pen sign for it.',
      )
    case 'albina:little-miss-nobody':
      return finish(
        next,
        'Albina: Our drummer! The sweetest girl in the roadshow and the only one paid less than me. You couldn’t see her, darling, and she preferred it that way. They erased her before they erased me. She took a job upstairs in 1965 and never came down.',
      )
    case 'albina:iris-neck':
      return finish(
        next,
        'Albina: A love bite! How continental. In my day we had them covered by the wardrobe girl and denied by the studio.',
      )
    case 'odette-ghost:harker-file-five':
      add(next.evidence, 'harker-file-5')
      add(next.evidence, 'pack-alibi')
      add(next.topics, 'the-feud')
      return finish(
        next,
        iris
          ? 'Odette: File Five, darling: the Pack. I leaked Nyx’s demo with Siobhan’s name on it and told the papers Nyx stole the solo. Two girls who hate each other sell twice the records. Violet: That’s monstrous. Odette: That’s marketing. And I never trusted that wolf, so I had a man at her dive bar the night I died. His report’s in the file: on stage from eleven until four. Paid in advance. I can’t get a refund.'
          : 'Odette: File Five, little man. The Pack feud, a leaked demo, and a private detective’s report that the wolf was on stage all night. Do not lick the file. It is the only one with a receipt.',
      )
    case 'odette-ghost:decades-findings':
      return finish(
        next,
        has(next, 'hatch-bucket')
          ? 'Odette: Our ice bucket? In the SEWER? Darling, I tipped nobody and the ice still left by the floor.'
          : has(next, 'roadshow-program')
            ? 'Odette: A 1963 program. I inherited that tour on paper, darling, and the alligator was never on the paper. I made very sure of that. Violet: You made sure of everything. Odette: It’s called a catalogue.'
            : 'Odette: The convention, darling? My convention. Every badge has my ten percent printed on the back in very small type.',
      )
    case 'odette-ghost:little-miss-nobody':
      return finish(
        next,
        'Odette: Little Miss Nobody? There was no drummer, darling. There was a drum kit and a girl nobody could photograph. When I inherited the catalogue she was never on the paperwork. That was rather the point. Violet: You erased an invisible woman. Odette: Somebody had to.',
      )
    case 'violet-ghost:decades-findings':
      add(next.flags, 'ghosts-heard-decades')
      if (has(next, 'hatch-bucket'))
        return finish(
          next,
          'Violet: Our ice bucket went down a hatch? Honey, the ice came in by itself and left by itself, and both times I smelled cold cream. Odette: Nobody smells anything after gin. Violet: I wasn’t drinking. I was working.',
        )
      if (has(next, 'pack-alibi'))
        return finish(
          next,
          'Violet: The wolf girl was on stage all night? Good for her. I was on stage all night too. Mine had a smaller audience and a worse ending.',
        )
      return finish(
        next,
        'Violet: A convention, a dive bar and a sewer. You get all the nightlife. Bring me a photocard. Something to haunt with.',
      )
    case 'violet-ghost:little-miss-nobody':
      return finish(
        next,
        'Violet: The quiet lady who brought the ice? Honey, she was sweet to me. She said the cape suited me. ...I was watching the door in the mirror all night, you know. Everybody asks what I saw. Nobody ever asks what I heard.',
      )
    case 'nico:little-miss-nobody': {
      const missing = missingChapterFiveClues(next)
      return finish(
        next,
        missing.length
          ? 'Norb: We ask Marta about the drummer when we can show her what everybody else already knows. We need ' +
              listOf(missing) +
              '. Then we ask, Iris. We do not accuse.'
          : 'Norb: The alibi, the program, the five knives and the bucket. Go and ask Marta about Little Miss Nobody, Iris. Ask. I will wait on the doormat.',
      )
    }
    case 'nico:decades-findings':
      return finish(
        next,
        has(next, 'hatch-bucket')
          ? 'Norb: A bucket at the bottom of a hatch that only one key upstairs can open. Iris, that is a very tidy arrow. I distrust tidy arrows the way I distrust communal soap.'
          : has(next, 'pack-alibi')
            ? 'Norb: Siobhan was on stage all night with a rival filming her. An alibi, Iris. Not an acquittal. I will not print either.'
            : 'Norb: A convention, a dive bar and a sewer. Three places with excellent motives and worse ventilation. Keep looking, Iris.',
      )
  }
  return null
}

const CHAPTER_FIVE_HOTSPOTS = new Set(
  Object.values(CHAPTER_FIVE_ROOMS).flatMap((room) =>
    room.hotspots.map((hotspot) => hotspot.id),
  ),
)

/** Chapter One hotspots that answer differently in Chapter Five. */
function chapterFiveMotel(
  state: CaseState,
  next: CaseState,
  verb: Verb,
  target: string,
): CaseResult | null {
  if (target === 'sewer-hatch') {
    if (verb === 'look')
      return finish(
        next,
        'Iris: The locked hatch by the ice machine. Under it, a husky voice runs scales. Ma, me, MI, MO, MONSTRIQUE.',
      )
    if (verb === 'use') {
      if (has(state, 'sewer-lead'))
        return refuse(
          state,
          'Iris knocks. From below: The stage door, darling! Round the back, by the storm drain! Norb: We use the stage door, Iris. Like professionals.',
        )
      add(next.flags, 'sewer-lead')
      add(next.topics, 'the-hatch')
      return finish(
        next,
        'Iris knocks on the hatch. The singing stops. A grand, husky voice: Fans use the stage door, darling. Round the back of the motel, by the storm drain on Motel Row. And knock. Norb: She has a stage door. Of course she has a stage door.',
      )
    }
    return null
  }
  if (target === 'sewers' && verb === 'look') {
    if (!has(state, 'sewer-lead'))
      return refuse(
        state,
        'Iris: A storm drain on Motel Row, right behind the Last Call. Norb: Something under our motel has been singing since the night we arrived, Iris. Find out who before we go down there.',
      )
    return done(
      next,
      'Iris: The storm drain behind the Last Call, and a little painted arrow on the grate: STAGE DOOR. Norb: Use the exits, Iris. I will descend last, and holding my breath.',
    )
  }
  if (target === 'memorabilia-case') {
    if (verb === 'look')
      return finish(
        next,
        'Iris: Four jewelled Hexblades on velvet, and under each hilt a little price sticker: $29.95, HARKER LICENSING, 1999. The velvet is 1964. So are the five dents.',
      )
    if (verb === 'photograph') {
      add(next.evidence, 'shrine-replicas')
      return finish(
        next,
        'Iris photographs the shrine with the flash: four 1999 letter openers in 1964 velvet, and a fifth dent that once held something heavier. Marta: Don’t smudge the glass. Norb: Somebody kept the velvet for sixty years, Iris, and swapped the knives.',
      )
    }
  }
  return null
}

/** Chapter Five answers to Look, Take, Use, Photograph and Talk. */
export function chapterFiveVerb(
  state: CaseState,
  next: CaseState,
  verb: Verb,
  target: string,
): CaseResult | null {
  if (inChapterFive(state)) {
    const motel = chapterFiveMotel(state, next, verb, target)
    if (motel) return motel
  }
  if (!CHAPTER_FIVE_HOTSPOTS.has(target)) return null
  const iris = state.actor === 'iris'
  if (verb === 'look') {
    switch (target) {
      case 'dolores-dealer':
        return finish(
          next,
          'Iris: Dolores from Room 204, in a sequinned cardigan, behind a folding table of trading-card binders and a sign: BUY, SELL, GOSSIP. She is already waving.',
        )
      case 'hexblade-vitrine':
        add(next.topics, 'five-hexblades')
        return finish(
          next,
          'Iris: Three jewelled daggers on red velvet. No. 1, LENT BY THE COUNTESS, FANG HEIGHTS. No. 2, LENT BY R. LUPIN. No. 4, LENT BY MAISON PAPPATRA. Slot three holds a card: PAWNED 1975, BRINE BOTTOMS, and someone has written STILL HERE. Slot five is an empty dent and a card: NO RECORD.',
        )
      case 'sign-out-sheet':
        add(next.topics, 'five-hexblades')
        if (!iris)
          return finish(
            next,
            'Norb: A sign-out sheet. Five lines and four signatures. Photograph it, Iris. The fifth signature is not a signature.',
          )
        return finish(
          next,
          'Iris: A yellowed sheet pinned at the back of the vitrine, in square capitals: HEXBLADES, SIGNED OUT. Five lines. Four names.',
        )
      case 'timeline-banner':
        add(next.topics, 'roadshow-1963')
        return finish(
          next,
          has(state, 'billing-1963')
            ? 'Iris: The timeline starts in 1963 now, with a photograph of a printed program taped over the grey paint. ALLIE GATOR, second on the bill.'
            : 'Iris: SIX DECADES OF SCREAMS, 1964 to 2024, panel after panel. To the left of 1964, one more panel rolled over in flat grey, the roller still leaning under it. Through the paint, faintly, sequins and a long white snout.',
        )
      case 'sleeve-wall':
        add(next.topics, 'six-decades')
        return finish(
          next,
          'Iris: Seven albums and five easels: velvet, chrome, rain, black lace and deluxe gold. Surf and idol pink only made the timeline banner. Every sleeve has somebody missing from it. You can tell which by the shape of the smile next to the gap.',
        )
      case 'deluxe-vinyl':
        add(next.topics, 'six-decades')
        add(next.topics, 'pack-masters')
        return finish(
          next,
          'Iris: The 2024 deluxe box, gold foil, four hundred dollars, and propped in the lid a glossy collector card of a grinning wolf girl in tartan: SIOBHAN MACRAE, LIMITED EDITION.',
        )
      case 'staff-door':
        return finish(
          next,
          'Iris: A black stage door, a red light, STAFF ONLY. Behind it, the thump of a backing track and a sweet voice singing that doesn’t quite match the lips I can see through the gap.',
        )
      case 'vixie':
        return finish(
          next,
          'Iris: A were-fox idol in candy-pink sequins and a headset mic, copper buns, black-tipped ears, a fluffy tail and a laminated cue card. She is mouthing every word perfectly, and none of the voice is hers.',
        )
      case 'sound-desk':
        add(next.topics, 'pack-masters')
        return finish(
          next,
          has(state, 'pack-master') || has(state, 'masters-returned')
            ? 'Iris: A mixing desk with an empty reel-to-reel. Vixie keeps glancing at it like it might bite.'
            : 'Iris: A mixing desk and a reel-to-reel turning. Masking tape on the reel: SIX DECADES, LEAD VOX, S. MACRAE (DO NOT CREDIT).',
        )
      case 'photocard-wall':
        add(next.topics, 'six-decades')
        return finish(
          next,
          'Iris: Rows of NEXT photocards. On every Pack card one face has been neatly cut out with scissors and a fox’s face glued over the hole. The scissors are still on the shelf.',
        )
      case 'rehearsal-board':
        add(next.topics, 'siobhan-alibi')
        return finish(
          next,
          'Iris: Arrows, marks and crossed-out names. In red, in the corner: S.M. PLAYING THE KENNEL TUES 11 TIL LATE. LEGAL SAYS IGNORE.',
        )
      case 'stage-mic':
        return finish(
          next,
          'Iris: A chrome mic on a stand, taped to its mark. The cable runs to a speaker that isn’t switched on.',
        )
      case 'siobhan':
        return finish(
          next,
          'Iris: Wild russet mane, wolf ears, a studded collar, a tartan kilt and platform boots, tuning a battered guitar on a stage a foot high. She looks like she’d start a fight for you and then make you a cup of tea.',
        )
      case 'nyx':
        return finish(
          next,
          'Iris: A sleek black panther in angular tailoring, one chrome cuff, a tail curled round the bar stool. She is watching Siobhan tune up as if counting every mistake, and she has not missed one.',
        )
      case 'set-list':
        add(next.topics, 'siobhan-alibi')
        return finish(
          next,
          'Iris: THE PACK, REUNION, TUES, 11 PM TIL THEY THROW US OUT, and twelve songs in chalk. Down the side the bartender has tallied every hour. Near the bottom, in different chalk: 3:10, POLICE, NOISE.',
        )
      case 'torn-sleeve':
        add(next.topics, 'the-feud')
        return finish(
          next,
          has(state, 'pack-truce')
            ? 'Iris: The Pack’s sleeve, stapled straight at last. Wolf on the left, panther on the right, nobody’s face cut off.'
            : 'Iris: A Pack single, torn clean in half and stapled back crooked: a wolf girl on one side, a panther girl on the other, neither quite meeting the other’s eye.',
        )
      case 'tip-jar':
        add(next.topics, 'pack-masters')
        return finish(
          next,
          'Iris: A big glass tip jar of crumpled bills, labelled in marker: FOR THE MASTERS. It is a long way from full.',
        )
      case 'kennel-jukebox':
        return finish(
          next,
          'Iris: A bubbling old jukebox. B7: THE PACK, “BLOOD MOON (DEMO)”. Somebody has scratched NOT THE REAL ONE into the glass.',
        )
      case 'hatch-ladder':
        add(next.topics, 'the-hatch')
        return finish(
          next,
          'Iris: An iron ladder up to a square steel hatch, light round its edges and the bolt on this side. Above it, faintly, the ice machine clanks twice.',
        )
      case 'sewer-bucket':
        add(next.topics, 'the-hatch')
        return finish(
          next,
          'Iris: A dented steel ice bucket on its side at the foot of the ladder, LAST CALL MOTOR LODGE stamped on the rim. A smear of tan on the handle. Norb: Do not touch it. Photograph it exactly where it fell.',
        )
      case 'junction-box':
        return finish(
          next,
          has(state, 'power-on')
            ? 'Iris: The lever is up and humming. Every dead bulb in the tunnel is alive.'
            : 'Iris: A rusty junction box with a big knife-switch lever, down. A cable runs off along the ceiling toward the starred door.',
        )
      case 'gator-stills':
        return finish(
          next,
          'Iris: Peeling black-and-white stills, pasted up the tunnel one after another: a towering white alligator in feathers and pearls, mid-high-note, mid-bow, mid-triumph. TOLEDO, 1963. DAYTON, 1963. AKRON, 1963.',
        )
      case 'star-door':
        return finish(
          next,
          'Iris: A dressing-room door in the brick with a tarnished gold star: MISS ALLIE GATOR. A string of dead bulbs round the frame. Behind it, applause on a record.',
        )
      case 'albina':
        return finish(
          next,
          'Iris: Over six feet of white alligator in a rose satin dressing gown, a moth-eaten feather stole, pearls and a tilted rhinestone crown, blue eyeshadow and red lipstick on a snout as long as my arm. She is bowing to an empty chair, and she means it.',
        )
      case 'projector-chair':
        return finish(
          next,
          'Iris: An old projector on a wheeled stand, a reel threaded, aimed across the room at an empty gilt chair with a velvet cushion. Albina: That is the best seat in the house, darling. It is reserved.',
        )
      case 'cracked-mirror':
        return finish(
          next,
          'Iris: A theatre mirror ringed with bulbs, cracked straight across. In it, me, Norb, and a very large alligator fixing her lipstick in the bottom half.',
        )
      case 'gramophone':
        return finish(
          next,
          'Iris: A wind-up gramophone with a brass horn. The record label, in faded ink: APPLAUSE (LONG).',
        )
      case 'contract-trunk':
        return finish(
          next,
          'Iris: A steamer trunk spilling ribboned contracts, every one signed ALLIE GATOR in a big looping hand. On top, a little printed program.',
        )
    }
    return null
  }
  if (verb === 'take') {
    if (target === 'sound-desk') {
      if (has(state, 'pack-master') || has(state, 'masters-returned'))
        return refuse(
          state,
          'Iris: The reel’s already gone home, or on its way. Vixie: Please don’t take the headphones too.',
        )
      add(next.inventory, 'pack-master')
      add(next.topics, 'pack-masters')
      return finish(
        next,
        'Iris lifts the reel off the deck. The backing track stops. On stage, Vixie keeps miming for two bars, then stops too, and very quietly, in a small real voice, sings the next line herself. It is not bad. Norb: That reel belongs to the person singing on it, Iris. Take it to her.',
      )
    }
    const jokes: Record<string, string> = {
      'deluxe-vinyl':
        'Iris weighs the box set. Dolores, from her table: Four hundred dollars, sweetie, or a very convincing distraction. Iris puts it down.',
      'tip-jar':
        'Iris’s hand hovers over the tip jar. Siobhan: Hen. Iris puts in a dollar instead. It is her last dollar. Norb: Noble. Unhygienic.',
      'sewer-bucket':
        'Norb: Evidence stays where it fell, Iris. That is the one rule I have that is not about germs. Photograph it.',
    }
    return refuse(state, jokes[target] ?? NARRATOR_TAKE)
  }
  if (verb === 'photograph') {
    switch (target) {
      case 'hexblade-vitrine':
        return finish(
          next,
          'Iris: Click. Three knives, one card from a bait shop and one card that says NO RECORD. Norb: The sheet at the back, Iris. A record always says who signed for it.',
        )
      case 'sign-out-sheet':
        add(next.evidence, 'hexblade-tally')
        return finish(
          next,
          'Iris photographs the sheet through the glass. ' +
            THE_TALLY +
            ' Norb: Five knives, all accounted for. Four by name, and one by makeup.',
        )
      case 'timeline-banner':
        add(next.evidence, 'painted-1963')
        add(next.topics, 'roadshow-1963')
        return finish(
          next,
          'Iris photographs the grey panel with the flash raking across it: under the fresh paint, the outline of a sequinned gown and a long snout, and the date 1963. Norb: Somebody erased her in 1964 and again this week. That is a very committed erasure.',
        )
      case 'sleeve-wall':
        return finish(
          next,
          'Iris: Click. Seven albums, five easels and a gap in every sleeve.',
        )
      case 'deluxe-vinyl':
        add(next.evidence, 'deluxe-insert')
        add(next.topics, 'six-decades')
        return finish(
          next,
          'Iris photographs the collector card and the box’s small print: LINE-UP CONFIRMED MARCH 2024. SHIPPED JUNE 2024. INCLUDES SIOBHAN MACRAE COLLECTOR INSERT. Norb: They dropped her in March and sold her in June. That is not a franchise, Iris. That is a pawn shop with a logo.',
        )
      case 'sound-desk':
        return finish(
          next,
          'Iris: Click. A reel-to-reel and a strip of masking tape that says DO NOT CREDIT in capital letters.',
        )
      case 'photocard-wall':
        add(next.evidence, 'cut-photocards')
        return finish(
          next,
          'Iris photographs the wall: forty Pack photocards, the same face cut out of every one, a fox glued over the hole. Norb: Somebody did this one card at a time, Iris, with very small scissors. I find that more frightening than the sewers.',
        )
      case 'rehearsal-board':
        return finish(
          next,
          'Iris: Click. LEGAL SAYS IGNORE, in red. Norb: A schedule is not an alibi, Iris. It is a rumour with a pen.',
        )
      case 'set-list':
        add(next.evidence, 'pack-alibi')
        return finish(
          next,
          'Iris photographs the chalkboard: twelve songs, the bartender’s tally every hour from eleven to four, PACK STILL ON, and at 3:10, POLICE CALLED, NOISE, OFFICER RECORDS BAND ON STAGE, BAND REFUSES TO STOP. Norb: An alibi written down by a police officer who wanted her to be anywhere else. The best kind.',
        )
      case 'torn-sleeve':
        return finish(
          next,
          'Iris: Click. A wolf and a panther, stapled together, looking anywhere but at each other.',
        )
      case 'hatch-ladder':
        return finish(
          next,
          'Iris: Click. A ladder, a hatch and a slice of motel light. Norb: A door with the bolt on the wrong side for the people upstairs.',
        )
      case 'sewer-bucket':
        add(next.evidence, 'hatch-bucket')
        add(next.topics, 'the-hatch')
        return finish(
          next,
          'Iris photographs the bucket where it lies: LAST CALL MOTOR LODGE on the rim, a dent where it hit the brick, and on the handle a thumb-wide smear of old tan greasepaint. Norb: Room 205’s missing ice bucket. It did not leave by the door, Iris. It left by the floor.',
        )
      case 'gator-stills':
        return finish(
          next,
          'Iris: Click. Three cities, three high notes, one alligator. Albina, from behind the door: My good side is ALL of them, darling.',
        )
      case 'cracked-mirror':
        return finish(
          next,
          'Iris: Click. A crack, a spotlight and half an alligator. Norb: Mirrors in this city are either missing or broken. I find I prefer the sewers.',
        )
      case 'contract-trunk':
        add(next.evidence, 'roadshow-program')
        return finish(
          next,
          'Iris photographs the program on top of the trunk. ' +
            THE_PROGRAM +
            ' Norb: Billed, signed and in print in 1963. And a drummer who signed with makeup.',
        )
    }
    return null
  }
  if (verb === 'talk') {
    switch (target) {
      case 'dolores-dealer':
        add(next.flags, 'dealer-met')
        add(next.flags, 'backstage-pass')
        add(next.topics, 'five-hexblades')
        add(next.topics, 'roadshow-1963')
        add(next.topics, 'six-decades')
        return finish(
          next,
          iris
            ? 'Dolores: Well, if it isn’t the girl from 207! I’ve got a table now, sweetie. Retirement is a racket. Here, take my spare lanyard, DEALER, ALL AREAS. It isn’t, but nobody checks a woman my age.'
            : 'Dolores: And the little man in gloves! Don’t touch the binders, I know, I know. Take this lanyard for your girl, it gets you backstage. Norb: I will not wear a lanyard. Dolores: I’ll hang it on Iris.',
        )
      case 'vixie':
        add(next.flags, 'vixie-met')
        add(next.topics, 'siobhan-alibi')
        add(next.topics, 'six-decades')
        add(next.topics, 'pack-masters')
        return finish(
          next,
          (has(state, 'pack-master') || has(state, 'masters-returned')
            ? 'Vixie stops humming to herself and goes pink to the ear tips.'
            : 'Vixie stops miming. The voice in the speakers carries on without her.') +
            ' Vixie: Oh! Press! Hi! I’m Vixie, I’m the new... I’m in the Pack now. Please don’t ask me to sing. I mean, you can ask. Management will say no.',
        )
      case 'siobhan':
        add(next.flags, 'siobhan-met')
        add(next.topics, 'siobhan-alibi')
        add(next.topics, 'the-feud')
        add(next.topics, 'six-decades')
        add(next.topics, 'pack-masters')
        add(next.topics, 'iris-neck')
        add(next.topics, 'iris-tattoo')
        return finish(
          next,
          iris
            ? 'Siobhan: A reporter! In the Kennel! Sit down, hen, mind the sticky bit, that’s the whole floor. Siobhan MacRae. Blood Moon, 2017. Six Decades, until March. Now I play here, for nothing, to people who actually know the words.'
            : 'Siobhan: Wee man in rubber gloves, at my gig! You’re the bravest punter I’ve ever had. Norb: I am standing in the only clean square foot. Siobhan: There isnae one. Norb: I brought it.',
        )
      case 'nyx':
        add(next.flags, 'nyx-met')
        add(next.topics, 'the-feud')
        add(next.topics, 'pack-masters')
        add(next.topics, 'six-decades')
        add(next.topics, 'iris-neck')
        return finish(
          next,
          'Nyx: Nyx Sable. Choreography, Blood Moon. I’m here to watch her miss the cue in the second chorus. She always misses it. It’s the only thing about her I can rely on.',
        )
      case 'albina':
        add(next.flags, 'albina-met')
        add(next.topics, 'allie-gator')
        add(next.topics, 'the-hatch')
        add(next.topics, 'five-hexblades')
        add(next.topics, 'iris-neck')
        return finish(
          next,
          iris
            ? 'Albina turns from the empty chair with a sweep of feathers. Albina: An audience! At last, an audience who came down the right way. Sit, darling, sit, not in the good chair. Miss Allie Gator, 1963, Monstrique roadshow, second on the bill. You may have heard of me. You haven’t. That is the tragedy. Ask me anything.'
            : 'Albina: A gentleman caller in gloves! Darling, how very 1955. Norb: I am wearing them for hygiene, madam. Albina: Everyone says that. Then they ask for an autograph.',
        )
    }
    return null
  }
  if (verb === 'use') {
    switch (target) {
      case 'timeline-banner':
        if (has(state, 'billing-1963'))
          return refuse(
            state,
            'Iris: The 1963 panel’s up. Albina is back on the wall. Norb: Leave it, Iris. It is the only honest thing in the building.',
          )
        if (!has(state, 'roadshow-program'))
          return refuse(
            state,
            'Iris scratches at the grey paint. Under it, a glimpse of sequins and a long white snout. Norb: Proof first, Iris. Then paint.',
          )
        add(next.flags, 'billing-1963')
        thank(next, 'albina')
        return finish(
          next,
          'Iris prints the roadshow program at the convention’s photo booth and tapes it over the grey panel: 1963, THE ROADSHOW, ALLIE GATOR, SECOND ON THE BILL. Somebody in the crowd says “Who’s that?” Somebody else says “I think my mother saw her in Toledo.” Norb: That, Iris, is a correction.',
        )
      case 'staff-door':
        if (has(state, 'backstage-pass'))
          return refuse(
            state,
            'Iris: The stage door’s already open to us. Norb: Through it, then. Do not touch the handle. I see you touching the handle.',
          )
        add(next.flags, 'backstage-pass')
        return finish(
          next,
          'Iris grabs a garment rack and wheels it through the stage door like she works here. Nobody stops a woman pushing a garment rack. Norb: You have committed trespass by wardrobe, Iris.',
        )
      case 'sound-desk':
        return finish(
          next,
          has(state, 'pack-master') || has(state, 'masters-returned')
            ? 'Iris nudges a fader. Silence. On stage, Vixie hums to herself and looks happier than she has all night.'
            : 'Iris nudges a fader. Siobhan’s voice swells through the hall, huge and rough and Scottish, and on stage the fox mouths along to it perfectly. Norb: The voice belongs to one woman and the face to another. In my business, Iris, we call that a clue.',
        )
      case 'stage-mic':
        return finish(
          next,
          'Iris taps the mic: ONE, TWO. Nothing. Vixie: It’s not plugged in. It’s never plugged in. It’s for holding.',
        )
      case 'torn-sleeve':
        if (has(state, 'pack-truce'))
          return refuse(
            state,
            'Iris: It’s stapled straight. Leave it. Siobhan: Leave it. Nyx: Leave it.',
          )
        if (!has(state, 'siobhan-heard') || !has(state, 'nyx-heard'))
          return refuse(
            state,
            'Iris lines up the two halves. Siobhan: Don’t. Nyx: Don’t. Norb: Hear both sides first, Iris. Then staple.',
          )
        add(next.flags, 'pack-truce')
        thank(next, 'nyx')
        return finish(
          next,
          'Iris borrows the bartender’s staple gun and staples the Pack sleeve back together straight, the wolf and the panther face to face. Nobody says anything for a whole song. Then Nyx walks to the stage and hands Siobhan a phone with every demo version on it. Nyx: You missed the cue in the second chorus. Siobhan: I always miss it. Nyx: I know. I wrote it so you would. Norb, very quietly: A truce. Not a friendship. Write down the difference, Iris.',
        )
      case 'tip-jar':
        return finish(
          next,
          'Iris tips her last dollar into the jar. Siobhan, from the stage: Cheers, hen! Only four hundred and twelve thousand to go.',
        )
      case 'kennel-jukebox':
        return finish(
          next,
          'Iris punches B7. The Pack’s old demo crackles out: a wolf howl, a panther purr and two girls singing in the same key for the last time. Siobhan and Nyx both stop and listen. Neither looks at the other.',
        )
      case 'hatch-ladder':
        return finish(
          next,
          'Iris climbs the ladder and puts her ear to the hatch. Above her, the ice machine clanks twice, and somebody in a motel office starts humming. The bolt is on this side. Norb, from the bottom: Come down, Iris. We have the bucket. We do not need the hatch.',
        )
      case 'junction-box':
        if (has(state, 'power-on'))
          return refuse(
            state,
            'Iris: The lever’s up. Any more power and the sewer gets a light show. Albina, from behind the door: It DESERVES a light show.',
          )
        add(next.flags, 'power-on')
        add(next.flags, 'albina-invite')
        return finish(
          next,
          'Iris heaves the knife-switch up. Every dead bulb in the tunnel blinks on, and the string round the starred door blazes. The door flies open. Albina, in the doorway, in full feathers: My LIGHT! Who has given me back my light? Come in, darling, come in, whoever you are.',
        )
      case 'star-door':
        if (has(state, 'albina-invite'))
          return refuse(
            state,
            'Iris: The door’s open. Albina: Enter, darling. Do not knock twice. Twice is for encores.',
          )
        add(next.flags, 'albina-invite')
        return finish(
          next,
          'Iris knocks. The applause record stops. A grand voice: Who is it? Iris: Press. A pause. Albina: ...PRESS? The door swings open. Albina: Darling. I have waited sixty-one years for that word.',
        )
      case 'projector-chair':
        if (!has(state, 'power-on'))
          return refuse(
            state,
            'Iris cranks the projector. Nothing. Albina: No power, darling. Not since the sixties. The cable runs to that box in the tunnel with the big lever.',
          )
        if (has(state, 'roadshow-film'))
          return finish(
            next,
            'Iris runs the reel again. Albina watches herself hit the high note for the second time tonight and mouths every word.',
          )
        add(next.flags, 'roadshow-film')
        add(next.evidence, 'roadshow-program')
        thank(next, 'albina')
        return finish(
          next,
          'The projector clatters to life and throws 1963 across the empty chair: a stage in Toledo, five monster girls in sequins, a towering white alligator taking the high note, and behind them all a drum kit playing itself. The reel runs out on a printed program held up to the lens. Albina, very softly: That was me. Then she takes the real program from her stole and puts it in Iris’s hands. ' +
            THE_PROGRAM +
            ' That is one I owe you.',
        )
      case 'cracked-mirror':
        return finish(
          next,
          'Iris fixes her lipstick in the top half of the mirror. Albina fixes hers in the bottom half. They nod to each other like professionals.',
        )
      case 'gramophone':
        return finish(
          next,
          'Iris drops the needle. APPLAUSE (LONG). Albina sweeps into a bow so deep her crown nearly comes off, and holds it for the whole side. Norb, from the tunnel: I will clap, Iris. With my elbows.',
        )
    }
    return null
  }
  return null
}

/** Using an inventory item on a Chapter Five hotspot. */
export function chapterFiveItem(
  state: CaseState,
  next: CaseState,
  item: string,
  target: string,
): CaseResult | null {
  if (item === 'pack-master' && target === 'siobhan') {
    drop(next.inventory, 'pack-master')
    add(next.flags, 'masters-returned')
    thank(next, 'siobhan')
    return finish(
      next,
      'Iris puts the reel in Siobhan’s hands. Siobhan reads the masking tape, DO NOT CREDIT, and laughs until she has to sit down on the amp. Siobhan: That’s me. That’s my voice. Up at the convention there’s a wee fox about to sing for herself for the first time in her life, and I’ve got my voice back in a biscuit tin. Hen, that is one I owe you.',
    )
  }
  if (item === 'camera' && target === 'albina') {
    if (has(state, 'albina-portrait'))
      return refuse(
        state,
        'Albina: One portrait a decade, darling. I don’t want to seem needy. I am needy. But I don’t want to seem it.',
      )
    add(next.flags, 'albina-portrait')
    thank(next, 'albina')
    return finish(
      next,
      'Iris raises her camera. Albina finds her light without looking, lifts her snout a quarter inch and becomes, for one flash, every poster in the tunnel. The print slides out. Albina: Oh. There I am. I was worried I had become a rumour. That is one I owe you.',
    )
  }
  if (item === 'camera' && target === 'siobhan')
    return refuse(
      state,
      'Siobhan: Not mid-tune, hen. Get me on the high note or no at all.',
    )
  if (item === 'camera' && target === 'nyx')
    return refuse(
      state,
      'Nyx: I have a contract that says who photographs my face, and it isn’t you. It isn’t anyone. It’s me.',
    )
  if (item === 'camera' && target === 'vixie')
    return refuse(
      state,
      'Vixie: Management has to approve every photo! Peace sign? No! They’ll know! Iris lowers the camera.',
    )
  if (item === 'camera' && target === 'dolores-dealer')
    return refuse(
      state,
      'Dolores: Photograph me with the card, sweetie, not instead of it. ...No, actually, don’t. I’ve got my reading glasses on.',
    )
  const joke = CHAPTER_FIVE_WRONG_ITEM[item]?.[target]
  if (joke) return refuse(state, joke)
  return null
}

/** Combining two pocket items; null when Chapter Five has nothing to say. */
export function chapterFiveCombine(
  state: CaseState,
  first: string,
  second: string,
): CaseResult | null {
  if (!state.inventory.includes('pack-master')) return null
  if (first !== 'pack-master' && second !== 'pack-master') return null
  const other = first === 'pack-master' ? second : first
  const jokes: Record<string, string> = {
    camera:
      'Iris photographs the reel. Norb: A picture of a voice, Iris. Very modern. Inadmissible.',
  }
  return refuse(
    state,
    jokes[other] ??
      'Iris holds the reel against the ' +
        other.replace(/-/g, ' ') +
        '. Nothing happens, and the tape thanks her for it.',
  )
}

/** Flirting with the Chapter Five cast who are not romance arcs. */
export function chapterFiveFlirt(
  state: CaseState,
  next: CaseState,
  target: string,
): CaseResult | null {
  const lines: Record<string, string> = {
    albina:
      'Albina: Darling, I have been courted by a Toledo sponsor, two crooners and a riverboat. You are very sweet. You are a matinee. I am a gala.',
  }
  return lines[target] ? done(next, lines[target]!) : null
}

/** What Norb says when Iris tries to reach a Chapter Five room too soon. */
export const CHAPTER_FIVE_LOCKED: Record<ChapterFiveRoomId, string> = {
  'exhibit-hall':
    'Norb: The convention and the sewers are a later lead. Tonight we follow the one we have earned.',
  'next-stage':
    'Norb: STAFF ONLY, Iris. We are not staff. Find a lanyard, or a reason.',
  'pack-dive-bar':
    'Norb: The convention and the sewers are a later lead. Tonight we follow the one we have earned.',
  'sewer-tunnel':
    'Norb: Something under our motel has been singing since the night we arrived, Iris. Find out who, and where the front door is, before we climb into a drain.',
  'sewer-dressing-room':
    'Norb: A star’s dressing room, Iris. One knocks. Or one brings the lights back on.',
}

/** The flag each Chapter Five room needs, beyond being in Chapter Five. */
export const CHAPTER_FIVE_GATES: Record<
  ChapterFiveRoomId,
  { flag: string; fallback: string }
> = {
  'exhibit-hall': { flag: 'decades-lead', fallback: 'city-map' },
  'next-stage': { flag: 'backstage-pass', fallback: 'exhibit-hall' },
  'pack-dive-bar': { flag: 'decades-lead', fallback: 'city-map' },
  'sewer-tunnel': { flag: 'sewer-lead', fallback: 'city-map' },
  'sewer-dressing-room': { flag: 'albina-invite', fallback: 'sewer-tunnel' },
}

export function isChapterFiveRoom(room: string): room is ChapterFiveRoomId {
  return (CHAPTER_FIVE_ROOM_IDS as readonly string[]).includes(room)
}
