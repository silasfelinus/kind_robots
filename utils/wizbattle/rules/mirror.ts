// A match that runs somewhere else, as one person in it sees it. The room
// service says what has changed thirty times a second; this keeps a match in
// step with that, a moment behind, so that everybody moves smoothly whatever the
// line does. Somebody's own body does not wait: it moves on the buttons at once,
// by the same rules, and when the room service's word on it comes the rest is
// worked out again from there. Their shots show at once too, and turn into the
// real ones when those arrive. Pure: no socket, no clock and no screen.
import { HZ, Match, WIZ_VERSION } from './match'
import type {
  Fighter,
  Hole,
  Input,
  MatchState,
  Shot,
  Slab,
  WizEvent,
} from './match'
import type { Vec3 } from './arena'
import { MOST_STEPS, follow, packInput, unpackInput } from './wire'
import type { PackedInput, Sight, WizTell } from './wire'

type Picture = { t: number; sight: Sight }
type Seen = Extract<WizTell, { type: 'see' }>
type Started = Extract<WizTell, { type: 'match' }>
/** What a page sends of its own steps. */
export type StepsOut = {
  type: 'in'
  round: number
  seq: number
  view: number
  steps: PackedInput[]
}
/** Steps the picture is behind the newest word, at the least and at the most. */
const DELAY = { least: 4, most: 14 } as const
/** Inputs the room service should have in hand, so that a late one is not missed. */
const SPARE = 2
/** Further off than this and it was not a small mistake: somebody was put elsewhere. */
const JUMP = 2.5
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const mix3 = (a: Vec3, b: Vec3, k: number): Vec3 => [
  mix(a[0], b[0], k),
  mix(a[1], b[1], k),
  mix(a[2], b[2], k),
]
const turn = (a: number, b: number, k: number) =>
  a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
const apart = (a: Vec3, b: Vec3) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
/** These are shown when somebody's own buttons do them, not when word of it comes back. */
const OWN = new Set([
  'jump',
  'dash',
  'spring',
  'drain',
  'bound',
  'ignite',
  'dive',
  'surface',
  'tongue',
  'blink',
])

export class Mirror {
  readonly match: Match
  readonly me: number
  /** How far the picture is between two steps, for whatever is drawn between them. */
  fraction = 1
  /** Since the last look: the picture had to start afresh, so whoever draws should look where everybody is. */
  fresh = false
  private readonly pictures: Picture[] = []
  private readonly told: [number, WizEvent][] = []
  private sight: Sight | null = null
  private at = -1
  /** How long ago the newest word came, in steps, and how unevenly they have been coming. */
  private age = 0
  private uneven = 0
  // The visitor's own body, ahead of everybody else.
  private self: Fighter | null = null
  private was: Vec3 = [0, 0, 0]
  private slip: Vec3 = [0, 0, 0]
  private seq = 0
  private owed = 0
  private spare = SPARE
  private round = 0
  private readonly waiting: { seq: number; input: Input }[] = []
  private out: PackedInput[] = []
  private ghosts: { shot: Shot; from: number; old: Vec3 }[] = []
  /** Where they were last drawn: when the room service has them out already, or in the next round, and the picture not yet. */
  private last: Vec3 | null = null

  constructor({ me, arena, target, patience }: Started) {
    this.me = me
    const state: MatchState = {
      version: WIZ_VERSION,
      seed: 0,
      arena,
      target,
      phase: 'count',
      tick: 0,
      startsAt: 1e9,
      winner: null,
      round: 1,
      restUntil: 0,
      patience,
      trail: null,
      dice: { state: 1 },
      nextId: 1,
      fighters: [],
      shots: [],
      mines: [],
      turrets: [],
      puddles: [],
      holes: [],
      cubes: [],
      traps: [],
      slabs: [],
      echoes: [],
      late: [],
      jars: [],
      brains: {},
    }
    this.match = new Match(state)
    state.jars = this.match.arena.jars.map(() => 0)
  }
  /** Steps between somebody's own body and the others on the picture. */
  get lag() {
    return this.self ? this.newest + this.waiting.length - this.at : 0
  }
  private get newest() {
    return this.pictures[this.pictures.length - 1]?.t ?? 0
  }
  private get pace() {
    const pace = this.sight?.all.pace
    return typeof pace === 'number' && pace > 0 ? pace : 1
  }

