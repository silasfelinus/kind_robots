// The conductor. Keeps a beat and a key, knows where the ear is, and is told two kinds of thing:
// what happened, which is heard at once or on the next beat that suits it; and what is going on,
// out of which the score is made up as it goes, one sixteenth at a time.
import { Dice } from './dice'
import type { Bus, Desk, Vec3, Voice } from './desk'
import type { Shelf } from './shelf'
import { chord, inScale, snap, MAJOR } from './theory'
import type { Chord } from './theory'

export type When = 'now' | 'sixteenth' | 'eighth' | 'beat' | 'bar'
export type Play = {
  at?: Readonly<Vec3> | null
  /** 1 is as loud as the recipe says it is. */ much?: number
  note?: number
  /** How far off its own note it may be when none is asked for, in halves. */ loose?: number
  /** To another note, over so many seconds. */ slide?: readonly [
    number,
    number,
  ]
  when?: When
  /** Seconds, or with `steps` sixteenths, after that. */ after?: number
  steps?: number
  bus?: Bus
  rank?: number
  /** 0 in the open, 1 inside something. */ inside?: number
  /** Somewhere else in the building. */ off?: boolean
  wet?: number
  in?: number
  out?: number
  stop?: number
  why?: string
  speed?: number
}
/** One moment of the score, a sixteenth long. */
export type Moment = {
  /** Sixteenths since it all began, and into the bar. */ i: number
  k: number
  bar: number
  /** When, by the desk's clock, and how long a sixteenth is. */ at: number
  long: number
  chord: Chord
  next: Chord
  /** This layer's own loudness now, 0 to 1. */ level: number
  heat: number
  dice: Dice
}
export type Layer<S> = {
  id: string
  /** How much of it there should be. */ want: (state: S) => number
  /** Seconds to come in, and to go. */ in?: number
  out?: number
  /** How likely it is to sit out a phrase, 0 to 1, so that no two are arranged alike. */ rests?: number
  step: (m: Moment, play: (id: string, how?: Play) => void, state: S) => void
}
export type Scene = {
  name: string
  /** Beats a minute. */ tempo: number
  /** 0 to 1: how much is going on altogether. */ heat: number
  /** One to a bar, round and round. */ chords: readonly Chord[]
  /** 0 is straight, 1 a proper shuffle. */ swing?: number
  scale?: readonly number[]
}
export type Score<S> = {
  /** Sixteenths to a bar: 16 unless it says so, 12 for a waltz. */ bar?: number
  layers: readonly Layer<S>[]
  direct: (state: S) => Scene
}
export type Ear = { at: Vec3; ahead: Vec3 }
const RANK: Record<Bus, number> = {
  clue: 9,
  foley: 6,
  voice: 6,
  toon: 5,
  score: 3,
}
/** How far the music leans back for a voice or a crash. */
const LEAN = 0.64
/** Ears are not even: this is how loud each bus is when nobody minds. */
export type Mix = Record<Bus, number>
export const EVEN: Mix = {
  clue: 1,
  foley: 0.9,
  voice: 1.1,
  toon: 1.05,
  score: 0.95,
}

export class Orchestra<S = unknown> {
  readonly shelf: Shelf
  readonly desk: Desk
  readonly dice: Dice
  private readonly score: Score<S> | null
  private readonly steps: number
  private readonly mix: Mix
  private readonly hall: number
  private ear: Ear = { at: [0, 1.6, 0], ahead: [0, 0, 1] }
  /** The beat: the sixteenth that comes next, and when. */
  private i = 0
  private next = -1
  private tempo = 80
  private readonly levels = new Map<string, number>()
  private quietTill = 0
  private bowed = 1
  scene: Scene = {
    name: 'nothing',
    tempo: 80,
    heat: 0,
    chords: [chord(0, 'six')],
  }
  /** For whoever is looking: layers that are not to be heard, or the only ones that are. */
  readonly muted = new Set<string>()
  private readonly sitting = new Set<string>()
  private phrase = -1
  solo: string | null = null
  missed = 0
  readonly wanting = new Map<string, number>()
  constructor(
    shelf: Shelf,
    desk: Desk,
    score: Score<S> | null = null,
    options: {
      seed?: number
      mix?: Partial<Mix>
      /** How much of the room there is round the music. */ hall?: number
    } = {},
  ) {
    this.hall = options.hall ?? 0.1
    this.shelf = shelf
    this.desk = desk
    this.score = score
    this.steps = score?.bar ?? 16
    this.dice = new Dice(options.seed ?? 1)
    this.mix = { ...EVEN, ...options.mix }
  }

