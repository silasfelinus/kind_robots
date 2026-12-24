// The Mutation Laboratory: one room, one visitor, a few dummies, and any
// mutation at any rank there and then. It is a match like any other underneath,
// with the same steps and the same shots, so whatever happens in here happens in
// a match too. Only nobody wins it: whoever goes down is back in a moment, as
// they were. Rules only; the client draws it and hangs up the rack.
import { TILE } from './arena'
import type { Vec3 } from './arena'
import type { Lesson } from './lesson'
import { DT, HZ, partOf, secs, unit } from './maths'
import { Match, still } from './match'
import type { Fighter, Input, WizEvent } from './match'
import { MUTATIONS, WEAPONS, mutationOf, ranksOf } from './mutations'
import { dice, pickOf } from './random'
import type { Dice } from './random'

/** What the dummies do: stand there, walk to and fro, or shoot back. */
export const MANNERS = ['still', 'moving', 'shooting'] as const
export type Manner = (typeof MANNERS)[number]
/** Seconds until whoever went down is back, what a tough dummy can take, and how far back the meter looks. */
export const LAB = { back: 1.2, tough: 600, meter: 4 } as const
/** Metres a dummy walks to either side, how much of a run that is, and how it shoots: seconds between two, how long it looks first, and how far off its hand is. */
const WALK = { wide: 2.6, pace: 0.36 } as const,
  SHOOTS = { every: 0.85, looks: 0.7, off: 0.05, reach: 26 } as const
const DUMMIES = [
  'Dummy One',
  'Dummy Two',
  'Dummy Three',
  'Dummy Four',
  'Dummy Five',
  'Dummy Six',
  'Dummy Seven',
] as const
type Post = { at: Vec3; yaw: number; way: 1 | -1; sawAt: number }

export class Lab {
  readonly match: Match
  readonly me: Fighter
  manner: Manner = 'still'
  tough = false
  /** Nobody shoots at somebody who is reading. */
  calm = false
  lesson: Lesson | null = null
  /** The most damage a second there has been with this build, since the room was last put straight. */
  best = 0
  private readonly entry: { at: Vec3; yaw: number }
  private readonly posts = new Map<number, Post>()
  private readonly was: string[][] = []
  private dealt: { tick: number; amount: number }[] = []
  private readonly luck: Dice

  constructor(seed: number, coat = 0, taken: readonly string[] = []) {
    const spots: Vec3[] = []
    this.luck = dice(seed ^ 0x5eed)
    this.match = new Match({
      seed,
      arena: 'laboratory',
      target: 0,
      countdown: 0,
      sandbox: true,
      fighters: [{ name: 'You', kind: 'human', coat }],
    })
    const { arena, state } = this.match
    for (let r = 0; r < arena.rows; r++)
      for (let c = 0; c < arena.columns; c++)
        if (arena.mark(c, r) === 'd') spots.push(arena.middle(c, r))
    this.me = state.fighters[0]!
    this.entry = { at: [...arena.spawns[0]!], yaw: 0 }
    spots.slice(0, DUMMIES.length).forEach((at, i) => {
      const dummy = this.match.join(
        DUMMIES[i]!,
        'human',
        'normal',
        (coat + 1 + i) % 8,
      )
      this.posts.set(dummy.id, {
        at,
        yaw: Math.atan2(this.entry.at[0] - at[0], this.entry.at[2] - at[2]),
        way: i % 2 ? 1 : -1,
        sawAt: 0,
      })
    })
    if (taken.length) this.match.become(this.me, taken)
    this.reset()
  }
  get taken(): readonly string[] {
    return this.me.taken
  }
  /** Everything as it was at first, but for whoever stands in it: their build stays. */
  reset() {
    const { match } = this
    match.sweep()
    this.dealt = []
    this.best = 0
    match.bringBack(this.me, this.entry)
    for (const id of this.posts.keys()) this.putBack(id)
  }
  private putBack(id: number) {
    const f = this.match.fighter(id)!,
      post = this.posts.get(id)!
    this.match.bringBack(f, post)
    if (this.tough) f.health = LAB.tough
    post.sawAt = 0
  }
  /** How the dummies are from now on. */
  set(manner: Manner, tough = this.tough) {
    this.manner = manner
    if (tough !== this.tough) {
      this.tough = tough
      for (const id of this.posts.keys())
        if (this.match.fighter(id)!.alive)
          this.match.fighter(id)!.health = tough
            ? LAB.tough
            : this.match.full(this.match.fighter(id)!)
    }
  }

  // --- Growing, and taking it off again -------------------------------------------
  private turnInto(taken: readonly string[], back = false) {
    if (!back) {
      this.was.push([...this.taken])
      if (this.was.length > 60) this.was.shift()
    }
    this.match.become(this.me, taken)
    // The meter is about what is on now.
    this.dealt = []
    this.best = 0
  }
  /** One rank more. False when it goes no further. */
  grow(id: string) {
    const m = mutationOf(id)
    if ((ranksOf(this.taken).get(id) ?? 0) >= m.most) return false
    this.turnInto([...this.taken, id])
    return true
  }
  /** One rank less. */
  lose(id: string) {
    const at = this.taken.lastIndexOf(id)
    if (at < 0) return false
    this.turnInto(this.taken.filter((_, i) => i !== at))
    return true
  }
  /** Another build altogether, or none. Nobody has more ranks of anything than there are. */
  load(taken: readonly string[]) {
    const ranks = new Map<string, number>()
    this.turnInto(
      taken.filter((id) => {
        const n = (ranks.get(id) ?? 0) + 1
        ranks.set(id, n)
        return n <= mutationOf(id).most
      }),
    )
  }
  /** As it was before the last change. */
  undo() {
    const was = this.was.pop()
    if (was) this.turnInto(was, true)
    return !!was
  }
  get undoes() {
    return this.was.length > 0
  }
  /** Something nobody would have thought of: a handful of anything, twice of some. */
  surprise() {
    const taken: string[] = [],
      ranks = () => ranksOf(taken)
    for (let tries = 0; taken.length < 9 && tries < 80; tries++) {
      const m =
        tries % 3 === 2 && taken.length
          ? mutationOf(pickOf(this.luck, taken))
          : pickOf(this.luck, MUTATIONS)
      if ((ranks().get(m.id) ?? 0) < m.most) taken.push(m.id)
    }
    this.load(taken)
  }