  /** Word from the room service. */
  hear({ frame, ack, spare, body }: Seen) {
    const sight = follow(this.sight, frame)
    if (!sight || (!frame.whole && frame.t < this.newest)) return
    if (frame.whole) {
      this.pictures.length = 0
      this.told.length = 0
      this.at = -1
      this.fresh = true
      this.ghosts = []
    } else {
      const late = Math.max(0, this.newest + this.age - frame.t) / this.pace
      this.uneven = Math.max(this.uneven * 0.985, Math.min(late, DELAY.most))
    }
    this.sight = sight
    this.age = 0
    this.spare = spare
    if (this.pictures.length && frame.t === this.newest) this.pictures.pop()
    this.pictures.push({ t: frame.t, sight })
    if (this.pictures.length > 120) this.pictures.shift()
    for (const event of frame.events ?? []) this.told.push(event)
    if (this.told.length > 600) this.told.splice(0, this.told.length - 600)
    this.correct(frame.t, ack, body)
  }

  /** The room service's word on the visitor's own body: from there, every step it had not had yet is taken again. */
  private correct(t: number, ack: number, body: readonly number[]) {
    const mine = this.sight!.fighters.get(this.me) as unknown as
        Fighter | undefined,
      round = this.sight!.all.round as number
    if (!mine?.alive || this.sight!.all.phase === 'over') {
      this.self = null
      this.waiting.length = 0
      this.out.length = 0
      return
    }
    if (!this.self || round !== this.round) {
      this.waiting.length = 0
      this.out.length = 0
      this.slip = [0, 0, 0]
      this.owed = 0
    }
    const before = this.self && round === this.round ? this.self.at : null
    this.round = round
    while (this.waiting.length && this.waiting[0]!.seq <= ack)
      this.waiting.shift()
    const self = (this.self = JSON.parse(JSON.stringify(mine)) as Fighter)
    if (body.length === 6) {
      self.at = body.slice(0, 3) as Vec3
      self.velocity = body.slice(3) as Vec3
    }
    const wasBefore = this.was
    this.was = [...self.at]
    this.waiting.forEach(({ input }, i) => {
      this.was = [...self.at]
      this.believe(() => this.match.foresee(self, input, t + i + 1))
    })
    if (!before) return
    const off: Vec3 = [
      before[0] - self.at[0],
      before[1] - self.at[1],
      before[2] - self.at[2],
    ]
    if (Math.hypot(...off) > JUMP) {
      this.slip = [0, 0, 0]
      return
    }
    // The picture goes on from where it was, and slides over to where it should be.
    this.slip = [
      this.slip[0] + off[0],
      this.slip[1] + off[1],
      this.slip[2] + off[2],
    ]
    if (!this.waiting.length)
      this.was = [
        wasBefore[0] - off[0],
        wasBefore[1] - off[1],
        wasBefore[2] - off[2],
      ]
  }
  /** Runs something with the match as the newest word has it, not as the picture does. */
  private believe<T>(act: () => T): T {
    const { state } = this.match,
      { phase, startsAt, holes, slabs } = state,
      { all } = this.sight!
    state.holes = [...this.sight!.holes.values()] as unknown as Hole[]
    state.slabs = [...this.sight!.slabs.values()] as unknown as Slab[]
    state.phase = all.phase as MatchState['phase']
    state.startsAt = all.startsAt as number
    try {
      return act()
    } finally {
      state.phase = phase
      state.startsAt = startsAt
      state.holes = holes
      state.slabs = slabs
    }
  }

