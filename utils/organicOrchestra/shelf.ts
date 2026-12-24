// The library: which sounds there are, which have been made so far, and which one to hand out.
// Making them takes a second or a few, so a page has it done in a worker and starts with
// whatever is ready; a test makes them on the spot.
import { RATE } from './bench'
import { Bag, Dice } from './dice'
import { cook, idOf, originOf } from './recipe'
import type { Origin, Recipe, Take } from './recipe'

export type ShelfOptions = {
  rate?: number
  /** How much of the library to keep: 1 is all of it. Older headsets want about a third. */ share?: number
  seed?: number
}
export class Shelf {
  readonly recipes = new Map<string, Recipe>()
  readonly rate: number
  readonly share: number
  private readonly made = new Map<string, Take>()
  private readonly bags = new Map<string, Bag>()
  private readonly dice: Dice
  private readonly extra = new Map<string, Origin>()
  private readonly byTag = new Map<string, string[]>()
  constructor(
    books: readonly (readonly Recipe[])[],
    options: ShelfOptions = {},
  ) {
    this.rate = options.rate ?? RATE
    this.share = options.share ?? 1
    this.dice = new Dice(options.seed ?? 7)
    for (const r of books.flat()) {
      if (this.recipes.has(r.id))
        throw new Error(`Two recipes are called ${r.id}`)
      this.recipes.set(r.id, r)
      for (const t of new Set([r.family, r.kind, ...r.tags]))
        this.byTag.set(t, [...(this.byTag.get(t) ?? []), r.id])
    }
  }
  /** Which takes of a recipe are kept here: spread over all of them, so that what is tuned still covers its range. */
  takesOf(id: string): number[] {
    const r = this.recipes.get(id)
    if (!r) return []
    const n = Math.min(
      r.takes,
      Math.max(
        Math.min(r.takes, r.tuned ? 4 : 3),
        Math.round(r.takes * this.share),
      ),
    )
    return Array.from({ length: n }, (_, i) =>
      n === 1 ? 0 : Math.round((i * (r.takes - 1)) / (n - 1)),
    )
  }
  /** Everything to be made, the most wanted first. */
  list(first: readonly string[] = []): string[] {
    const ids = [
        ...new Set([
          ...first.filter((id) => this.recipes.has(id)),
          ...this.recipes.keys(),
        ]),
      ],
      out: string[] = []
    for (let round = 0; round < 40; round++)
      for (const id of ids) {
        const takes = this.takesOf(id)
        if (round < takes.length) out.push(idOf(id, takes[round]!))
      }
    return out
  }
  put(take: Take, origin?: Origin) {
    this.made.set(take.id, take)
    if (origin) this.extra.set(take.id, origin)
  }
  get(id: string): Take | undefined {
    return this.made.get(id)
  }
  /** One made now, if it is not there yet. */
  make(id: string): Take {
    const there = this.made.get(id)
    if (there) return there
    const dot = id.lastIndexOf('.'),
      r = this.recipes.get(id.slice(0, dot))
    if (!r) throw new Error(`No recipe for ${id}`)
    const take = cook(r, Number(id.slice(dot + 1)) - 1, this.rate)
    this.made.set(id, take)
    return take
  }
  makeAll() {
    for (const id of this.list()) this.make(id)
  }
  get ready() {
    return this.made.size
  }
  tagged(tag: string): readonly string[] {
    return this.byTag.get(tag) ?? []
  }
  /** A take of this recipe: never the last one again while there are others, and near the note if one is wanted. */
  pick(id: string, note?: number): Take | null {
    const r = this.recipes.get(id)
    if (!r) return null
    const have = [
      ...this.takesOf(id).map((t) => this.made.get(idOf(id, t))),
      ...[...this.extra.values()]
        .filter((o) => o.recipe === id)
        .map((o) => this.made.get(o.id)),
    ].filter((t): t is Take => !!t)
    if (!have.length) return null
    let bag = this.bags.get(id)
    if (!bag) this.bags.set(id, (bag = new Bag(this.dice)))
    if (note === undefined || !r.tuned)
      return have[bag.draw(have.length)] ?? null
    // Bending a sound a little is nobody's business; a lot makes it somebody else.
    const notes = have.map((t) => t.note ?? 0),
      near = Math.min(...notes.map((n) => Math.abs(n - note))),
      gap =
        (Math.max(...notes) - Math.min(...notes)) /
        Math.max(1, new Set(notes).size - 1),
      i = bag.draw(
        have.length,
        (k) =>
          Math.abs(notes[k]! - note) <=
          Math.max(near + 0.01, Math.min(4.6, Math.max(2.01, gap * 1.05))),
      )
    return have[i] ?? null
  }
  /** Where every sound here came from. */
  manifest(): Origin[] {
    return [...this.recipes.values()]
      .flatMap((r) => this.takesOf(r.id).map((t) => originOf(r, t, this.rate)))
      .concat([...this.extra.values()])
  }
}
/** For a worker's whole life: makes what it is asked for and hands each over. */
export function serve(
  shelf: Shelf,
  wanted: readonly string[],
  give: (take: Take, buffer: ArrayBuffer) => void,
) {
  for (const id of wanted) {
    const take = shelf.make(id)
    give(take, take.samples.buffer as ArrayBuffer)
  }
}
/** Has a worker fill the shelf. If there is none to be had, it is filled here, a little at a time. */
export function stockUp(
  shelf: Shelf,
  wanted: readonly string[],
  hire: () => Worker,
  each: () => void = () => {},
): () => void {
  let stopped = false,
    worker: Worker | null = null
  const left = new Set(wanted.filter((id) => !shelf.get(id)))
  const here = () => {
    worker?.terminate()
    worker = null
    const todo = [...left]
    const some = () => {
      if (stopped) return
      const until = Date.now() + 6
      while (todo.length && Date.now() < until) {
        shelf.make(todo.shift()!)
        each()
      }
      if (todo.length) setTimeout(some, 24)
    }
    some()
  }
  try {
    worker = hire()
    worker.onmessage = ({ data }: MessageEvent<Take>) => {
      shelf.put(data)
      left.delete(data.id)
      each()
      if (!left.size) {
        worker?.terminate()
        worker = null
      }
    }
    worker.onerror = here
    worker.postMessage({ wanted: [...left], rate: shelf.rate })
  } catch {
    here()
  }
  return () => {
    stopped = true
    worker?.terminate()
    worker = null
  }
}
