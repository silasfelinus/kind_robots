// What the laboratory keeps to itself. Nothing here needs a recipe from outside
// the cauldron's one rule, and nothing here is needed to fill the shelves. The
// browser and the Holodeck share the list, the notes and what sets each off.
import { COLLECTIONS, ELEMENTS } from './catalog'
import type { LabProgress } from './progress'

export interface LabSecret {
  /** Permanent: it is what a save remembers. */
  id: string
  name: string
  /** What the page says before it has been found. */
  clue: string
  /** The page itself, in the handwriting of whoever made this room. */
  note: string
}

export const SECRETS: readonly LabSecret[] = [
  {
    id: 'burp',
    name: 'The Apology',
    clue: 'It is only iron and soup, but it has manners, if it is pestered.',
    note: 'The cauldron is shy. I stirred it once and it held its breath for a week. If it ever burps, say nothing. It knows.',
  },
  {
    id: 'visitor',
    name: 'Somebody Passing Through',
    clue: 'A light goes by now and then, and always at midnight. It would like to be noticed.',
    note: 'The little light came back tonight. I used to think that it was lost. Now I think that it is checking on me.',
  },
  {
    id: 'portrait',
    name: 'It Moved',
    clue: 'The one on the wall sits perfectly still for as long as you watch.',
    note: 'The painter swore that it would hold one pose. It does. It simply holds a different one whenever I turn my back.',
  },
  {
    id: 'chamber',
    name: 'Behind the Portrait',
    clue: 'Once you have caught somebody fidgeting, ask what they are sitting in front of.',
    note: 'One chair, one lamp, and shelves I have not built yet. I come in here to remember how small it was when I began. Four globes. It was enough.',
  },
  {
    id: 'snow',
    name: 'Weather Indoors',
    clue: 'One of the Cosmic Secrets has weather of its own. Be rough with it.',
    note: 'Shook it too hard. It snowed until supper, and I have found flakes in my tea ever since. Would do it again.',
  },
  {
    id: 'disco',
    name: 'Saturday Night',
    clue: 'Among the absurdities hangs a small moon made of mirrors. Give it a proper shake.',
    note: 'The frog dances better than I do. I have asked the shelves not to mention it.',
  },
  {
    id: 'gold',
    name: 'Everything Is Gold',
    clue: 'Four hundred years of searching for one red stone. Nobody ever thought to drop it.',
    note: 'Every chair, every spoon, every cobweb. Beautiful, and impossible to cook in. It wore off by itself, thank goodness.',
  },
  {
    id: 'company',
    name: 'Good Company',
    clue: 'Find four animals and four others will hear of it. Say hello to all of them.',
    note: 'I never invited them. First the cat, then the frog, and after that it was easier to buy more cushions.',
  },
  {
    id: 'sky',
    name: 'The Whole Sky',
    clue: 'Whatever you find beyond the clouds is drawn on the ceiling too. There is room up there for fourteen.',
    note: 'Lay on the floor and counted them. All fourteen, and not one where the old charts say. I drew new charts.',
  },
  {
    id: 'owner',
    name: 'Whose Coat It Is',
    clue: 'The very last place on the very last shelf.',
    note: 'If you are reading this in order, hello. If you are reading this last, hello again. The coat is on the hook. It has always fitted you.',
  },
]

export const secretOf = (id: string): LabSecret | null =>
  SECRETS.find((secret) => secret.id === id) ?? null

/** Which pages have been found, the last one by its globe rather than a visit. */
export const secretsFound = (progress: LabProgress): LabSecret[] =>
  SECRETS.filter(
    ({ id }) =>
      id in progress.secrets || (id === 'owner' && 'owner' in progress.found),
  )

// ---- Globes that do something to the whole room ----------------------------

export type Spell = 'gold' | 'snow' | 'disco'

/** Which globe casts what, and whether it is broken or shaken. */
export const SPELLS: Readonly<
  Record<string, { spell: Spell; by: 'smash' | 'shake'; seconds: number }>
> = {
  'philosophers-stone': { spell: 'gold', by: 'smash', seconds: 24 },
  'snow-globe': { spell: 'snow', by: 'shake', seconds: 22 },
  'disco-ball': { spell: 'disco', by: 'shake', seconds: 26 },
}

export const SPELL_WORDS: Readonly<
  Record<Spell, { line: string; more: string }>
> = {
  gold: {
    line: 'Everything it touched is gold.',
    more: 'It touched everything.',
  },
  snow: { line: 'It is snowing.', more: 'Indoors. Somebody shook it.' },
  disco: {
    line: 'The shelves are dancing.',
    more: 'They have been waiting to be asked.',
  },
}

/** How strong a spell is after so many seconds: in quickly, out slowly. */
export function spellStrength(spell: Spell, passed: number): number {
  const { seconds } = Object.values(SPELLS).find(
    (entry) => entry.spell === spell,
  )!
  if (passed < 0 || passed >= seconds) return 0
  const edge = Math.min(1, passed / 1.6, (seconds - passed) / 4)
  return edge * edge * (3 - 2 * edge)
}

// ---- Company ---------------------------------------------------------------

export type Familiar = 'cat' | 'frog' | 'bat' | 'bird'

export const FAMILIARS: readonly { id: Familiar; says: string }[] = [
  { id: 'cat', says: 'The cat allows it.' },
  { id: 'frog', says: 'The frog has opinions about you. Good ones.' },
  { id: 'bat', says: 'The bat would rather talk after dark.' },
  { id: 'bird', says: 'The bird tells everybody about you at once.' },
]