  /** Everything up to now: what happened, in order. `ask` is what the visitor's buttons say, once for each step their own body takes. */
  advance(seconds: number, ask: () => Input): WizEvent[] {
    const events: WizEvent[] = []
    if (!this.pictures.length) return events
    this.steer(seconds)
    this.show()
    while (this.told.length && this.told[0]![0] <= this.at) {
      const [, event] = this.told.shift()!
      if (
        'who' in event &&
        event.who === this.me &&
        OWN.has(event.type) &&
        this.self
      )
        continue
      if (event.type === 'shot' && event.n && event.by === this.me) {
        this.ghosts = this.ghosts.filter((g) => g.shot.n > event.n!)
        if (this.self) continue
      }
      events.push(event)
    }
    this.act(seconds, ask, events)
    this.own(seconds)
    return events
  }
  /** Moves the picture along: at the pace of the match, a little faster or slower to stay just far enough behind. */
  private steer(seconds: number) {
    const { pace, newest } = this,
      steps = seconds * HZ * pace
    this.age += steps
    const over = this.sight!.all.phase === 'over'
    const goal = over
      ? newest
      : newest +
        Math.min(this.age, 8 * pace) -
        Math.min(DELAY.most, DELAY.least + this.uneven * 1.2) * pace
    const off = goal - this.at
    if (this.at < 0 || Math.abs(off) > 45 * pace)
      this.at = Math.max(goal, this.pictures[0]!.t)
    else
      this.at += Math.max(
        0,
        steps * (1 + Math.max(-0.5, Math.min(0.5, off * 0.06))),
      )
    this.at = Math.min(this.at, newest + (over ? 0 : 3 * pace))
    while (this.pictures.length > 1 && this.pictures[1]!.t <= this.at)
      this.pictures.shift()
  }
  private show() {
    const {
        match: { state },
        pictures,
        at,
      } = this,
      a = pictures[0]!,
      b = pictures[1],
      k = b ? Math.max(0, Math.min(1, (at - a.t) / (b.t - a.t))) : 0,
      on = Math.max(0, at - a.t) / HZ
    Object.assign(state, a.sight.all)
    state.tick = Math.floor(at)
    this.fraction = at - state.tick
    const known = new Map(state.fighters.map((f) => [f.id, f]))
    state.fighters = [...a.sight.fighters].map(([id, row]) => {
      const from = row as unknown as Fighter,
        to = b?.sight.fighters.get(id) as unknown as Fighter | undefined,
        f = Object.assign(known.get(id) ?? ({} as Fighter), from)
      if (!to || !to.alive || !from.alive) {
        f.at = [...from.at]
        return f
      }
      // Through a drain, or set down somewhere else: there is nothing between the two.
      f.at =
        apart(from.at, to.at) > JUMP
          ? [...(k < 0.5 ? from.at : to.at)]
          : mix3(from.at, to.at, k)
      f.velocity = mix3(from.velocity, to.velocity, k)
      f.yaw = turn(from.yaw, to.yaw, k)
      f.pitch = mix(from.pitch, to.pitch, k)
      f.size = mix(from.size, to.size, k)
      if (from.cartYaw !== null && to.cartYaw !== null)
        f.cartYaw = turn(from.cartYaw, to.cartYaw, k)
      return f
    })
    const shots: Shot[] = []
    const ahead = (s: Shot, by: number): Shot => ({
      ...s,
      at: [
        s.at[0] + s.velocity[0] * by,
        s.at[1] + s.velocity[1] * by,
        s.at[2] + s.velocity[2] * by,
      ],
    })
    for (const [id, row] of a.sight.shots) {
      const s = row as unknown as Shot,
        to = b?.sight.shots.get(id) as unknown as Shot | undefined,
        far = Math.hypot(...s.velocity) * (b ? (b.t - a.t) / HZ : 0)
      shots.push(
        to && apart(s.at, to.at) < far * 1.6 + 0.3
          ? { ...s, at: mix3(s.at, to.at, k) }
          : ahead(s, on),
      )
    }
    // One that left between the two: back along its way to where it was by now.
    if (b)
      for (const [id, row] of b.sight.shots) {
        const s = row as unknown as Shot
        if (!a.sight.shots.has(id) && s.born <= at && !s.bounced)
          shots.push(ahead(s, (at - b.t) / HZ))
      }
    state.shots = shots
    for (const list of [
      'mines',
      'turrets',
      'puddles',
      'holes',
      'cubes',
      'traps',
      'slabs',
      'echoes',
    ] as const)
      (state[list] as unknown[]) = [...a.sight[list].values()]
  }
  /** The visitor's own steps. */
  private act(seconds: number, ask: () => Input, events: WizEvent[]) {
    const { match, self } = this,
      shown = match.fighter(this.me)
    // Not before the picture has got to where they are up again.
    if (!self || !shown?.alive || match.state.round !== this.round) {
      this.ghosts = []
      return
    }
    this.owed = Math.min(
      18,
      this.owed +
        seconds *
          HZ *
          (1 + Math.max(-0.04, Math.min(0.04, (SPARE - this.spare) * 0.012))),
    )
    while (this.owed >= 1) {
      this.owed--
      this.wear(shown, self, self.at)
      const packed = packInput(ask()),
        input = { ...unpackInput(packed), n: ++this.seq }
      this.waiting.push({ seq: this.seq, input })
      this.out.push(packed)
      if (this.waiting.length > 90) this.waiting.shift()
      this.was = [...self.at]
      const { events: seen, shots } = this.believe(() =>
        match.foresee(self, input, this.newest + this.waiting.length),
      )
      events.push(...seen)
      for (const g of this.ghosts) {
        g.old = [...g.shot.at]
        match.glide(g.shot)
      }
      for (const shot of shots) {
        shot.id += 1e9
        shot.born = match.state.tick
        shot.until += 1e6
        this.ghosts.push({ shot, from: this.at, old: [...shot.at] })
      }
    }
    if (this.out.length > MOST_STEPS)
      this.out.splice(0, this.out.length - MOST_STEPS)
  }
  /** What is on show of the visitor is their own word for it, not the room service's older one. */
  private wear(f: Fighter, self: Fighter, at: Vec3) {
    for (const key of [
      'size',
      'velocity',
      'yaw',
      'pitch',
      'aim',
      'grounded',
      'jumps',
      'weapon',
      'shotAt',
      'shots',
      'heldFor',
      'cartYaw',
      'cartTurn',
      'charge',
      'leap',
      'fuel',
      'jet',
      'under',
      'diveAt',
      'tongue',
      'tongueAt',
      'hauled',
    ] as const)
      (f as Record<string, unknown>)[key] = self[key]
    f.at = [at[0] + this.slip[0], at[1] + this.slip[1], at[2] + this.slip[2]]
  }
  /** Puts the visitor's own body and shots on the picture. */
  private own(seconds: number) {
    const {
        match: { state },
        self,
        slip,
      } = this,
      f = this.match.fighter(this.me)
    if (!f?.alive) {
      this.last = null
      return
    }
    if (!self || state.round !== this.round) {
      if (this.last) f.at = [...this.last]
      return
    }
    const ease = Math.exp(-seconds * 11)
    this.slip = [slip[0] * ease, slip[1] * ease, slip[2] * ease]
    const at =
      apart(this.was, self.at) > JUMP
        ? self.at
        : mix3(this.was, self.at, this.owed)
    this.wear(f, self, at)
    this.last = [...f.at]
    // A shot of theirs that the room service has let go takes the place of the one their page let go; one it never does is not for ever.
    const real = new Set(
        state.shots.filter((s) => s.owner === this.me && s.n).map((s) => s.n),
      ),
      most = Math.min(40, this.lag + 6)
    this.ghosts = this.ghosts.filter(
      ({ shot, from }) =>
        shot.until > 0 && this.at - from < most && !real.has(shot.n),
    )
    for (const { shot, old } of this.ghosts)
      state.shots.push({
        ...shot,
        at:
          apart(old, shot.at) > JUMP ? shot.at : mix3(old, shot.at, this.owed),
      })
  }
  /** Between the visitor's steps, 0 to 1: what they really walked in the headset shows ahead of it. */
  get ownFraction() {
    return Math.min(1, this.owed)
  }
  /** What to send, if there is anything. */
  steps(): StepsOut | null {
    if (!this.out.length || !this.self) return null
    const steps = this.out
    this.out = []
    return {
      type: 'in',
      round: this.round,
      seq: this.seq,
      view: Math.max(0, Math.round(this.at)),
      steps,
    }
  }
}
