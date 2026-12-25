// A build is a list of mutations, and this is how one is kept, named and handed
// to a friend. A code spells every mutation as three letters worked out from its
// id, so a code stays good when mutations are added, moved or renumbered, and
// the last two letters say whether it was copied whole. Nothing in a code is
// trusted: what comes out is a list of mutations that exist, at ranks they have.
import { COMBOS, MUTATIONS, mutationOf, ranksOf } from './mutations'
import type { ComboId } from './mutations'

/** No vowels, so that no code is ever a word, and nothing that looks like something else. */
export const LETTERS = 'BCDFGHJKMNPQRSTVWXYZ'
const spell = (n: number, many: number) =>
  Array.from(
    { length: many },
    (_, i) => LETTERS[Math.floor(n / LETTERS.length ** i) % LETTERS.length]!,
  ).join('')
/** One number for some words, the same everywhere and for ever. */
const mix = (text: string) => {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++)
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0
  return (h ^ (h >>> 15)) >>> 0
}
/** The three letters of a mutation. The tests see to it that no two have the same. */
export const lettersOf = (id: string) => spell(mix('wiz ' + id), 3)
const BY_LETTERS = new Map(MUTATIONS.map((m) => [lettersOf(m.id), m]))

/** The same mutations at the same ranks always make the same code: a digit is the rank of all that follow it. */
export function codeOf(taken: readonly string[]): string {
  const ranks = ranksOf(taken),
    byRank = new Map<number, string[]>()
  for (const { id, most } of MUTATIONS) {
    const rank = Math.min(most, ranks.get(id) ?? 0)
    if (rank) byRank.set(rank, [...(byRank.get(rank) ?? []), lettersOf(id)])
  }
  const body = [...byRank]
    .sort(([a], [b]) => b - a)
    .map(([rank, ids]) => rank + ids.sort().join(''))
  return ['WIZ', ...body, spell(mix(body.join('')), 2)].join('-')
}
export type Read =
  { taken: string[] } | { wrong: 'not-one' | 'miscopied' | 'newer' }
/** What somebody pasted, typed or pointed out, whatever it is. Small letters, spaces and lost dashes do not matter. */
export function readCode(raw: unknown): Read {
  const text =
      typeof raw === 'string' && raw.length < 4000
        ? raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
        : '',
    found = /^WIZ((?:[1-9](?:[A-Z]{3})+)*)([A-Z]{2})$/.exec(text)
  if (!found) return { wrong: /^WIZ.{3}/.test(text) ? 'miscopied' : 'not-one' }
  const parts = found[1]!.match(/[1-9][A-Z]+/g) ?? []
  if (spell(mix(parts.join('')), 2) !== found[2]) return { wrong: 'miscopied' }
  const taken: string[] = []
  for (const part of parts)
    for (const letters of part.slice(1).match(/.{3}/g)!) {
      const m = BY_LETTERS.get(letters)
      if (!m) return { wrong: 'newer' }
      for (
        let n =
          Math.min(m.most, Number(part[0])) -
          taken.filter((id) => id === m.id).length;
        n > 0;
        n--
      )
        taken.push(m.id)
    }
  return { taken }
}

const times = (...list: readonly (readonly [id: string, rank: number])[]) =>
  list.flatMap(([id, rank]) => Array.from({ length: rank }, () => id))
/** Everything there is, all the way up. New mutations are in it by themselves. */
export const everything = () =>
  times(...MUTATIONS.map((m) => [m.id, m.most] as const))
/** Builds to begin with: Silas's four, and what else shows off best. */
export const STARTERS: readonly {
  name: string
  line: string
  taken: readonly string[]
}[] = [
  {
    name: 'The Pinball Wizard',
    line: 'Fat balls that swell at every wall and go off at the last one. Shoot into the cell.',
    taken: times(['rubber-riot', 3], ['snowballer', 2], ['short-fuse', 2]),
  },
  {
    name: 'The Pollinator',
    line: 'Shots that part into seekers, and hatch into flies where they miss.',
    taken: times(['nosy-goo', 2], ['family-tree', 2], ['fruit-flies', 3]),
  },
  {
    name: 'The Space Janitor',
    line: 'Every shot sweeps up whoever it passes, and brings them home to you.',
    taken: times(['event-horizon', 3], ['homesick', 2], ['big-boot', 2]),
  },
  {
    name: 'The Terraformer',
    line: 'Miss on purpose. The room fills up with jelly, and you can climb it.',
    taken: times(
      ['slime-mould', 2],
      ['jelly-floor', 3],
      ['big-glob', 2],
      ['twitch-gland', 2],
    ),
  },
  {
    name: 'Kaiju Season',
    line: 'Twice the height, a belly to match, and an extra jump to land it from.',
    taken: times(
      ['gigantigoo', 3],
      ['belly-flop', 2],
      ['growth-spurt', 2],
      ['frog-legs', 2],
      ['bowling-gland', 1],
    ),
  },
  {
    name: 'Bad Forecast',
    line: 'Hit one of them and the ceiling comes down, on fire, with lightning in it.',
    taken: times(
      ['bad-weather', 3],
      ['static-sac', 3],
      ['plughole', 2],
      ['cinder-gland', 2],
      ['needle-gland', 1],
    ),
  },
  {
    name: 'Gone Fishing',
    line: 'Plant everything, sit down, and let it work.',
    taken: times(
      ['spore-turret', 3],
      ['gelatinous-cube', 3],
      ['mouth-trap', 3],
      ['mine-clutch', 3],
      ['buddy-bud', 3],
      ['overtime', 2],
      ['rubber-riot', 2],
    ),
  },
  {
    name: 'No Fixed Address',
    line: 'Fly, leap, dig, lick and blink, and bomb the place on your way.',
    taken: times(
      ['rocket-butt', 2],
      ['frog-legs', 2],
      ['burrow', 2],
      ['grapple-tongue', 2],
      ['blink', 2],
      ['mine-clutch', 2],
      ['belly-flop', 1],
      ['spore-turret', 1],
    ),
  },
  {
    name: 'All of It',
    line: 'Every mutation there is, as far as it goes. You were warned.',
    taken: everything(),
  },
]

/** What the Laboratory remembers in this browser. */
export type Shelf = {
  last: string
  kept: (string | null)[]
  found: ComboId[]
  taught: boolean
}
export const SHELVES = 5
export function parseShelf(raw: unknown): Shelf {
  const row =
      raw && typeof raw === 'object' && !Array.isArray(raw)
        ? (raw as Record<string, unknown>)
        : {},
    code = (v: unknown) => {
      const read = readCode(v)
      return 'taken' in read ? codeOf(read.taken) : null
    }
  const kept = Array.isArray(row.kept) ? row.kept : [],
    found = Array.isArray(row.found) ? row.found : []
  return {
    last: code(row.last) ?? codeOf([]),
    kept: Array.from({ length: SHELVES }, (_, i) => code(kept[i])),
    found: COMBOS.filter((c) => found.includes(c.id)).map((c) => c.id),
    taught: row.taught === true,
  }
}
/** A build in a few words: whatever there is most of. */
export function nameOf(taken: readonly string[]) {
  const top = [...ranksOf(taken)].sort((a, b) => b[1] - a[1]),
    known = STARTERS.find((s) => codeOf(s.taken) === codeOf(taken))
  return (
    known?.name ??
    (top.length
      ? mutationOf(top[0]![0]).name +
        (top.length > 1 ? ' and ' + (top.length - 1) + ' more' : '')
      : 'Nothing at all')
  )
}