  // --- A step -----------------------------------------------------------------------
  /** Damage a second, over the last few. */
  get rate() {
    const { tick } = this.match.state,
      from = tick - secs(LAB.meter)
    return (
      this.dealt.reduce((sum, d) => (d.tick > from ? sum + d.amount : sum), 0) /
      LAB.meter
    )
  }
  step(input: Input): WizEvent[] {
    const { match, me } = this,
      { state } = match,
      inputs = new Map<number, Input>([[me.id, input]])
    for (const [id, post] of this.posts) {
      const f = match.fighter(id)!
      if (f.alive) inputs.set(id, this.dummy(f, post))
    }
    // Whoever has been down for long enough comes back with this step, so that it is told with it.
    const back = state.fighters.filter(
      (f) => !f.alive && state.tick - f.fellAt >= secs(LAB.back),
    )
    const events = match.step(inputs)
    if (back.length) {
      for (const f of back)
        if (f === me) match.bringBack(me, this.entry)
        else this.putBack(f.id)
    }
    for (const e of events)
      if (e.type === 'hit' && e.by === me.id && e.who !== me.id)
        this.dealt.push({ tick: state.tick, amount: e.amount })
    if (this.dealt.length) {
      const from = state.tick - secs(LAB.meter)
      while (this.dealt.length && this.dealt[0]!.tick <= from)
        this.dealt.shift()
      if (state.tick % 6 === 0) this.best = Math.max(this.best, this.rate)
    }
    this.lesson?.see(this, events)
    return events
  }
  /** What a dummy does with this step. It has the same buttons as anybody. */
  private dummy(f: Fighter, post: Post): Input {
    const { match, me, manner } = this,
      {
        arena,
        state: { tick },
      } = match,
      input = still(f.yaw)
    const eye = partOf(f, 1.4),
      dx = me.at[0] - f.at[0],
      dz = me.at[2] - f.at[2],
      sees =
        me.alive &&
        Math.hypot(dx, dz) < SHOOTS.reach &&
        arena.sees(eye, partOf(me, 1))
    input.yaw = sees ? Math.atan2(dx, dz) : post.yaw
    const away: Vec3 = [post.at[0] - f.at[0], 0, post.at[2] - f.at[2]],
      far = Math.hypot(away[0], away[2])
    // Thrown out of its place, it walks back there, round whatever is in between.
    if (far > (manner === 'still' ? 0.4 : WALK.wide + 1)) {
      const to = arena.toward(f.at, post.at) ?? post.at,
        x = to[0] - f.at[0],
        z = to[2] - f.at[2],
        l = Math.hypot(x, z) || 1
      if (tick - f.hurtAt > HZ) input.move = [(x / l) * 0.5, (z / l) * 0.5]
      if (to[1] > f.at[1] + 0.5) input.jump = tick % 24 < 3
    } else if (manner !== 'still') {
      // To and fro past where it belongs, and round again at a wall.
      if (
        -away[0] * post.way > WALK.wide ||
        arena.blocked(f.at[0] + post.way * 0.7, f.at[2], 0.45, f.at[1])
      )
        post.way = post.way > 0 ? -1 : 1
      input.move = [
        post.way * WALK.pace,
        Math.max(-WALK.pace, Math.min(WALK.pace, away[2])),
      ]
      input.jump = (tick + f.id * 47) % (HZ * 3) < 3
    }
    if (manner !== 'shooting' || this.calm || !sees) {
      post.sawAt = tick
      return input
    }
    const to = partOf(me, 1),
      soon = (Math.hypot(dx, dz) / WEAPONS.gel.speed) * 0.5,
      wave = Math.sin(tick * 0.05 + f.id) * SHOOTS.off
    const aim = unit([
        to[0] + me.velocity[0] * soon - eye[0],
        to[1] - eye[1],
        to[2] + me.velocity[2] * soon - eye[2],
      ]),
      turn = Math.atan2(aim[0], aim[2]) + wave,
      flat = Math.hypot(aim[0], aim[2])
    input.yaw = turn
    input.aim = [Math.sin(turn) * flat, aim[1], Math.cos(turn) * flat]
    input.muzzle = [Math.sin(turn) * 0.45, 1.35 * f.size, Math.cos(turn) * 0.45]
    input.fire =
      tick - post.sawAt > secs(SHOOTS.looks) &&
      (tick + f.id * 19) % secs(SHOOTS.every) < 3
    return input
  }
  /** Metres across the room, for whoever hangs something up in it. */
  get wide() {
    return this.match.arena.columns * TILE
  }
  get seconds() {
    return this.match.state.tick * DT
  }
}
