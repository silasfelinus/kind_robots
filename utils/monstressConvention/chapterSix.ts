/**
 * MONSTRIQUE, Chapter 6: Last Call Again. Every clue in Midnight City points
 * at the night manager, so Norb goes back to the motel to prove it, and
 * proves the opposite. Marta is cleared, the Countess's alibi tape turns out
 * to be dubbed from 1999, the joke shop that sold Violet her costume
 * remembers who rang to ask about it, Gavin's "cheap lens" caught a mist
 * climbing the stairs, and Violet, asked the right question at last,
 * remembers what she heard: "Nice wig."
 *
 * Five proofs, each with at least two routes: the mist on the stairs
 * (Gavin's frames), the alibi tape broken (the laugh of a co-star who died
 * in 2003), Marta's testimony (once Iris proves she could not have struck:
 * the slit glove or Pip's log), the costume order (Hex & Giggles' order book
 * and the call from the mansion's line) and Violet, re-asked. With all five,
 * the Countess is unmasked in her crypt at Fang Heights, the only place in
 * the game where the culprit is named (STORY-BIBLE "The case").
 *
 * No fail states (Silas, 2026-11-28): accusing the Countess before the
 * proofs, or Marta at any time, is refused with a hint and changes nothing.
 * The five STORY-BIBLE endings are all solved cases the player chooses once
 * the Countess is unmasked, never a loss (reworked under no fail states and
 * approved by Silas 2026-11-29): Last Call, Little Miss Somebody
 * (with the corrected credits), Little Miss Scapegoat (the paper's own
 * correction, Marta cleared in print), Headline Too Early (posted before the
 * lawyers read it) and Ten Percent Forever (Odette's bribe). The ghosts go
 * free in every one, because the killer has been named. t-010 owns their
 * longer consequences and plates.
 *
 * One new supporting NPC, canonical (approved by Silas 2026-11-29): Hettie
 * Hex, who keeps Hex & Giggles and gossips. She holds no route on her own.
 * Everyone with a line is an adult, and nothing here is mature-only.
 * Story canon: conductor projects/monstress-convention/STORY-BIBLE.md.
 *
 * Every hotspot coordinate lives in CHAPTER_SIX_ROOMS below, fitted to the
 * delivered paintings of round CH6-LAST-CALL-AGAIN-R1 (utils/monstrique/
 * stageArt.ts): each pip sits on its painted prop. Like
 * chapterFive.ts, this module has no runtime import from prologue.ts.
 */
import type {
  CaseEnding,
  CaseResult,
  CaseState,
  HotelRoom,
  Verb,
} from './prologue'

export type ChapterSixRoomId =
  'hex-giggles' | 'hex-giggles-back' | 'mansion-crypt'

export type ChapterSixEnding =
  | 'last-call'
  | 'miss-somebody'
  | 'miss-scapegoat'
  | 'headline-too-early'
  | 'ten-percent'

/** The five endings, every one a solved case the player chooses. */
export const CHAPTER_SIX_ENDINGS: readonly ChapterSixEnding[] = [
  'last-call',
  'miss-somebody',
  'miss-scapegoat',
  'headline-too-early',
  'ten-percent',
]

/**
 * Titles for case files and the ending card. All five are scrapbook pages on
 * MONSTRIQUE's per-game endings allowance (Silas, 2026-11-29).
 */
export const CHAPTER_SIX_ENDING_TITLES: Record<ChapterSixEnding, string> = {
  'last-call': 'Last Call',
  'miss-somebody': 'Little Miss Somebody',
  'miss-scapegoat': 'Little Miss Scapegoat',
  'headline-too-early': 'Headline Too Early',
  'ten-percent': 'Ten Percent Forever',
}

/** The Chapter Five ending that earns the finale. */
export const CHAPTER_SIX_OPENERS: readonly CaseEnding[] = ['little-miss-nobody']

/** The five proofs the Countess must face before she is unmasked. */
export const CHAPTER_SIX_REQUIRED = [
  'mist-photo',
  'tape-dubbed',
  'marta-testimony',
  'costume-order',
  'nice-wig',
] as const

/** Each proof's confrontation topic, asked of the Countess. */
export const CHAPTER_SIX_PRESS: Record<
  (typeof CHAPTER_SIX_REQUIRED)[number],
  string
> = {
  'mist-photo': 'the-door',
  'tape-dubbed': 'the-empty-chair',
  'marta-testimony': 'grave-soil',
  'costume-order': 'the-costume',
  'nice-wig': 'nice-wig',
}

export const CHAPTER_SIX_ROOM_IDS: readonly ChapterSixRoomId[] = [
  'hex-giggles',
  'hex-giggles-back',
  'mansion-crypt',
]

export const CHAPTER_SIX_ROOMS: Record<ChapterSixRoomId, HotelRoom> = {
  'hex-giggles': {
    id: 'hex-giggles',
    label: 'Hex & Giggles',
    district: 'NOVELTY ROW',
    floor: 1,
    caption:
      'Hex & Giggles, Supernatural Joke Shop: rubber bats, wind-up teeth, a wall of licensed monster costumes with one empty wig stand, a glass counter with an open order book, a demo TV, a bargain bin of old tapes and a fog machine puffing away by the door.',
    exits: ['city-map', 'hex-giggles-back'],
    hotspots: [
      {
        id: 'hettie',
        label: 'Hettie Hex, behind the counter',
        x: 54,
        y: 32,
        verbs: ['look', 'talk', 'ask', 'flirt'],
      },
      {
        id: 'costume-wall',
        label: 'Licensed costume wall',
        x: 20,
        y: 26,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'costume-order-book',
        label: 'Order book by the till',
        x: 51,
        y: 53,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'prop-drumsticks',
        label: 'Drumsticks in the glass counter',
        x: 40,
        y: 78,
        verbs: ['look', 'take'],
      },
      {
        id: 'demo-tv',
        label: 'Demo TV with a video recorder',
        x: 63,
        y: 42,
        verbs: ['look', 'use'],
      },
      {
        id: 'vhs-bin',
        label: 'Bargain bin of old tapes',
        x: 68,
        y: 68,
        verbs: ['look', 'take'],
      },
      {
        id: 'fog-machine',
        label: 'Fog machine',
        x: 82,
        y: 69,
        verbs: ['look', 'use'],
      },
      {
        id: 'bead-curtain',
        label: 'Bead curtain to the back',
        x: 78,
        y: 35,
        verbs: ['look', 'use'],
      },
    ],
  },
  'hex-giggles-back': {
    id: 'hex-giggles-back',
    label: 'Behind the Bead Curtain',
    district: 'NOVELTY ROW',
    floor: 1,
    caption:
      'The back workroom at Hex & Giggles: a wall telephone with a notepad of call notes, a sewing machine, a black costume wig on a foam head under a desk lamp, a spike of order slips and a stool stacked with auction catalogues.',
    exits: ['hex-giggles'],
    hotspots: [
      {
        id: 'call-notepad',
        label: 'Telephone and call notepad',
        x: 15,
        y: 45,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'wig-head',
        label: 'Costume wig on a foam head',
        x: 47,
        y: 33,
        verbs: ['look', 'take'],
      },
      {
        id: 'order-spike',
        label: 'Spike of order slips',
        x: 64,
        y: 45,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'auction-catalogues',
        label: 'Stack of auction catalogues',
        x: 82,
        y: 62,
        verbs: ['look', 'photograph'],
      },
    ],
  },
  'mansion-crypt': {
    id: 'mansion-crypt',
    label: 'The Crypt at Fang Heights',
    district: 'FANG HEIGHTS',
    floor: 0,
    caption:
      'Under the mansion, where the cameras never go: a vaulted crypt in candlelight, an open coffin lined with crimson satin and dark earth, a wall of tapes and a little editing desk, a framed note on motel stationery, a candlestick telephone and an empty gilt mirror frame.',
    exits: ['city-map'],
    hotspots: [
      {
        id: 'countess-crypt',
        label: 'Countess Draculina, at home',
        x: 38,
        y: 58,
        verbs: ['look', 'talk', 'ask', 'flirt'],
      },
      {
        id: 'crypt-coffin',
        label: 'Open coffin',
        x: 58,
        y: 62,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'edit-desk',
        label: 'Editing desk and two video recorders',
        x: 13,
        y: 60,
        verbs: ['look', 'use'],
      },
      {
        id: 'standing-invite',
        label: 'Framed note on motel stationery',
        x: 90,
        y: 34,
        verbs: ['look', 'photograph'],
      },
      {
        id: 'crypt-phone',
        label: 'Candlestick telephone',
        x: 80,
        y: 50,
        verbs: ['look', 'use'],
      },
      {
        id: 'crypt-frame',
        label: 'Empty gilt mirror frame',
        x: 63,
        y: 30,
        verbs: ['look', 'photograph'],
      },
    ],
  },
}