  // ---- Time
  get sixteenth() {
    return 60 / this.tempo / 4
  }
  get chord(): Chord {
    return this.chordAt(this.i)
  }
  private chordAt(i: number): Chord {
    const c = this.scene.chords
    return c[Math.floor(i / this.steps) % c.length] ?? chord(0)
  }
  get beat() {
    return this.i
  }
  get level(): ReadonlyMap<string, number> {
    return this.levels
  }
  /** The next moment that suits. */
  moment(when: When = 'now'): number {
    const now = this.desk.now
    if (when === 'now' || this.next < 0) return now
    const of =
      when === 'sixteenth'
        ? 1
        : when === 'eighth'
          ? 2
          : when === 'beat'
            ? 4
            : this.steps
    let i = this.i,
      t = this.next
    while (t - this.sixteenth > now + 0.01) {
      t -= this.sixteenth
      i--
    }
    while (((i % of) + of) % of || t < now) {
      i++
      t += this.sixteenth
    }
    return t
  }
  /** How many bars it has been, and how far into this one; null when nobody is counting. */
  get bars(): number | null {
    return this.next < 0
      ? null
      : (this.i - (this.next - this.desk.now) / this.sixteenth) / this.steps
  }
  /** When the bar comes round again that is this one of so many. */
  turn(of: number, which: number): number {
    let t = this.moment('bar'),
      bar = Math.round((this.i + (t - this.next) / this.sixteenth) / this.steps)
    while (((bar % of) + of) % of !== which) {
      bar++
      t += this.sixteenth * this.steps
    }
    return t
  }
  /** Starts the bar here. */
  downbeat(at = this.desk.now + 0.02) {
    this.i = Math.ceil(this.i / this.steps) * this.steps
    this.next = at
  }