/** Each one moves in when its own globe is on the shelf. */
export const familiarsOf = (found: ReadonlySet<string>): Familiar[] =>
  FAMILIARS.filter(({ id }) => found.has(id)).map(({ id }) => id)

// ---- The ceiling -----------------------------------------------------------

export interface Figure {
  /** The element that lights it. */
  id: string
  /** On a square from -1 to 1, with y up. */
  stars: readonly (readonly [x: number, y: number])[]
  /** Which stars are joined. */
  lines: readonly (readonly [from: number, to: number])[]
}

const chain = (count: number, closed = false) =>
  Array.from(
    { length: closed ? count : count - 1 },
    (_, n) => [n, (n + 1) % count] as const,
  )
const circle = (count: number, size: number, start = 0) =>
  Array.from({ length: count }, (_, n) => {
    const angle = start + (n / count) * Math.PI * 2
    return [Math.sin(angle) * size, Math.cos(angle) * size] as const
  })

/** Fourteen figures no old chart has, one for each thing beyond the clouds. */
export const FIGURES: readonly Figure[] = [
  {
    id: 'night',
    stars: [
      [-0.8, -0.7],
      [-0.8, 0.3],
      [0, 0.9],
      [0.8, 0.3],
      [0.8, -0.7],
      [0, -0.15],
    ],
    lines: chain(5, true),
  },
  {
    id: 'space',
    stars: [
      [-0.9, 0.2],
      [-0.2, 0.8],
      [0.7, 0.55],
      [0.9, -0.4],
      [0.1, -0.9],
    ],
    lines: [],
  },
  {
    id: 'star',
    stars: circle(5, 0.95),
    lines: [
      [0, 2],
      [2, 4],
      [4, 1],
      [1, 3],
      [3, 0],
    ],
  },
  {
    id: 'sun',
    stars: [...circle(6, 0.5), ...circle(6, 1)],
    lines: [
      ...chain(6, true),
      ...Array.from({ length: 6 }, (_, n) => [n, n + 6] as const),
    ],
  },
  {
    id: 'moon',
    stars: [
      [0.35, 0.95],
      [-0.45, 0.65],
      [-0.75, 0],
      [-0.45, -0.65],
      [0.35, -0.95],
      [-0.1, -0.4],
      [-0.1, 0.4],
    ],
    lines: chain(7, true),
  },
  {
    id: 'planet',
    stars: [...circle(6, 0.55), [-1, -0.45], [1, 0.45]],
    lines: [...chain(6, true), [6, 7]],
  },
  {
    id: 'meteor',
    stars: [
      [-0.8, -0.8],
      [-0.45, -0.75],
      [-0.5, -0.4],
      [0.4, 0.75],
      [0.9, 0.5],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 0],
      [2, 3],
      [1, 4],
    ],
  },
  {
    id: 'comet',
    stars: [
      [0.8, -0.6],
      [0.3, -0.2],
      [-0.3, 0.1],
      [-0.9, 0.2],
      [-0.1, 0.5],
      [-0.5, 0.9],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [1, 4],
      [4, 5],
    ],
  },
  {
    id: 'constellation',
    stars: [
      [-0.9, 0.6],
      [-0.35, 0.85],
      [0, 0.25],
      [0.4, 0.7],
      [0.95, 0.35],
      [0.45, -0.3],
      [0.1, -0.9],
      [-0.5, -0.45],
    ],
    lines: [...chain(8), [2, 7]],
  },
  {
    id: 'galaxy',
    stars: Array.from({ length: 9 }, (_, n) => {
      const angle = n * 0.85
      const size = 0.08 + n * 0.11
      return [Math.cos(angle) * size, Math.sin(angle) * size] as const
    }),
    lines: chain(9),
  },
  {
    id: 'nebula',
    stars: [
      [-0.9, -0.2],
      [-0.5, 0.4],
      [0.05, 0.6],
      [0.6, 0.45],
      [0.95, -0.1],
      [0.4, -0.45],
      [-0.35, -0.5],
    ],
    lines: chain(7, true),
  },
  {
    id: 'supernova',
    stars: [[0, 0], ...circle(8, 0.95)],
    lines: Array.from({ length: 8 }, (_, n) => [0, n + 1] as const),
  },
  {
    id: 'black-hole',
    stars: circle(9, 0.8, 0.2),
    lines: chain(9, true),
  },
  {
    id: 'eclipse',
    stars: [...circle(7, 0.9), ...circle(5, 0.45, 0.5)],
    lines: [
      ...chain(7, true),
      ...chain(5, true).map(([from, to]) => [from + 7, to + 7] as const),
    ],
  },
]

export const figuresOf = (found: ReadonlySet<string>): Figure[] =>
  FIGURES.filter(({ id }) => found.has(id))

// ---- What is owed ----------------------------------------------------------

/** Secrets that the shelves give away by themselves. */
export const secretsDue = (found: ReadonlySet<string>): string[] =>
  FIGURES.every(({ id }) => found.has(id)) ? ['sky'] : []

/** Every alcove with all its globes, as the shelves themselves see it. */
export const fullAlcoves = (found: ReadonlySet<string>): number[] =>
  COLLECTIONS.filter(({ elementIds }) =>
    elementIds.every((id) => found.has(id)),
  ).map(({ alcove }) => alcove)

/** Everything a secret points at has to exist. */
export const secretProblems = (): string[] => {
  const known = new Set(ELEMENTS.map(({ id }) => id))
  return [
    ...FIGURES.map(({ id }) => id),
    ...FAMILIARS.map(({ id }) => id),
    ...Object.keys(SPELLS),
  ].filter((id) => !known.has(id))
}