export const CHAPTER_SIX_TOPICS: Record<string, string> = {
  'the-fog': 'The fog on the stairs',
  'the-laugh': 'The laugh on the Countess’s tape',
  'what-marta-saw': 'What Marta saw',
  'what-violet-heard': 'What Violet heard',
  'the-costume': 'The Countess costume order',
  'the-countess': 'The Countess, lately',
  'harker-file-six': 'Harker File #6',
  'the-reissue': 'A corrected reissue',
  'last-call-findings': 'What last call turned up',
  'the-door': '“The door never opened”',
  'the-empty-chair': 'The empty armchair on your tape',
  'grave-soil': 'What Marta smelled',
  'nice-wig': '“Nice wig”',
  'you-did-it': 'Accuse her: “Was it you?”',
  'print-last-call': 'Front page: LAST CALL, the whole truth',
  'print-somebody': 'Front page: LITTLE MISS SOMEBODY, credits corrected',
  'print-scapegoat': 'Front page: LITTLE MISS SCAPEGOAT, our own correction',
  'post-it-now': 'Post it tonight, before the lawyers: HEADLINE TOO EARLY',
  'ten-percent': 'Take Odette’s ten percent: TEN PERCENT FOREVER',
}

export const CHAPTER_SIX_EVIDENCE: Record<string, string> = {
  'mist-photo':
    'Gavin’s frames at 3:09 to 3:11: a mist climbing the stairs against the wind and under 205’s door',
  'tape-dubbed':
    'The Countess’s alibi audio is lifted from Monstrique Manor, 1999: Boris Grimsby, who died in 2003, laughs behind her',
  'marta-testimony':
    'Marta’s testimony: she saw nobody, smelled grave soil and heard an old-country accent',
  'costume-order':
    'Hex & Giggles’ order book: a licensed Countess costume for Room 205, and a call from the mansion’s line asking who it was for',
  'nice-wig':
    'Violet, re-asked: the cold at the door and a voice by her ear, “Nice wig”',
  'glove-slit':
    'Marta’s left glove, slit clean across the palm: the knife was pulled out of her hand',
  'stairs-log':
    'Pip’s log: at the second clank Marta was on the stairs with both hands on the ice bucket',
  'grave-soil': 'Earth in the Countess’s coffin, the smell Marta remembers',
  'standing-invite':
    '“Come up to my room anytime. O.”, 1964, on Last Call stationery, framed in a crypt',
  'auction-lot':
    'Auction catalogue, Lot 5: a Beach Hex Hexblade sold to O. Harker, “a stake, for a party”',
  'fog-test':
    'Stage fog sinks; it does not climb stairs, and certainly not against the wind',
  'harker-file-6':
    'Harker File #6: every credit Odette ever painted out, 1963 to 2024, with the original contracts',
}

export const CHAPTER_SIX_ITEMS: Record<string, string> = {
  'manor-tape': 'Monstrique Manor, 1999, on videotape',
  'costume-wig': 'A licensed Countess costume wig',
  drumsticks: 'Little Miss Nobody’s 1964 drumsticks',
}

export const CHAPTER_SIX_GRACES: Record<string, { name: string; max: number }> =
  {}

/** Who answers which Chapter Six topic (merged into availableTopics). */
export const CHAPTER_SIX_TOPIC_TARGETS: Record<string, string[]> = {
  hettie: ['the-costume', 'the-countess', 'the-fog', 'the-laugh', 'iris-neck'],
  'countess-crypt': [
    'the-door',
    'the-empty-chair',
    'grave-soil',
    'the-costume',
    'nice-wig',
    'you-did-it',
    'little-miss-scapegoat',
  ],
  marta: ['what-marta-saw', 'the-reissue'],
  gavin: ['the-fog'],
  neighbor: ['the-laugh'],
  'odette-ghost': ['harker-file-six', 'last-call-findings', 'ten-percent'],
  'violet-ghost': [
    'what-violet-heard',
    'harker-file-six',
    'last-call-findings',
  ],
  nico: [
    'last-call-findings',
    'print-last-call',
    'print-somebody',
    'print-scapegoat',
    'post-it-now',
  ],
}

/** Nothing in Chapter Six is mature-only. */
export const CHAPTER_SIX_MATURE_HOTSPOTS: readonly string[] = []
export const CHAPTER_SIX_MATURE_FLAGS: string[] = []

/**
 * Chapter Six's own Sierra score, the same in both editions because nothing
 * in the finale is mature-only. Derived from evidence and flags, like the
 * other chapters, so saves need no field.
 */
export const CHAPTER_SIX_SCORE_TABLE: Array<{
  key: string
  points: number
  mature?: true
  alt?: readonly string[]
}> = [
  { key: 'mist-photo', points: 10 },
  { key: 'tape-dubbed', points: 10 },
  { key: 'marta-testimony', points: 10 },
  { key: 'costume-order', points: 10 },
  { key: 'nice-wig', points: 10 },
  { key: 'marta-cleared', points: 6 },
  { key: 'countess-unmasked', points: 10 },
  { key: 'pressed-the-door', points: 2 },
  { key: 'pressed-the-empty-chair', points: 2 },
  { key: 'pressed-grave-soil', points: 2 },
  { key: 'pressed-the-costume', points: 2 },
  { key: 'pressed-nice-wig', points: 2 },
  { key: 'hettie-met', points: 1 },
  { key: 'countess-met-again', points: 1 },
  { key: 'back-room', points: 2 },
  { key: 'cellar-lead', points: 2 },
  { key: 'glove-slit', points: 2 },
  { key: 'stairs-log', points: 2 },
  { key: 'grave-soil', points: 2 },
  { key: 'standing-invite', points: 2 },
  { key: 'auction-lot', points: 2 },
  { key: 'fog-test', points: 2 },
  { key: 'harker-file-6', points: 4 },
  { key: 'marta-credit', points: 3 },
  { key: 'corrected-credits', points: 3 },
  { key: 'crypt-portrait', points: 2 },
  { key: 'ghosts-heard-last-call', points: 2 },
  { key: 'chapter-six-filed', points: 6 },
]

export function chapterSixMaxScore(
  audience: 'general' | 'mature' = 'mature',
): number {
  return CHAPTER_SIX_SCORE_TABLE.filter(
    (row) => audience === 'mature' || !row.mature,
  ).reduce((sum, row) => sum + row.points, 0)
}