  // ---- What happened
  /** Plays one. Answers false if it could not. */
  play(id: string, how: Play = {}): boolean {
    const r = this.shelf.recipes.get(id)
    if (!r) {
      this.missed++
      this.wanting.set(id, (this.wanting.get(id) ?? 0) + 1)
      return false
    }
    const take = this.shelf.pick(id, how.note)
    if (!take) {
      this.missed++
      return false
    }
    /* Whatever has a note of its own and was not told one takes the nearest that suits. */
    const loose = how.loose ?? (take.note !== null ? 0 : 0.7),
      bend =
        take.note !== null && !r.tuned && how.note === undefined
          ? this.near(take.note) - take.note
          : how.note !== undefined && take.note !== null
            ? how.note - take.note
            : this.dice.between(-loose, loose),
      rate = 2 ** (bend / 12) * (how.speed ?? 1) * this.shelf.speed(id)
    const at =
      Math.max(this.desk.now, this.moment(how.when)) +
      (how.after ?? 0) +
      (how.steps ?? 0) * this.sixteenth
    return this.send(take.id, rate, at, r.level, how, id)
  }
  private send(
    id: string,
    rate: number,
    at: number,
    level: number,
    how: Play,
    why: string,
  ): boolean {
    const take = this.shelf.get(id)!,
      bus = how.bus ?? 'foley',
      from = how.at,
      [ex, ey, ez] = this.ear.at,
      [ax, , az] = this.ear.ahead,
      flat = Math.hypot(ax, az) || 1
    let pan = 0,
      far = 1,
      behind = 0,
      way: Vec3 | undefined
    if (from) {
      const dx = from[0] - ex,
        dy = from[1] - ey,
        dz = from[2] - ez
      far = Math.hypot(dx, dy, dz) || 0.01
      const side = (dx * az - dz * ax) / flat,
        front = (dx * ax + dz * az) / flat
      pan = Math.max(-0.85, Math.min(0.85, (side / far) * 0.9))
      behind = Math.max(0, -front / far)
      way = [side / far, dy / far, front / far]
    }
    const inside = how.inside ?? 0,
      off = how.off ? 1 : 0
    const near = from
        ? Math.min(1.25, 1.5 / (0.5 + far * (off ? 0.25 : 0.55)))
        : 1,
      loud =
        10 ** (level / 20) *
        (how.much ?? 1) *
        near *
        (1 - inside * 0.35) *
        (1 - behind * 0.12) *
        this.mix[bus]
    if (loud < 0.004) return true
    const open =
        (14000 * (1 - behind * 0.45)) / (1 + Math.max(0, far - 1.4) * 0.18),
      dull = Math.max(
        260,
        open * (1 - inside) ** 2.2 * (off ? 0.22 : 1) + inside * 420,
      )
    const v: Voice = {
      take,
      at,
      rate,
      gain: loud,
      bus,
      pan: pan * (1 - inside * 0.2),
      dull,
      wet:
        how.wet ??
        Math.min(
          0.9,
          (bus === 'score' ? this.hall : 0.12) +
            Math.max(0, far - 0.6) * 0.06 +
            off * 0.55 +
            inside * 0.1,
        ),
      rank: how.rank ?? RANK[bus],
      why: how.why ?? why,
      ...(way ? { way } : {}),
      ...(how.slide
        ? { glide: [rate * 2 ** (how.slide[0] / 12), how.slide[1]] as const }
        : {}),
      ...(how.in ? { in: how.in } : {}),
      ...(how.out ? { out: how.out } : {}),
      ...(how.stop ? { stop: how.stop } : {}),
    }
    // Somebody speaks, or something falls down: the music leans back for as long as it takes, and nobody notices.
    if ((bus === 'voice' || bus === 'toon') && this.score && loud > 0.12)
      this.dips.push({
        from: at - 0.05,
        until:
          at +
          Math.min(
            1.1,
            v.stop ?? 99,
            take.samples.length / this.shelf.rate / rate,
          ) *
            0.8,
        to: LEAN,
      })
    return this.desk.play(v)
  }
  /** A note of the chord that is on now, near this one. */
  near(note: number): number {
    return snap(note, this.chord)
  }
  scaled(note: number): number {
    return inScale(note, this.scene.scale ?? MAJOR)
  }

  // ---- What is left out
  /** Everybody stops. For so many seconds there is no music at all, and then it comes back on a beat. */
  hush(seconds: number, after = 0) {
    const at = this.desk.now + after
    this.desk.level('score', 0, at, 0.03)
    this.quietTill = Math.max(this.quietTill, at + seconds)
    this.back = Math.max(this.back, at + seconds)
  }
  private back = 0
  private dips: { from: number; until: number; to: number }[] = []
  get hushed() {
    return this.desk.now < this.quietTill
  }
  /** The music stands back while something is said. */
  bow(to: number, seconds: number) {
    this.dips.push({ from: this.desk.now, until: this.desk.now + seconds, to })
  }

  /** Something that has to be heard: for so many seconds nobody talks over it, and nothing falls down very loudly. */
  clear(seconds: number) {
    this.bow(0.2, seconds)
    const now = this.desk.now
    if (!this.clearTill)
      for (const b of ['voice', 'toon', 'foley'] as const)
        this.desk.level(b, 0.6, now, 0.03)
    this.clearTill = Math.max(this.clearTill, now + seconds)
  }
  private clearTill = 0

