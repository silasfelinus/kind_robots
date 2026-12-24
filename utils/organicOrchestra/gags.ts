// Things that happen where nobody can see them. A gag is a little score of its own: what, how
// many sixteenths in, and how loud. It is played from somewhere behind a wall, in time with the
// music, and never the same one twice running.
import { Bag } from './dice'
import type { Dice } from './dice'
import type { Vec3 } from './desk'
import type { Orchestra, Play, When } from './orchestra'

export type Beat = readonly [
  id: string,
  steps: number,
  much?: number,
  how?: Play,
]
export type Gag = {
  id: string
  tags: readonly string[]
  /** 0 a mishap, 1 an insurance matter. */ size: number
  beats: readonly Beat[]
  /** The music stops for it, from when and for how long, in sixteenths. */ hush?: readonly [
    number,
    number,
  ]
}
export class Offstage {
  private readonly bags = new Map<string, Bag>()
  private readonly o: Pick<
    Orchestra<never>,
    'play' | 'hush' | 'bow' | 'sixteenth' | 'moment'
  > & { desk: { now: number } }
  private readonly gags: readonly Gag[]
  private readonly dice: Dice
  private free = 0
  readonly told: { id: string; at: number }[] = []
  constructor(o: Orchestra<never>, gags: readonly Gag[], dice: Dice) {
    this.o = o
    this.gags = gags
    this.dice = dice
  }
  get busy() {
    return this.o.desk.now < this.free
  }
  /** Tells one with this tag, no bigger than that. Answers with which, or null while another is still being told. */
  tell(
    tag: string,
    at: Readonly<Vec3> | null,
    options: {
      most?: number
      least?: number
      much?: number
      when?: When
      /** Or at this very moment. */ from?: number
      over?: boolean
      off?: boolean
      /** How far the music stands back for it. */ bow?: number
      why?: string
    } = {},
  ): string | null {
    const now = this.o.desk.now
    if (now < this.free && !options.over) return null
    const can = this.gags.filter(
      (g) =>
        g.tags.includes(tag) &&
        g.size <= (options.most ?? 1) &&
        g.size >= (options.least ?? 0),
    )
    if (!can.length) return null
    let bag = this.bags.get(tag)
    if (!bag) this.bags.set(tag, (bag = new Bag(this.dice)))
    const all = this.gags.filter((g) => g.tags.includes(tag)),
      i = bag.draw(all.length, (k) => can.includes(all[k]!)),
      g = all[i]
    if (!g) return null
    const start = Math.max(
        0,
        (options.from ?? this.o.moment(options.when ?? 'eighth')) - now,
      ),
      six = this.o.sixteenth
    let end = 0
    for (const [id, steps, much = 1, how = {}] of g.beats) {
      this.o.play(id, {
        at,
        bus: 'toon',
        off: options.off ?? true,
        why: options.why ?? 'gag:' + g.id,
        ...how,
        much: much * (options.much ?? 1),
        after: start + steps * six + (how.after ?? 0),
      })
      end = Math.max(end, steps)
    }
    this.o.bow(options.bow ?? 0.62, start + end * six)
    if (g.hush) this.o.hush(g.hush[1] * six, start + g.hush[0] * six)
    this.free = now + start + (end + 3) * six
    this.told.push({ id: g.id, at: now + start })
    return g.id
  }
}