export function chapterSixScore(
  state: CaseState,
  audience: 'general' | 'mature' = 'mature',
): number {
  return CHAPTER_SIX_SCORE_TABLE.reduce(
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

/** The five proofs, in the words Norb uses, and where to look for each. */
const REQUIRED_NAMES: Record<(typeof CHAPTER_SIX_REQUIRED)[number], string> = {
  'mist-photo': 'the mist on the stairs',
  'tape-dubbed': 'what is wrong with her tape',
  'marta-testimony': 'Marta’s own account',
  'costume-order': 'who ordered the costume',
  'nice-wig': 'what Violet heard',
}
const REQUIRED_HINTS: Record<(typeof CHAPTER_SIX_REQUIRED)[number], string> = {
  'mist-photo':
    'Gavin photographed the stairs all night, Iris, and you called his lens cheap.',
  'tape-dubbed':
    'Somebody laughs on that tape who is not her. Dolores knows every laugh in the franchise, and Hex & Giggles sells the franchise by the bin.',
  'marta-testimony':
    'Marta will talk to someone who can prove she did not do it. Her gloves are still on the counter, and Pip writes everything down.',
  'costume-order':
    'Violet’s costume came from Hex & Giggles, and Hex & Giggles writes everything down and repeats it.',
  'nice-wig':
    'Violet was watching the door in the mirror, Iris. Ask her what she heard, once you can tell her what came under it, or bring her a wig.',
}

export function missingChapterSixProofs(state: CaseState): string[] {
  return CHAPTER_SIX_REQUIRED.filter(
    (clue) => !state.evidence.includes(clue),
  ).map((clue) => REQUIRED_NAMES[clue])
}

function listOf(parts: readonly string[]): string {
  if (parts.length < 2) return parts.join('')
  return parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1)!
}

/** Every wrong combination gets a joke, Chapter Six edition. */
export const CHAPTER_SIX_WRONG_ITEM: Record<string, Record<string, string>> = {
  'manor-tape': {
    hettie: 'Hettie: Already sold it to you, sweetie. No returns on 1999.',
    'countess-crypt':
      'The Countess glances at the sleeve. Draculina: Monstrique Manor. A dreadful series, darling. I was the only good thing in it. Iris: Were you, though? Draculina: ...Put that away.',
    marta:
      'Marta’s gloves push it back across the counter. Marta: Never watched it, honey. I was working.',
    'violet-ghost':
      'Violet: A videotape. How retro. Play it somewhere with a plug.',
    nico: 'Norb: Magnetic tape, cardboard sleeve, thirty years of thumbs. Play it, Iris. Do not hand it to me.',
  },
  'costume-wig': {
    hettie:
      'Hettie: Bring it back when you’re done, sweetie. That one’s on loan from my own head.',
    'countess-crypt':
      'Iris holds up the wig. The Countess does not blink, which is the most frightening thing she has done all night. Norb: Not yet, Iris. Prove it first. Then hats.',
    marta: 'Marta: Not my look, honey. Never was.',
    'odette-ghost':
      'Odette goes very still. Odette: Put it away, darling. Please. Violet: Give it to me. I know where it goes.',
    nico: 'Norb: Synthetic hair on a foam head. It is a germ’s idea of a wedding. Keep it away from me.',
  },
  drumsticks: {
    hettie:
      'Hettie: They’re yours now, sweetie. Give them to whoever they belong to.',
    'countess-crypt':
      'Draculina: Drumsticks? The little drummer. How sweet. Nobody ever saw her, you know. Norb: Somebody always sees, madam.',
    'odette-ghost':
      'Odette: The drummer’s sticks. I sold those in 1999 with a certificate. Violet: You sold a drummer. Odette: I sold her sticks.',
    nico: 'Norb: Wooden. Sixty years of hands. I will stand over here.',
  },
  camera: {
    hettie:
      'Hettie: Ooh, get my good side! That’s all of them. Click. She checks the print. Hettie: Perfect. Put it on the wall by the till.',
    marta:
      'Iris aims the camera at the counter. In the viewfinder, two gloves and a scarf strike a pose. Marta: Don’t waste film on nobody, honey.',
  },
}

const NARRATOR_TAKE =
  'Iris reaches for it. Norb clears his throat in a way that means shoplifting.'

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
const inChapterSix = (state: CaseState) => state.chapter === 6

/** Any Chapter Six clue the ghosts and Norb can react to. */
function hasLastCallFindings(state: CaseState): boolean {
  return [
    ...CHAPTER_SIX_REQUIRED,
    'glove-slit',
    'stairs-log',
    'fog-test',
    'auction-lot',
  ].some((clue) => state.evidence.includes(clue))
}

/** The confrontation topics open once the Countess has been met again. */
function openConfrontation(state: CaseState): void {
  for (const topic of Object.values(CHAPTER_SIX_PRESS)) add(state.topics, topic)
  add(state.topics, 'you-did-it')
}

/** Topics and flags that follow from what is in the notebook. */
function noteFindings(state: CaseState): void {
  if (hasLastCallFindings(state)) add(state.topics, 'last-call-findings')
  if (has(state, 'glove-slit') || has(state, 'stairs-log'))
    add(state.flags, 'marta-cleared')
  if (has(state, 'harker-file-6') && has(state, 'marta-credit'))
    add(state.flags, 'corrected-credits')
  if (has(state, 'countess-met-again')) openConfrontation(state)
}

function finish(state: CaseState, line: string): CaseResult {
  noteFindings(state)
  return done(state, line)
}

/** The Countess, unmasked: the reveal, and the five front pages open. */
const UNMASKED =
  ' The Countess closes her compact. For a long moment nothing in the crypt moves, not even the candle flames. Then, softly, in an accent three hundred years old: Draculina: Nice wig. That is what I said to her, darling. She was wearing my face, and Odette was looking at her the way she never once looked at me. She lowers her eyes. Draculina: Odette asked me up in 1964. “Come up to my room anytime.” She never took it back. A vampire needs an invitation, and I had a standing one. I came under the door as a mist. The mirror had nobody in it but them. The knife was on the nightstand, a stake for their little game, and the drummer had it in her hand, invisible, poor thing, trying to take it home. I took it from her. Iris: And then you killed them both. Draculina: Then I was on camera all night, darling. I have been on camera all night for thirty years. Norb, from the bottom step, not touching the banister: The police in this city work nights, madam. They are on the stairs. Iris rings them on the candlestick telephone with her elbow. Norb: Back to the motel, Iris. Two women in Room 205 have waited long enough, and we have a front page to choose.'

function unmask(next: CaseState): void {
  add(next.flags, 'countess-unmasked')
  for (const topic of [
    'print-last-call',
    'print-somebody',
    'print-scapegoat',
    'post-it-now',
    'ten-percent',
  ])
    add(next.topics, topic)
}

/** What the Countess says to each press, with and without the proof. */
const PRESSES: Record<
  string,
  {
    proof: (typeof CHAPTER_SIX_REQUIRED)[number]
    parry: string
    hit: string
  }
> = {
  'the-door': {
    proof: 'mist-photo',
    parry:
      'Draculina: The door never opened, darling. Everybody says so. Ghosts, gossips, a werewolf in a hot tub. Nobody came up those stairs.',
    hit: 'Iris lays Gavin’s frames on the coffin lid: 3:09, 3:10, 3:11, a curl of mist climbing the stairs against the wind and sliding under 205’s door. Draculina: Fog, darling. Cheap lens. Iris: Stage fog sinks. This climbed. Draculina’s smile stays exactly where it is, a little too long.',
  },
  'the-empty-chair': {
    proof: 'tape-dubbed',
    parry:
      'Draculina: My tape, darling. An armchair, my voice and a timecode, nine until dawn. The whole city has watched it twice.',
    hit: 'Iris plays the tape on the little monitor and turns up the sound. Behind the Countess’s voice, faintly, a man laughs. Iris: Boris Grimsby. Monstrique Manor, 1999, episode four. He died in 2003. Draculina: Boris always did ruin a take.',
  },
  'grave-soil': {
    proof: 'marta-testimony',
    parry:
      'Draculina: The night girl, darling. She brought the ice. She has a knife on a sign-out sheet and makeup on everything. Ask her.',
    hit: 'Iris: We did. She saw nobody, Countess. She smelled grave soil, and she heard an accent like yours, from very close. Iris looks at the coffin. The earth in it is the same dark crumb on Marta’s cleared glove. Draculina: Everybody smells of something, darling.',
  },
  'the-costume': {
    proof: 'costume-order',
    parry:
      'Draculina: A costume? Darling, I have never bought a costume in my life. I AM the costume.',
    hit: 'Iris reads from Hettie’s order book: ONE LICENSED COUNTESS, WIG, CAPE, FANGS, FOR MISS HARKER, ROOM 205. And under it: PHONE, FANG HEIGHTS LINE, WHO IS IT FOR? TOLD HER. Draculina: Hettie gossips. Iris: Hettie writes it down first.',
  },
  'nice-wig': {
    proof: 'nice-wig',
    parry:
      'Draculina: And the girl in the cape? Darling, she saw nothing. She was looking at Odette. Everybody always was.',
    hit: 'Iris: Violet was watching the door in the mirror. Nothing came through it and nothing showed in the glass, but she felt the cold come under it, and a voice right by her ear said two words. Iris lets it sit. Iris: “Nice wig.” The Countess’s hand goes to her brooch.',
  },
}

/** Ending lines: the ghosts go free in all five, because she was named. */
const ENDING_LINES: Record<ChapterSixEnding, string> = {
  'last-call':
    'Norb types it with two gloved fingers, every word sourced: LAST CALL. Five proofs, a crypt and a confession. In Room 205 the ice machine clanks twice, and Odette and Violet rise arm in arm into the first dawn light the motel has seen since 1931. Violet: Paid in full. Odette: Ten percent of the afterlife, darling, and not a cent less. At the door Norb hesitates, then offers Iris his elbow. She bumps it. Norb: The case is closed, Iris. I am going to wash that elbow, and I am going to think about it for a long time.',
  'miss-somebody':
    'Norb prints it with Harker File #6 in full: LITTLE MISS SOMEBODY. The Countess named, and every name Odette ever painted out put back, 1963 to 2024, Allie Gator second on the bill and on drums, at last, MARTA. The corrected reissue presses by Friday. At the counter a pair of gloves picks up the new sleeve, and for the first time in sixty years Marta puts her face on in public and smiles in it. In Room 205 the ghosts rise into the dawn together. Odette: All of them, darling? Violet: All of them. Odette: ...Fine. Norb offers Iris his elbow. She bumps it. Bittersweet, he says, is the only flavour that keeps.',
  'miss-scapegoat':
    'Norb leads with the paper’s own correction: LITTLE MISS SCAPEGOAT, HOW THE UNWASHED TRUTH NEARLY HANGED THE NIGHT MANAGER. Every clue that pointed at Marta, laid out in order, and every one that cleared her, and the Countess named on page one. Reporters queue round the motel to apologise to Marta in person. She makes them sign the register. In Room 205 the ghosts rise into the dawn together, and Violet is still laughing. Norb: A correction is the only story a paper should be proudest of, Iris. He offers his elbow. She bumps it.',
  'headline-too-early':
    'Iris posts it from the crypt steps before Norb has finished his footnotes: HEADLINE TOO EARLY, every word true. By breakfast the Countess’s lawyers have sued The Unwashed Truth into dust, and by lunch it has forty thousand new subscribers reading it on a laptop balanced on the motel ice machine. The ghosts rise from Room 205 at dawn all the same, because a name is a name. Norb: We are bankrupt, Iris. We are also right. I prefer it to the alternative. He offers his elbow over a stack of subpoenas. She bumps it.',
  'ten-percent':
    'Odette leans close. Odette: She is the only woman I ever loved, darling. Bury her name and I will sign you ten percent of everything, forever. Iris takes it. The Countess is named in Room 205 and nowhere else, which is enough to set two ghosts free. Odette waves her cigarette holder at Iris on her way up. Violet goes without a word, and does not look back. Iris drives off the lot in a pink convertible. Norb stands on the kerb in the rain. Norb: Rich and damned, Iris. I will not be filing. TEN PERCENT FOREVER.',
}

/** Odette's last file, however Iris comes to read it. */
const FILE_SIX =
  'Harker File #6, the last one, in a ribbon: every credit Odette ever painted out, 1963 to 2024, the original contracts clipped to each one. Allie Gator. Francesca Stein. Laguna Brine. Cleo Pappatra. The Countess. Siobhan MacRae. And on top, a contract with no name on it, signed in tan greasepaint: DRUMS.'

function endWith(next: CaseState, ending: ChapterSixEnding): CaseResult {
  next.ending = ending
  add(next.flags, 'chapter-six-filed')
  return done(next, ENDING_LINES[ending])
}

/** A front page asked for before the Countess is unmasked. */
function notYet(state: CaseState): CaseResult {
  const missing = missingChapterSixProofs(state)
  return refuse(
    state,
    'Norb: No front page until she has been named to her face, Iris, in her own crypt. ' +
      (missing.length
        ? 'We still need ' + listOf(missing) + '.'
        : 'We have all five. Go and see the Countess.'),
  )
}

/** Accusing Marta: refused every time, by whoever Iris tries it on. */
const SCAPEGOAT: Record<string, string> = {
  'countess-crypt':
    'Draculina: The night girl! Yes, darling, print that. The knife was hers, the makeup was hers, the bucket was hers. Norb, from the steps: That is the most helpful anyone has been all week, madam, and it worries me more than the coffin. Nobody is printing Little Miss Scapegoat, Iris.',
  nico: 'Norb: Little Miss Scapegoat is the headline every clue in this city wanted us to write, Iris, which is the best reason not to. Marta did not do it. Prove who did.',
}

/**
 * Chapter Six answers to Ask. Returns null for a target/topic pair this
 * chapter does not own, so the earlier chapters can answer instead.
 */
export function chapterSixInterview(
  state: CaseState,
  next: CaseState,
  target: string,
  topic: string,
): CaseResult | null {
  const crypt = target === 'countess-crypt'
  if (!crypt && target !== 'hettie' && !inChapterSix(state)) return null
  const iris = state.actor === 'iris'
  if (topic === 'little-miss-scapegoat') {
    const line = SCAPEGOAT[target]
    return line ? refuse(state, line) : null
  }
  if (crypt && topic in PRESSES) {
    const press = PRESSES[topic]!
    if (has(state, 'countess-unmasked') && has(state, 'pressed-' + topic))
      return refuse(
        state,
        'Draculina: You have said that, darling. I heard you the first time. I always do.',
      )
    if (!has(state, press.proof))
      return refuse(
        state,
        press.parry +
          ' Norb: She is right that we cannot answer that yet, Iris. ' +
          REQUIRED_HINTS[press.proof],
      )
    add(next.flags, 'pressed-' + topic)
    const pressed = Object.values(CHAPTER_SIX_PRESS).every((each) =>
      next.flags.includes('pressed-' + each),
    )
    if (pressed && !has(state, 'countess-unmasked')) {
      unmask(next)
      return finish(next, press.hit + UNMASKED)
    }
    return finish(next, press.hit)
  }
  switch (target + ':' + topic) {
    case 'countess-crypt:you-did-it': {
      if (has(state, 'countess-unmasked'))
        return refuse(
          state,
          'Draculina: I heard you, darling. The police heard you. Go and choose your headline.',
        )
      const missing = missingChapterSixProofs(state)
      if (missing.length)
        return refuse(
          state,
          'Draculina laughs, a pretty little laugh. Draculina: Me? Darling, I was on camera all night. Norb, from the steps: A name without proof is a guess, Iris, and a guess is a headline too early. We still need ' +
            listOf(missing) +
            '. Ask her about each one when we have it. Accusations are free. Proof is the expensive part.',
        )
      unmask(next)
      return finish(
        next,
        'Iris lays them out on the coffin lid one by one: Gavin’s mist on the stairs, Boris Grimsby’s laugh on the tape, Marta’s grave soil, Hettie’s order book and Violet’s two words.' +
          UNMASKED,
      )
    }
    case 'hettie:the-costume':
      add(next.evidence, 'costume-order')
      return finish(
        next,
        'Hettie leans over the counter and drops her voice to a stage whisper the whole street could hear. Hettie: The Countess costume? Licensed, sweetie, wig, cape, fangs and a little tin of white base. Miss Harker ordered it for a friend, Room 205, cash. And the next night, who rings? The mansion! The old line up at Fang Heights, that voice like velvet on a coffin lid. “Who is the costume for, darling?” Well, I told her. I tell everybody everything. It’s all in the book. Norb: She wrote it down before she said it. That is the most journalistic thing I have heard all week.',
      )
    case 'hettie:the-countess':
      add(next.flags, 'cellar-lead')
      return finish(
        next,
        'Hettie: The Countess? Moved downstairs, sweetie. Ever since she put the cameras in upstairs she does her real living in the crypt. Deliveries go round the side, the little iron door under the ivy. I send her a tin of white base every month. She never uses it. She just likes being sent things.',
      )
    case 'hettie:the-fog':
      add(next.evidence, 'fog-test')
      return finish(
        next,
        'Hettie: Fog? Best seller. Watch. She kicks the fog machine and a white carpet rolls out along the floor and lies down under the shelves. Hettie: Fog sinks, sweetie. Always has. If you saw fog going UP some stairs, that wasn’t my fog. Norb: Nor anybody’s.',
      )
    case 'hettie:the-laugh':
      return finish(
        next,
        'Hettie: A laugh on a tape? Ask Dolores in the motel, sweetie, she can tell you which episode a cough is from. Or have a dig in my bargain bin. Half the franchise is in there for a dollar.',
      )
    case 'hettie:iris-neck':
      return finish(
        next,
        'Hettie: Ooh, a bite! We sell those, you know. Washable. Yours isn’t washable, is it, sweetie?',
      )
    case 'marta:what-marta-saw':
      if (!has(state, 'marta-cleared'))
        return refuse(
          state,
          'From the empty stool, a dry voice: Marta: Honey, I don’t talk to people who still think I did it. Norb: Then we prove she did not, Iris. Her gloves are still on the counter, and Pip’s log is still by the ice machine.',
        )
      add(next.evidence, 'marta-testimony')
      add(next.flags, 'marta-visible')
      add(next.topics, 'the-reissue')
      return finish(
        next,
        'The gloves on the counter fold their hands. Marta: All right. I took the ice up at ten past three. My knife was on that nightstand, honey, sixty years after somebody stole it off my drum kit, so I took my face off and went in to take it home. Nobody saw me. Nobody ever does. I had it in my hand and something cold took it out again, right through my glove. I saw nobody. I smelled grave soil. And I heard a voice, old country, right by the girl in the cape. Then the knife floated. I ran down my hatch with the bucket and I never came up again. Not properly. A powder puff dabs at nothing, and slowly, under the foundation, there is Marta. Marta: There. Now you’ve seen me.',
      )
    case 'marta:the-reissue':
      if (!has(state, 'marta-testimony'))
        return refuse(
          state,
          'Marta: A reissue? Honey, first find out who did it. Then we’ll talk about who drummed.',
        )
      add(next.flags, 'marta-credit')
      return finish(
        next,
        'Marta: Credited? On the sleeve? After sixty years? ...Put me down as Marta. Not Little Miss Nobody. Just Marta, on drums. And spell it right.',
      )
    case 'gavin:the-fog':
      add(next.evidence, 'mist-photo')
      return finish(
        next,
        'Gavin scrolls back through his camera with greasy delight. Gavin: Three-oh-nine, three-ten, three-eleven. See? You said it was my lens. That’s not my lens. That’s fog going UP the stairs. The wind was blowing the other way. It went under the door of 205 like it had a key. Iris: Gavin, this is the first useful thing you have ever photographed. Gavin: Does that mean you won’t report me? Iris: No.',
      )
    case 'neighbor:the-laugh':
      if (!has(state, 'alibi-tape'))
        return refuse(
          state,
          'Dolores: A laugh on which tape, sweetie? Bring me the tape, or at least hum it.',
        )
      add(next.evidence, 'tape-dubbed')
      return finish(
        next,
        'Iris hums the bit of the Countess’s alibi tape where something laughs behind her. Dolores sits bolt upright. Dolores: That’s Boris! Boris Grimsby, the butler, Monstrique Manor, 1999, episode four, when the bat gets in the soup. He laughed like a drain with a secret. Sweetie, Boris died in 2003. Rest his soul. Norb: Then her alibi has a dead man in it, Iris. Recorded twenty-five years ago.',
      )
    case 'odette-ghost:harker-file-six':
      add(next.evidence, 'harker-file-6')
      add(next.flags, 'cellar-lead')
      return finish(
        next,
        (iris
          ? 'Odette sighs the sigh of a woman closing her last account. Odette: File Six, darling. The last one. '
          : 'Odette: File Six, little man. Do not touch it, I know, I know. ') +
          FILE_SIX +
          ' Odette: And her address, if you are going up the hill. She lives downstairs now. The side door under the ivy. Violet: You kept her address in your blackmail file. Odette: I kept everyone’s, darling. Hers I kept in the front.',
      )
    case 'violet-ghost:harker-file-six':
      add(next.evidence, 'harker-file-6')
      add(next.flags, 'cellar-lead')
      return finish(
        next,
        'Violet: Give them File Six, Odette. Odette: I will not. Violet: You will, or I tell them what you call your accountant. Odette: ...Fine. ' +
          FILE_SIX +
          ' Violet: And the vampire’s address, honey, the side door under the ivy. She keeps it in the front.',
      )
    case 'violet-ghost:what-violet-heard':
      if (!has(state, 'mist-photo') && !has(state, 'marta-testimony'))
        return refuse(
          state,
          'Violet: What I heard? Honey, nobody’s asked me that in two hundred pages. And now that somebody has, I can’t... it’s right there. Tell me what came in. Then I’ll remember what it said. Norb: Bring her the mist, or Marta, Iris. Or something to jog her. A wig, perhaps.',
        )
      add(next.evidence, 'nice-wig')
      add(next.flags, 'ghosts-heard-last-call')
      return finish(
        next,
        'Violet goes still. Violet: I was watching the door in the mirror. Odette was watching me. The door never opened and nobody showed in the glass, but the cold came in under it like somebody had opened a freezer, and it smelled like a garden after a funeral. Then a voice, right by my ear, sweet as anything, old country: “Nice wig.” Odette, very quietly: She said that? Violet: She said it like a compliment. That’s how I knew it wasn’t one.',
      )
    case 'odette-ghost:last-call-findings':
      return finish(
        next,
        has(next, 'countess-unmasked')
          ? 'Odette: She came up. After sixty years she finally came up to my room, and that is what she came up for. Violet: I’m sorry, Odette. Odette: Don’t be, darling. It’s the first time anyone in this room has been sorry for me.'
          : has(next, 'costume-order')
            ? 'Odette: The joke shop told her? Darling, Hex & Giggles tells the weather what it’s going to do.'
            : 'Odette: The night girl, cleared? Then who on earth brought the cold in? Violet: Not the ice.',
      )
    case 'violet-ghost:last-call-findings':
      add(next.flags, 'ghosts-heard-last-call')
      return finish(
        next,
        has(next, 'mist-photo')
          ? 'Violet: Fog up the stairs and under the door. Honey, I felt it. I thought it was the air conditioning. This motel doesn’t have air conditioning.'
          : 'Violet: The quiet lady didn’t do it? Good. She said the cape suited me.',
      )
    case 'odette-ghost:ten-percent':
      if (!has(state, 'countess-unmasked'))
        return refuse(
          state,
          'Odette: Ten percent of what, darling? You haven’t found anything I need buried yet. Norb: She will offer, Iris. Once there is something to bury.',
        )
      return endWith(next, 'ten-percent')
    case 'nico:last-call-findings': {
      const missing = missingChapterSixProofs(next)
      return finish(
        next,
        has(next, 'countess-unmasked')
          ? 'Norb: She is named, Iris. Now we decide what we print. That is the only part of journalism that is actually hard.'
          : missing.length
            ? 'Norb: Five things will unmask whoever came up those stairs, Iris. We have ' +
              (5 - missing.length) +
              '. We still need ' +
              listOf(missing) +
              '.'
            : 'Norb: All five, Iris. Up the hill, round the side, under the ivy. Take the camera. I will take the stairs, slowly.',
      )
    }
    case 'nico:print-last-call':
      if (!has(state, 'countess-unmasked')) return notYet(state)
      return endWith(next, 'last-call')
    case 'nico:print-somebody':
      if (!has(state, 'countess-unmasked')) return notYet(state)
      if (!has(state, 'corrected-credits'))
        return refuse(
          state,
          'Norb: A corrected reissue needs two things, Iris: every name Odette painted out, which is Harker File #6, and the drummer’s own say-so. ' +
            (has(state, 'harker-file-6')
              ? 'We have the file. Ask Marta whether she wants her name on it.'
              : has(state, 'marta-credit')
                ? 'Marta has said yes. Now ask Odette for her last file.'
                : 'Ask Odette for her last file, and ask Marta.'),
        )
      return endWith(next, 'miss-somebody')
    case 'nico:print-scapegoat':
      if (!has(state, 'countess-unmasked')) return notYet(state)
      return endWith(next, 'miss-scapegoat')
    case 'nico:post-it-now':
      if (!has(state, 'countess-unmasked')) return notYet(state)
      return endWith(next, 'headline-too-early')
    case 'marta:little-miss-nobody':
      return refuse(
        state,
        'Marta: You asked me that already, honey, and I went for ice. Ask me what I saw.',
      )
  }
  return null
}

const CHAPTER_SIX_HOTSPOTS = new Set(
  Object.values(CHAPTER_SIX_ROOMS).flatMap((room) =>
    room.hotspots.map((hotspot) => hotspot.id),
  ),
)

/** Chapter One hotspots that answer differently in Chapter Six. */
function chapterSixMotel(
  state: CaseState,
  next: CaseState,
  verb: Verb,
  target: string,
): CaseResult | null {
  const iris = state.actor === 'iris'
  switch (target + ':' + verb) {
    case 'marta:look':
      return finish(
        next,
        has(state, 'marta-visible')
          ? 'Iris: Marta, face on, gloves on, scarf on, behind her counter. She looks sixty and a little lighter.'
          : 'Iris: An empty stool, still turning a little. On the counter a pair of long white gloves, a silk scarf and an open jar of tan foundation. Every so often the left glove drums its fingers. There is something wrong with its palm.',
      )
    case 'marta:talk':
      return finish(
        next,
        has(state, 'marta-visible')
          ? 'Marta: Still here, honey. Turns out I never left.'
          : 'From the empty stool: Marta: Night manager’s on her break, honey. Has been since 1964.',
      )
    case 'marta:use':
      if (has(state, 'glove-slit'))
        return refuse(
          state,
          'Iris reaches for the gloves again. They slap her hand, lightly. Marta: Once was evidence, honey. Twice is holding hands.',
        )
      add(next.evidence, 'glove-slit')
      return finish(
        next,
        'Iris turns the left glove over on the counter with one finger. It does not slap her, quite. The palm is slit clean across, a straight line, no blood, a little dark crumb of earth in the seam. Norb: Something pulled a blade through her grip, Iris. You do not hold a knife by the wrong end to stab with it. The night manager did not strike anybody. Something took the knife off her.',
      )
    case 'guest-ledger:look':
      if (!has(state, 'marta-cleared'))
        return finish(
          next,
          'Iris: The register, open at the night of the murders. In Marta’s hand, “GONE FOR ICE”. The pen is lying beside it, waiting for somebody.',
        )
      add(next.evidence, 'marta-testimony')
      add(next.evidence, 'guest-ledger')
      add(next.topics, 'the-reissue')
      return finish(
        next,
        'Iris turns the register round. The pen lifts by itself and writes, in Marta’s square hand: 3:10. TOOK THE ICE UP. MY KNIFE WAS ON HER NIGHTSTAND. TOOK MY FACE OFF TO TAKE IT HOME. SOMETHING COLD TOOK IT OUT OF MY HAND. SAW NOBODY. SMELLED GRAVE SOIL. HEARD AN OLD-COUNTRY VOICE. RAN. The pen sets itself down. Norb: Her testimony, Iris, signed in the register, which is more than most witnesses manage.',
      )
    case 'maintenance-log:photograph':
      add(next.evidence, 'stairs-log')
      return finish(
        next,
        'Iris photographs Pip’s log for the night of the murders: 3:10 CLANK. M. TAKES ICE UP FOR 205. 3:10 CLANK AGAIN. M. STILL ON STAIRS, BOTH HANDS ON THE BUCKET, I HEARD IT HIT THE RAIL. Norb: At the second clank the night manager was on the stairs with both hands full, Iris. You cannot stab anyone with an ice bucket. You would have to work very hard at it.',
      )
    case 'fan-camera:photograph':
      add(next.evidence, 'mist-photo')
      add(next.evidence, 'fan-photo')
      return finish(
        next,
        'Iris photographs Gavin’s display, frame by frame, 3:09 to 3:11: a curl of mist climbing the stairs to the balcony against the wind and sliding under the door of 205. Iris: Cheap lens. I said cheap lens. Norb: You said it with confidence, which is worse.',
      )
    case 'fan-camera:look':
      return finish(
        next,
        'Iris: Gavin’s camera, timestamped to the second, and the two frames I called a cheap lens back in Chapter One. Norb: Photograph them properly this time, Iris. Or ask the man. He is dying to be asked.',
      )
    case 'gavin:talk':
      add(next.topics, 'the-fog')
      return finish(
        next,
        'Gavin: You’re back! Did you come for the fog? Nobody ever comes for the fog. Iris: I came to report you again, Gavin. Also the fog.',
      )
    case 'desk:use':
      return refuse(
        state,
        has(state, 'countess-unmasked')
          ? 'Norb: Five front pages and one desk, Iris. Ask me which one we print. Or ask Odette about her ten percent, if you want to find out what kind of person you are.'
          : 'Norb: Nothing goes to press until whoever came up those stairs has been named to her face, Iris. ' +
              (missingChapterSixProofs(state).length
                ? 'We still need ' +
                  listOf(missingChapterSixProofs(state)) +
                  '.'
                : 'We have all five. The Countess is at home, downstairs.'),
      )
    case 'idol-poster:photograph':
      return refuse(
        state,
        'Iris: Six Decades of Screams, and the Countess top left, smiling. Norb: Every face on that poster is filed, Iris. Tonight it is the motel, the joke shop and the hill.',
      )
    case 'mansion:look':
      return refuse(
        state,
        has(state, 'cellar-lead')
          ? 'Iris: Fang Heights, every window lit for the cameras, and round the side, under the ivy, a little iron door. Norb: Use the exits, Iris. I will go down the steps last.'
          : 'Iris: Fang Heights, every window lit for the cameras. Norb: She is never where the cameras are, Iris. Find out where she actually lives.',
      )
    case 'joke-shop:look':
      return refuse(
        state,
        'Iris: Hex & Giggles on Novelty Row, open all night, a rubber bat in the window. Norb: Use the exits, Iris. And touch nothing that squeaks.',
      )
    case 'drive-in:look':
    case 'sewers:look':
      return refuse(
        state,
        'Norb: That chapter is filed, Iris. Tonight is last call: the motel, the joke shop and the hill.',
      )
    case 'neighbor:talk':
      add(next.topics, 'the-laugh')
      return finish(
        next,
        iris
          ? 'Dolores: Back from the convention and straight round to me! I know every laugh, cough and sneeze in sixty years of Monstrique, sweetie. Try me.'
          : 'Dolores: The little man! Don’t touch the doilies, I know. Ask me anything about the franchise. Anything at all.',
      )
  }
  return null
}

/** Chapter Six answers to Look, Take, Use, Photograph and Talk. */
export function chapterSixVerb(
  state: CaseState,
  next: CaseState,
  verb: Verb,
  target: string,
): CaseResult | null {
  if (inChapterSix(state)) {
    const motel = chapterSixMotel(state, next, verb, target)
    if (motel) return motel
  }
  if (!CHAPTER_SIX_HOTSPOTS.has(target)) return null
  const iris = state.actor === 'iris'
  if (verb === 'look') {
    switch (target) {
      case 'hettie':
        return finish(
          next,
          'Iris: A plump witch in a crooked little hat, a purple beehive, cat-eye glasses on a chain and a cardigan of novelty pins, a phone receiver tucked under her chin. She is gossiping to it and waving at me at the same time.',
        )
      case 'costume-wall':
        add(next.topics, 'the-costume')
        return finish(
          next,
          'Iris: Licensed monster costumes in plastic bags, and in pride of place a Countess: high collar, cape, opera gloves. Beside it, an empty foam wig head with a tag: SPECIAL ORDER, SOLD. RM 205.',
        )
      case 'costume-order-book':
        add(next.topics, 'the-costume')
        return finish(
          next,
          'Iris: A fat order book by the till, open, every line in purple ink, and a lot of underlining. Norb: Photograph it, Iris. Gossip in writing is called a record.',
        )
      case 'prop-drumsticks':
        return finish(
          next,
          has(state, 'drumsticks') || has(state, 'marta-credit')
            ? 'Iris: An empty velvet tray. The certificate’s still there: “AS NEVER SEEN”.'
            : 'Iris: A pair of old drumsticks on velvet in the counter, a little card: LITTLE MISS NOBODY’S STICKS, BEACH HEX, 1964, WITH CERTIFICATE (HARKER LICENSING, 1999). AS NEVER SEEN.',
        )
      case 'demo-tv':
        return finish(
          next,
          'Iris: A little TV with a video recorder built in, playing a Hex & Giggles commercial on a loop: a man in a rubber bat mask falling over a whoopee cushion.',
        )
      case 'vhs-bin':
        return finish(
          next,
          'Iris: A wire bin of old tapes at a dollar each: Beach Hex, Night Creatures Live, and a whole run of Monstrique Manor, 1999, the haunted-house sitcom.',
        )
      case 'fog-machine':
        return finish(
          next,
          'Iris: A little fog machine by the door, puffing white fog that rolls along the floor and lies down under the shelves.',
        )
      case 'bead-curtain':
        return finish(
          next,
          'Iris: A curtain of plastic skull beads. Behind it, a desk lamp, a sewing machine and a telephone ringing off the hook.',
        )
      case 'call-notepad':
        return finish(
          next,
          'Iris: A wall phone and a notepad of call notes in purple ink. One line is circled twice in red.',
        )
      case 'wig-head':
        return finish(
          next,
          has(state, 'costume-wig') || has(state, 'nice-wig')
            ? 'Iris: A bald foam head under a desk lamp. It looks relieved.'
            : 'Iris: A glossy black costume wig in a sharp bob on a foam head, tag: SPARE, LICENSED COUNTESS. The same wig Violet is still wearing.',
        )
      case 'order-spike':
        return finish(
          next,
          'Iris: A nail spike of order slips: rubber chickens, fangs by the gross, a white base for Fang Heights every month since 1964.',
        )
      case 'auction-catalogues':
        return finish(
          next,
          'Iris: Glossy auction catalogues on a stool. The top one is open at a jewelled dagger.',
        )
      case 'countess-crypt':
        return finish(
          next,
          'Iris: Countess Draculina, at home where no camera has ever been: porcelain skin, a razor-sharp black bob, a black starlet coat and opera gloves, sitting on the edge of her coffin doing her lipstick by an empty frame. She looks about twenty. She has looked about twenty since 1890.',
        )
      case 'crypt-coffin':
        return finish(
          next,
          'Iris: A black lacquered coffin lined with crimson satin and a layer of dark, crumbly earth. It smells like a garden after a funeral.',
        )
      case 'edit-desk':
        return finish(
          next,
          'Iris: A little editing desk, two video recorders wired together and a monitor showing the empty armchair from her alibi. In one deck, a white spine marked HOME. In the other, MONSTRIQUE MANOR, 1999, EP. 4.',
        )
      case 'standing-invite':
        return finish(
          next,
          'Iris: A framed note on Last Call Motor Lodge stationery, in a young woman’s handwriting: “Come up to my room anytime. O.”, 1964. It is the only thing in the crypt that has been dusted.',
        )
      case 'crypt-phone':
        return finish(
          next,
          'Iris: A black candlestick telephone. The dial card says FANG HEIGHTS 6-1964, CELLAR.',
        )
      case 'crypt-frame':
        return finish(
          next,
          'Iris: An ornate gilt mirror frame with no glass in it, hung where she would sit if she could look. Norb: She keeps the frame, Iris. Some people keep the frame.',
        )
    }
    return null
  }
  if (verb === 'take') {
    if (target === 'vhs-bin') {
      if (has(state, 'manor-tape'))
        return refuse(
          state,
          'Iris: One Monstrique Manor is plenty. Hettie: One is plenty for anybody, sweetie.',
        )
      add(next.inventory, 'manor-tape')
      return finish(
        next,
        'Iris digs out MONSTRIQUE MANOR, 1999, EPISODE 4, “THE BAT IN THE SOUP”, and leaves a dollar on the counter. Hettie: Robbery! Take it, sweetie. Play it on the demo telly if you like.',
      )
    }
    if (target === 'prop-drumsticks') {
      if (has(state, 'drumsticks') || has(state, 'marta-credit'))
        return refuse(
          state,
          'Iris: The sticks have gone home, or they are on their way.',
        )
      add(next.inventory, 'drumsticks')
      return finish(
        next,
        'Hettie unlocks the counter and hands Iris the drumsticks. Hettie: Take them, sweetie. Nobody’s ever claimed them. Nobody ever could. Norb: Then somebody should give them back to her.',
      )
    }
    if (target === 'wig-head') {
      if (has(state, 'costume-wig') || has(state, 'nice-wig'))
        return refuse(
          state,
          'Iris: The wig’s already done its job. Leave the foam head its dignity.',
        )
      add(next.inventory, 'costume-wig')
      return finish(
        next,
        'Iris lifts the spare wig off its foam head. Hettie, from the front: Bring it back! It’s on loan from the window! Norb: A licensed Countess wig, Iris. The same as Violet’s. I suspect she will recognise it.',
      )
    }
    return refuse(state, NARRATOR_TAKE)
  }
  if (verb === 'photograph') {
    switch (target) {
      case 'costume-wall':
        return finish(
          next,
          'Iris: Click. A licensed Countess and an empty wig stand. Norb: The wall says who bought it, Iris. The book will say who asked.',
        )
      case 'costume-order-book':
        add(next.evidence, 'costume-order')
        add(next.topics, 'the-costume')
        return finish(
          next,
          'Iris photographs the page: ONE LICENSED COUNTESS, WIG, CAPE, FANGS, WHITE BASE, FOR MISS O. HARKER, RM 205, LAST CALL, CASH. And underneath, in purple, underlined twice: NEXT NIGHT, PHONE, FANG HEIGHTS LINE, “WHO IS IT FOR, DARLING?” TOLD HER. Norb: The Countess asked who was wearing her face, Iris, and Hettie told her.',
        )
      case 'call-notepad':
        add(next.evidence, 'costume-order')
        add(next.flags, 'cellar-lead')
        return finish(
          next,
          'Iris photographs the notepad. Circled twice in red: FANG 6-1964 (CELLAR) RANG 11 PM. WANTS TO KNOW WHO THE COUNTESS COSTUME IS FOR. TOLD HER: MISS HARKER, RM 205. VOICE LIKE VELVET ON A COFFIN LID. Norb: The cellar line, Iris. She does not live where the cameras are.',
        )
      case 'order-spike':
        return finish(
          next,
          'Iris: Click. Sixty years of white base sent up the hill to a woman who never needed any.',
        )
      case 'auction-catalogues':
        add(next.evidence, 'auction-lot')
        return finish(
          next,
          'Iris photographs the open page: LOT 5, A BEACH HEX HEXBLADE, 1964, NUMBERED, PROVENANCE UNKNOWN. SOLD TO O. HARKER. And in the margin, in Hettie’s purple: “A STAKE, SHE SAID, FOR A PARTY.” Norb: The fifth knife, bought back by the woman who sold the other four. As a prop.',
        )
      case 'crypt-coffin':
        add(next.evidence, 'grave-soil')
        return finish(
          next,
          'Iris photographs the earth in the coffin, close up, with the flash. Dark, crumbly, a little damp. The same crumb that was in the seam of Marta’s glove. Draculina: Darling, it is rude to photograph a lady’s bed.',
        )
      case 'standing-invite':
        add(next.evidence, 'standing-invite')
        return finish(
          next,
          'Iris photographs the note. “Come up to my room anytime. O.” Norb: A vampire needs an invitation, Iris. Somebody gave her one in 1964 and never took it back.',
        )
      case 'crypt-frame':
        return finish(
          next,
          'Iris: Click. A frame, a wall, and in the print, a woman sitting in front of it. My camera is silver-free. Hers is the only face it can find.',
        )
    }
    return null
  }
  if (verb === 'talk') {
    switch (target) {
      case 'hettie':
        add(next.flags, 'hettie-met')
        add(next.flags, 'back-room')
        add(next.topics, 'the-costume')
        add(next.topics, 'the-countess')
        add(next.topics, 'the-fog')
        add(next.topics, 'the-laugh')
        add(next.topics, 'iris-neck')
        return finish(
          next,
          iris
            ? 'Hettie: Customers! At this hour! Hettie Hex, sweetie, Hex & Giggles since 1971. You’re the girl from the blog. I read it. Everybody reads it, nobody admits it. Come through the back any time, that’s where the good gossip is.'
            : 'Hettie: And the little man in gloves! Don’t touch the whoopee cushions, they’re sterile. Mostly. The back’s open, sweetie, that’s where I keep the gossip.',
        )
      case 'countess-crypt':
        add(next.flags, 'countess-met-again')
        return finish(
          next,
          has(state, 'countess-unmasked')
            ? 'Draculina: I have nothing more to say, darling. I said it all in an accent.'
            : iris
              ? 'Draculina does not turn round. Draculina: Iris, darling. Nobody comes down here. Nobody knows down here exists. And yet here you are, in my bedroom, with a camera. Sit. Ask your questions. I was on camera all night.'
              : 'Draculina: The little man in gloves, in my crypt. How brave. How dusty for you. Ask, darling. I was on camera all night.',
        )
    }
    return null
  }
  if (verb === 'use') {
    switch (target) {
      case 'bead-curtain':
        if (has(state, 'back-room'))
          return refuse(
            state,
            'Iris: The beads are already swinging. Hettie: In you go, sweetie! Mind the wig.',
          )
        add(next.flags, 'back-room')
        return finish(
          next,
          'Iris pushes through the bead curtain like she works here. The skulls clack. Hettie, on the phone: Go on through, sweetie, I’ve nothing to hide. That’s a lie. Go on through anyway.',
        )
      case 'demo-tv':
        if (!has(state, 'manor-tape'))
          return refuse(
            state,
            'Iris presses play. The man in the bat mask falls over the whoopee cushion again. Norb: We need a tape to compare, Iris, not more of him.',
          )
        if (!has(state, 'alibi-tape'))
          return refuse(
            state,
            'Iris plays Monstrique Manor. A butler laughs at a bat in the soup. Norb: Charming. We need the Countess’s tape to set beside it.',
          )
        add(next.evidence, 'tape-dubbed')
        return finish(
          next,
          'Iris slots in Monstrique Manor, episode four. Two minutes in, the butler, Boris Grimsby, laughs at a bat in the soup: a laugh like a drain with a secret. It is the laugh behind the Countess’s voice on her alibi tape, to the hiccup. Hettie: Boris! Died in 2003, rest him. Norb: Then her “live” alibi was recorded in 1999, Iris, with a dead man laughing in it.',
        )
      case 'fog-machine':
        add(next.evidence, 'fog-test')
        return finish(
          next,
          'Iris turns the fog machine up to eleven and carries the nozzle to the foot of the stairs by the door. The fog pours out, lies down on the floor and refuses to climb a single step. Norb: Fog sinks, Iris. Whatever went up 205’s stairs was not fog.',
        )
      case 'edit-desk':
        if (!has(state, 'alibi-tape'))
          return refuse(
            state,
            'Iris presses play. An empty armchair. Norb: We need to know what her tape is meant to sound like before we know what this is, Iris.',
          )
        add(next.evidence, 'tape-dubbed')
        return finish(
          next,
          'Iris plays both decks at once. The HOME tape and MONSTRIQUE MANOR, 1999, run side by side, and on both, at the same second, a man laughs at a bat in the soup. Draculina, without turning round: Boris always did ruin a take. Norb: She dubbed her alibi off a 1999 sitcom, Iris, and left the butler in.',
        )
      case 'crypt-phone':
        return finish(
          next,
          has(state, 'countess-unmasked')
            ? 'Iris lifts the receiver with her elbow. The police are already on the steps.'
            : 'Iris lifts the receiver. A dial tone, and very faintly, on the party line, Hettie gossiping about somebody’s bunions. Norb: The mansion’s line goes through the joke shop exchange, Iris. Everything in this city does.',
        )
    }
    return null
  }
  return null
}

/** Using an inventory item on a Chapter Six (or motel) hotspot. */
export function chapterSixItem(
  state: CaseState,
  next: CaseState,
  item: string,
  target: string,
): CaseResult | null {
  if (!inChapterSix(state) && !CHAPTER_SIX_HOTSPOTS.has(target)) return null
  if (item === 'manor-tape' && (target === 'demo-tv' || target === 'edit-desk'))
    return chapterSixVerb(state, next, 'use', target)
  if (item === 'costume-wig' && target === 'violet-ghost') {
    drop(next.inventory, 'costume-wig')
    add(next.evidence, 'nice-wig')
    add(next.flags, 'ghosts-heard-last-call')
    return finish(
      next,
      'Iris holds up the spare wig. Violet reaches for it, and her own wig straightens itself to match. Violet: Same wig. Licensed. I fixed it in the mirror, and nobody in the mirror was behind me, and then the cold came under the door and a voice right by my ear, sweet as anything, old country, said: “Nice wig.” Odette, very quietly: She said that? Violet: Like a compliment. That’s how I knew it wasn’t one.',
    )
  }
  if (item === 'drumsticks' && target === 'marta') {
    drop(next.inventory, 'drumsticks')
    add(next.flags, 'marta-credit')
    return finish(
      next,
      'Iris lays the drumsticks on the counter. For a long moment nothing happens. Then the gloves pick them up and play a fast, perfect little roll on the bell. Marta: Beach Hex, take nine. They told me nobody would ever know it was me. Put me on the sleeve, honey. Just Marta. On drums.',
    )
  }
  if (item === 'camera' && target === 'countess-crypt') {
    if (has(state, 'crypt-portrait'))
      return refuse(
        state,
        'Draculina: One portrait a century, darling. I would hate to seem vain. I am vain. But I would hate to seem it.',
      )
    add(next.flags, 'crypt-portrait')
    return finish(
      next,
      has(state, 'countess-portrait')
        ? 'Iris raises her silver-free camera again. The Countess turns without being asked; she has learned where the lens is. The print slides out. Draculina: The second photograph of my life, darling, and in my own bedroom. Do I look guilty? Iris: You look about twenty. Draculina: Then the camera is lying, and I adore it.'
        : 'Iris raises her silver-free camera. The Countess turns, slowly, and for one flash she is there. The print slides out. She takes it in two gloved fingers and looks at her own face for the first time since 1890. Draculina: Oh. Is that what I look like? I thought I would look... older. Norb, very quietly: Everyone does, madam.',
    )
  }
  const joke = CHAPTER_SIX_WRONG_ITEM[item]?.[target]
  if (joke) return refuse(state, joke)
  return null
}

/** Combining two pocket items; null when Chapter Six has nothing to say. */
export function chapterSixCombine(
  state: CaseState,
  first: string,
  second: string,
): CaseResult | null {
  const ours = Object.keys(CHAPTER_SIX_ITEMS)
  if (!ours.includes(first) && !ours.includes(second)) return null
  const pair = [first, second].sort().join('+')
  const jokes: Record<string, string> = {
    'camera+manor-tape':
      'Iris photographs the tape. Norb: A picture of a laugh, Iris. Play it instead.',
    'camera+costume-wig':
      'Iris photographs the wig on her own fist. It looks like a very small, very glamorous ghost. Norb: Put it down, Iris.',
    'camera+drumsticks':
      'Iris photographs the drumsticks. In the print they are being held by nobody. Norb: Accurate.',
    'costume-wig+drumsticks':
      'Iris drums a little roll on the wig. Norb: That is the worst thing I have seen in six chapters.',
  }
  return refuse(
    state,
    jokes[pair] ??
      'Iris holds the ' +
        first.replace(/-/g, ' ') +
        ' against the ' +
        second.replace(/-/g, ' ') +
        '. Nothing happens, which in a joke shop counts as restraint.',
  )
}

/** Flirting with the Chapter Six cast, none of whom is a romance arc here. */
export function chapterSixFlirt(
  state: CaseState,
  next: CaseState,
  target: string,
): CaseResult | null {
  const lines: Record<string, string> = {
    hettie:
      'Hettie: Ooh, sweetie! I’ve not been flirted with since the 1971 Halloween rush. I’ll be telling everybody. I tell everybody everything.',
    'countess-crypt':
      'Draculina: Still, darling? Down here? You do have nerve. I like nerve. I like it the way I like candles: I watch it until it goes out.',
  }
  return lines[target] ? done(next, lines[target]!) : null
}

/** What Norb says when Iris tries to reach a Chapter Six room too soon. */
export const CHAPTER_SIX_LOCKED: Record<ChapterSixRoomId, string> = {
  'hex-giggles':
    'Norb: The joke shop is a later lead, Iris. Tonight we follow the one we have earned.',
  'hex-giggles-back':
    'Norb: Behind the curtain is staff only, Iris. Ask nicely, or push through it like you work here.',
  'mansion-crypt':
    'Norb: The Countess is never where the cameras are, Iris. Find out where she actually lives before we go up the hill.',
}

/** The flag each Chapter Six room needs, beyond being in Chapter Six. */
export const CHAPTER_SIX_GATES: Record<
  ChapterSixRoomId,
  { flag: string; fallback: string }
> = {
  'hex-giggles': { flag: 'last-call-lead', fallback: 'city-map' },
  'hex-giggles-back': { flag: 'back-room', fallback: 'hex-giggles' },
  'mansion-crypt': { flag: 'cellar-lead', fallback: 'city-map' },
}

export function isChapterSixRoom(room: string): room is ChapterSixRoomId {
  return (CHAPTER_SIX_ROOM_IDS as readonly string[]).includes(room)
}

export function isChapterSixEnding(ending: string): ending is ChapterSixEnding {
  return (CHAPTER_SIX_ENDINGS as readonly string[]).includes(ending)
}