  // ---- What is going on
  update(state: S, ear: Ear, dt: number) {
    this.ear = ear
    const now = this.desk.now
    if (!this.desk.awake) {
      this.next = -1
      return
    }
    if (this.clearTill && now >= this.clearTill) {
      this.clearTill = 0
      for (const b of ['voice', 'toon', 'foley'] as const)
        this.desk.level(b, 1, now, 0.3)
    }
    if (this.back && now >= this.back) {
      this.back = 0
      this.bowed = -1
    }
    this.dips = this.dips.filter((d) => d.until > now)
    const bow = this.dips.reduce(
      (m, d) => (d.from <= now ? Math.min(m, d.to) : m),
      1,
    )
    if (!this.back && bow !== this.bowed) {
      this.desk.level('score', bow, now, bow < this.bowed ? 0.06 : 0.5)
      this.bowed = bow
    }
    if (!this.score) return
    this.scene = this.score.direct(state)
    this.tempo += (this.scene.tempo - this.tempo) * Math.min(1, dt * 1.4)
    if (Math.abs(this.tempo - this.scene.tempo) < 0.2)
      this.tempo = this.scene.tempo
    for (const l of this.score.layers) {
      const want = this.solo
          ? l.id === this.solo
            ? Math.max(0.7, l.want(state))
            : 0
          : this.muted.has(l.id)
            ? 0
            : l.want(state),
        is = this.levels.get(l.id) ?? 0,
        long = want > is ? (l.in ?? 1.5) : (l.out ?? 1.2),
        step = dt / long
      this.levels.set(
        l.id,
        Math.abs(want - is) <= step ? want : is + Math.sign(want - is) * step,
      )
    }
    if (this.next < now - 0.3) {
      this.next = now + 0.05
    }
    while (this.next < now + 0.16) {
      if (this.i >> 7 !== this.phrase) {
        this.phrase = this.i >> 7
        this.sitting.clear()
        for (const l of this.score.layers)
          if (l.rests && this.dice.chance(l.rests)) this.sitting.add(l.id)
      }
      const i = this.i,
        k = i % this.steps,
        long = this.sixteenth,
        swing = (this.scene.swing ?? 0) * long * 0.33 * (i % 2),
        at = this.next + swing
      if (!(at < this.quietTill))
        for (const l of this.score.layers) {
          const level = this.levels.get(l.id)!
          if (level < 0.02 || (this.sitting.has(l.id) && this.solo !== l.id))
            continue
          const m: Moment = {
            i,
            k,
            bar: Math.floor(i / this.steps),
            at,
            long,
            chord: this.chordAt(i),
            next: this.chordAt(i + this.steps),
            level,
            heat: this.scene.heat,
            dice: this.dice,
          }
          l.step(m, (id, how = {}) => this.part(l.id, m, id, how), state)
        }
      this.i++
      this.next += long
    }
  }
  private part(layer: string, m: Moment, id: string, how: Play) {
    const r = this.shelf.recipes.get(id)
    if (!r) {
      this.missed++
      this.wanting.set(id, (this.wanting.get(id) ?? 0) + 1)
      return
    }
    const take = this.shelf.pick(id, how.note)
    if (!take) {
      this.missed++
      return
    }
    /* Nobody plays the same note the same way twice. */
    const loose = how.loose ?? (take.note !== null ? 0 : 0.4),
      hand = take.note !== null ? this.dice.between(-0.07, 0.07) : 0,
      bend =
        how.note !== undefined && take.note !== null
          ? how.note - take.note
          : this.dice.between(-loose, loose)
    this.send(
      take.id,
      2 ** ((bend + hand) / 12) * (how.speed ?? 1) * this.shelf.speed(id),
      m.at -
        (take.lead ?? 0) +
        (how.after ?? 0) +
        (how.steps ?? 0) * m.long +
        this.dice.next() * 0.013,
      r.level,
      {
        bus: 'score',
        ...how,
        much: (how.much ?? 1) * m.level * this.dice.between(0.84, 1.08),
      },
      layer,
    )
  }
}
