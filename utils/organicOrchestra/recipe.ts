// A sound is not a recording here but a recipe: who it belongs to, what it is good for, how many
// ways it can be made, and how to make one. The manifest below is where each one came from.
import { Bench, RATE } from './bench'
import { Dice, seedOf } from './dice'
import { hz } from './theory'
import { loudness } from './measure'

/** Rises whenever a recipe would no longer make the same sound. */
export const VERSION = 1
export type Kind = 'organic' | 'mechanical' | 'cartoon' | 'voice' | 'instrument'
export type Making = {
  dice: Dice
  /** Which one of them. */ take: number
  of: number
  /** The note asked for, and in hertz. */ note: number
  f: number
  bench: (seconds: number) => Bench
}
export type Recipe = {
  id: string
  /** The section of the orchestra it sits in. */ family: string
  kind: Kind
  tags: readonly string[]
  takes: number
  /** Which note each take is tuned to, for whatever can carry a tune. */ tuned?: (
    take: number,
  ) => number
  /** Louder or softer than its neighbours, in decibels, when it is played as it is. */ level: number
  make: (m: Making) => Bench
}
export type Take = {
  id: string
  recipe: string
  take: number
  /** The note it sounds, if it has one. */ note: number | null
  samples: Float32Array
  /** Seconds before it can properly be heard, if that is long enough to matter. */ lead?: number
}
export type Origin = {
  id: string
  recipe: string
  family: string
  kind: Kind
  tags: readonly string[]
  take: number
  seed: number
  version: number
  note: number | null
  rate: number
  by: 'recipe' | 'recording'
  /** For something recorded or generated elsewhere: what made it, and what with. */ from?: string
}

const AIM = 0.16,
  TOP = 0.92
export const idOf = (recipe: string, take: number) => `${recipe}.${take + 1}`
export const seedFor = (recipe: string, take: number) =>
  seedOf(`${recipe}:${take}:${VERSION}`)
/** One take, always the same one, evened out so that all of them are about as loud as each other. */
export function cook(r: Recipe, take: number, rate = RATE): Take {
  const dice = new Dice(seedFor(r.id, take)),
    note = r.tuned ? r.tuned(take) : 0
  const made = r.make({
    dice,
    take,
    of: r.takes,
    note,
    f: hz(note),
    bench: (seconds) => new Bench(seconds, dice, rate),
  })
  if (r.takes > 1) made.season()
  const { out } = made
  // Nothing is left leaning to one side, and nothing starts or stops with a click.
  let mean = 0
  for (const v of out) mean += v
  mean /= out.length
  for (let i = 0; i < out.length; i++)
    out[i] = (out[i]! - mean) * Math.min(1, i / 24, (out.length - i) / 160)
  const loud = loudness(out, 0.12, rate),
    k = Math.min(loud > 1e-6 ? AIM / loud : 1, 24)
  let over = false
  for (let i = 0; i < out.length; i++) {
    out[i]! *= k
    if (Math.abs(out[i]!) > TOP) over = true
  }
  // What still sticks out is rounded off rather than cut.
  if (over)
    for (let i = 0; i < out.length; i++) {
      const v = out[i]!,
        a = Math.abs(v)
      if (a > 0.6)
        out[i] =
          Math.sign(v) *
          (0.6 + (TOP - 0.6) * Math.tanh((a - 0.6) / (TOP - 0.6)))
    }
  // Trailing silence costs memory and says nothing.
  let end = out.length
  while (end > 256 && Math.abs(out[end - 1]!) < 2e-4) end--
  return {
    id: idOf(r.id, take),
    recipe: r.id,
    take,
    note: r.tuned ? note : null,
    samples: end < out.length ? out.slice(0, end) : out,
  }
}
export const originOf = (r: Recipe, take: number, rate = RATE): Origin => ({
  id: idOf(r.id, take),
  recipe: r.id,
  family: r.family,
  kind: r.kind,
  tags: r.tags,
  take,
  seed: seedFor(r.id, take),
  version: VERSION,
  note: r.tuned ? r.tuned(take) : null,
  rate,
  by: 'recipe',
})

/** For writing a book of them without saying everything each time. */
export function book(family: string, kind: Kind) {
  const list: Recipe[] = []
  return {
    list,
    add(
      id: string,
      tags: string,
      takes: number,
      level: number,
      make: (m: Making) => Bench,
      tuned?: readonly number[] | ((take: number) => number),
    ) {
      list.push({
        id,
        family,
        kind,
        tags: tags.split(' '),
        takes,
        level,
        make,
        ...(tuned
          ? {
              tuned:
                typeof tuned === 'function'
                  ? tuned
                  : (t: number) => tuned[t % tuned.length]!,
            }
          : {}),
      })
    },
  }
}
