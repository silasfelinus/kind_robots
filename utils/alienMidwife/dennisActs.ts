// Dennis acting: worry, mostly, with gusts of pride.
import { Arm, Gaze, Spring, Spring3 } from './acting'
import {
  D,
  D_SHOULDER,
  FEET,
  HIPS,
  KEY_ROOT,
  NECK,
  POUCH,
  RIBS,
} from './dennis'
import { DENNIS } from './places'
import { Sheet } from './stage'
import { stock } from './stock'
import type { Shake } from './stage'
import {
  about,
  add,
  between,
  clamp,
  ease,
  euler,
  facing,
  into,
  mix,
  scale,
  still,
  sub,
  times,
  turn,
  unit,
  within,
} from './math'
import type { Pose, Quat, Vec3 } from './math'
import type { ArmPlay } from './moobleth'

const REST: readonly Vec3[] = [
    [-0.26, 1.08, -0.2],
    [0.26, 1.1, -0.2],
  ],
  KEY_REST: Vec3 = [0.36, 1.26, -0.26]
export class Dennis {
  readonly sheet = new Sheet('dennis', stock('dennis'))
  readonly shake: Shake = [0, 0, 0, 0]
  /** How full he is, how far that opens his mouth, and where he is in the dance. */ lung = 0
  puff = 0
  sway = 0
  private filled = 0
  readonly pose: Pose = {
    at: [...DENNIS.at],
    turn: about([0, 1, 0], DENNIS.yaw),
  }
  readonly arms = D_SHOULDER.map(
    (s, i) =>
      new Arm(
        [...s],
        [...REST[i]!],
        i ? [0.8, -0.3, 0.2] : [-0.8, -0.3, 0.2],
        1.3,
        110,
      ),
  )
  readonly keyArm = new Arm(
    [...KEY_ROOT],
    [...KEY_REST],
    [0.8, 0.2, 0.1],
    1.5,
    90,
  )
  readonly eyes = [new Gaze([0, 1.5, 0], 3), new Gaze([0, 1.5, 0], 3)]
  /** In the world. */
  readonly play: ArmPlay[] = [null, null]
  keyTo: Vec3 | null = null
  keyTurn = 0
  /** 0 calm to 1 beside himself. */
  worry = 0.55
  private nerves = 0.55
  talk = 0
  private readonly jaw = new Spring(0, 170, 13)
  smile = -0.2
  private smiling = 0
  readonly wobble = new Spring3([0, 0, 0], 230, 6)
  readonly ribs = RIBS.map(() => new Spring(0, 900, 9))
  readonly ribGlow = RIBS.map(() => 0)
  /** How many of the eight fingers over his pouch have let go. */
  loose = 0
  private readonly fingers = RIBS.map(() => new Spring(0, 160, 11))
  holding = 0
  ripe = 0
  private readonly belly = new Spring(1, 90, 6)
  swell = 1
  readonly honk = new Spring(1, 260, 10)
  private readonly dip = new Spring(0, 90, 8)
  crouch = 0
  dance = 0
  time = 0
  lean = 0
  local(p: Readonly<Vec3>): Vec3 {
    return into(this.pose, p)
  }
  world(p: Readonly<Vec3>): Vec3 {
    return within(this.pose, p)
  }
  hand(i: number): Vec3 {
    return this.world(this.arms[i]!.tip.x)
  }
  get keyAt(): Vec3 {
    return this.world(this.keyArm.tip.x)
  }
  rib(i: number): Vec3 {
    return this.world(add(RIBS[i]!, [0, 0, -0.02]))
  }
  get nose(): Vec3 {
    return this.world(this.noseAt)
  }
  private noseAt: Vec3 = [0, 2.02, -0.2]
  strike(i: number, hard = 1) {
    this.ribs[i]!.kick(1.6 * hard)
    this.ribGlow[i] = 1
  }
  update(dt: number, roll: () => number) {
    this.time += dt
    const { sheet: s, time } = this,
      w = this.pose,
      put = (
        part: number,
        at: Readonly<Vec3>,
        q: Readonly<Quat> = still,
        size: number | Readonly<Vec3> = 1,
      ) => s.put(part, within(w, at), times(w.turn, q), size),
      bend = (part: number, p: readonly Vec3[]) =>
        s.bend(part, p.map((q) => within(w, q)) as [Vec3, Vec3, Vec3, Vec3])
    this.nerves += (this.worry - this.nerves) * ease(3, dt)
    const n = this.nerves,
      jig = this.dance * Math.sin(this.sway * 2),
      shiver = n * n * 0.006 * Math.sin(time * 47)
    this.wobble.step(dt, [0, 0, 0])
    this.shake[0] = clamp(this.wobble.x[0], -0.08, 0.08)
    this.shake[1] = clamp(this.wobble.x[1], -0.08, 0.08)
    this.shake[2] = clamp(this.wobble.x[2], -0.08, 0.08)
    this.filled += (this.lung - this.filled) * ease(18, dt)
    this.shake[3] = 0.03 * (this.filled - 1)
    const drop = this.dip.step(dt, this.crouch) * 0.18,
      sway: Vec3 = [
        shiver + 0.012 * Math.sin(time * (0.8 + n)) + jig * 0.07,
        -drop +
          0.03 * this.filled -
          this.dance * 0.05 * Math.abs(Math.cos(this.sway * 2)),
        -drop * 0.15,
      ],
      tilt = euler(
        0.03 + drop * 0.5,
        0,
        jig * 0.1 + this.lean + 0.02 * Math.sin(time * 1.1),
      )
    const up = (p: Readonly<Vec3>): Vec3 =>
      add(add([0, 0.66, 0], turn(tilt, sub(p, [0, 0.66, 0]))), sway)
    put(D.body, up([0, 0, 0]), tilt)
    // His feet stay where they are, more or less: one is always being thought about.
    HIPS.forEach((hip, i) => {
      const step =
          Math.max(
            0,
            Math.sin(time * (2 + n * 5 + this.dance * 4) + i * 2.1) - 0.6,
          ) *
          (0.05 + n * 0.1 + this.dance * 0.2),
        a = up(hip),
        foot = add(FEET[i]!, [0, step, 0]),
        out = Math.sign(hip[0])
      bend(D.leg + i, [
        a,
        add(a, [out * 0.2, 0.14, (foot[2] - a[2]) * 0.5]),
        add(foot, [out * 0.03, 0.34, 0]),
        foot,
      ])
    })
    const neck = up(NECK),
      look = this.local(this.eyes[0]!.at),
      headAt = add(neck, [
        clamp(look[0] * 0.1, -0.12, 0.12) +
          0.03 * Math.sin(time * 0.9) +
          jig * 0.05,
        0.27 - n * 0.02 - drop * 0.4 + 0.012 * Math.sin(time * 2.1),
        clamp(-0.13 + look[2] * 0.03, -0.24, -0.04),
      ]),
      face = unit(sub(look, headAt)),
      headTurn = slow(
        this.headTurn,
        times(
          facing(
            scale(unit([face[0], clamp(face[1], -0.55, 0.4), face[2]]), -1),
          ),
          about([0, 0, 1], 0.1 * Math.sin(time * 0.7) + jig * 0.12),
        ),
        ease(7, dt),
      )
    this.headTurn = headTurn
    bend(D.neck, [
      neck,
      add(neck, [0, 0.16, 0.1]),
      add(headAt, turn(headTurn, [0, -0.13, 0.1])),
      add(headAt, turn(headTurn, [0, -0.02, 0.03])),
    ])
    put(D.head, headAt, headTurn)
    const on = (p: Readonly<Vec3>): Vec3 => add(headAt, turn(headTurn, p))
    for (let i = 0; i < 2; i++) {
      const eye = this.eyes[i]!,
        side = i ? 1 : -1
      eye.wide = mix(0.62, 0.98, n)
      eye.step(dt, i ? 0.5 : roll())
      const at = on([side * 0.165, 0.125, -0.055]),
        to = facing(sub(at, this.local(eye.at)))
      put(D.eye + i, at, to, 1 + n * 0.1)
      put(
        D.lid + i,
        at,
        times(to, about([1, 0, 0], mix(-1.25, 0.75, eye.lid))),
        1 + n * 0.1,
      )
      // Whiskers say it all.
      const droop = mix(0.05, -0.07, n),
        t = time * (3 + n * 6) + i * 2
      bend(D.whisker + i, [
        on([side * 0.018, -0.018, -0.165]),
        on([side * 0.07, 0.015, -0.2]),
        on([side * 0.12, droop * 0.4 + 0.012 * Math.sin(t), -0.19]),
        on([side * 0.175, droop + 0.02 * Math.sin(t - 1), -0.16]),
      ])
    }
    this.jaw.step(dt, this.talk)
    this.smiling += (this.smile - this.smiling) * ease(8, dt)
    put(D.mouth, on([0, -0.046, -0.145]), times(headTurn, euler(0.25, 0)), [
      0.026 + 0.018 * Math.max(0, this.smiling),
      0.007 + 0.034 * clamp(Math.max(this.jaw.x, this.puff * 0.55)),
      0.03,
    ])
    this.noseAt = on([0, 0.012, -0.185])
    const h = this.honk.step(dt, 1)
    put(D.honker, this.noseAt, headTurn, [
      1 + (1 - h) * 0.4,
      h,
      1 + (1 - h) * 0.6,
    ])
    for (let i = 0; i < 2; i++) {
      const arm = this.arms[i]!,
        told = this.play[i],
        side = i ? 1 : -1
      arm.root = up(D_SHOULDER[i]!)
      // At rest he wrings them.
      const wring: Vec3 = [
          side * (0.055 + 0.03 * Math.sin(time * (2 + n * 4))),
          1.34 + 0.02 * Math.sin(time * (3 + n * 4) + i * 3),
          -0.3,
        ],
        rest = add(n > 0.4 ? wring : REST[i]!, sway)
      arm.step(dt, told ? this.local(told.at) : rest)
      bend(D.arm + i, arm.points())
      const palm = told?.palm
        ? unit(sub(this.local(told.palm), arm.tip.x))
        : ([-side * 0.9, 0.1, -0.2] as Vec3)
      const q = slow(
        this.palms[i]!,
        facing(scale(palm, -1), told?.up ?? [0, 1, 0]),
        ease(12, dt),
      )
      this.palms[i] = q
      put(D.hand + i, arm.tip.x, q)
    }
    this.keyArm.root = up(KEY_ROOT)
    this.keyArm.step(
      dt,
      this.keyTo
        ? this.local(this.keyTo)
        : add(KEY_REST, add(sway, [0, 0.02 * Math.sin(time * 1.9), 0])),
    )
    bend(D.keyArm, this.keyArm.points())
    const aim = this.keyTo
      ? unit(sub(this.keyArm.tip.x, this.keyArm.root))
      : ([0.25, 0.2, -1] as Vec3)
    put(
      D.key,
      this.keyArm.tip.x,
      times(facing(scale(aim, -1)), about([0, 0, 1], this.keyTurn)),
    )
    RIBS.forEach((rib, i) => {
      const k = this.ribs[i]!.step(dt, 0)
      this.ribGlow[i] = Math.max(0, this.ribGlow[i]! - dt * 1.6)
      put(D.rib + i, add(up(rib), [0, k * 0.4, k * 0.5]), tilt)
      s.tint(D.rib + i, [1, 1, 1], this.ribGlow[i]!)
    })
    const b = this.belly.step(
        dt,
        this.swell * (1 + 0.04 * Math.sin(time * 2.4)),
      ),
      pouch = up(POUCH)
    put(D.pouch, pouch, tilt, b).tint(
      D.pouch,
      [1, mix(1, 0.8, this.ripe), mix(1, 0.7, this.ripe)],
      this.holding * (0.1 + 0.12 * Math.sin(time * mix(2.5, 7, this.ripe))),
    )
    if (this.holding > 0.01)
      put(
        D.yolk,
        add(pouch, [
          0.01 * Math.sin(time * 5),
          0.01 * Math.sin(time * 3.1),
          -0.105 * b,
        ]),
        tilt,
        this.holding * mix(0.9, 1.06, this.ripe),
      )
    else s.hide(D.yolk)
    for (let i = 0; i < 8; i++) {
      const open = this.fingers[i]!.step(dt, i < this.loose ? 1 : 0),
        side = i % 2 ? 1 : -1,
        row = Math.floor(i / 2),
        at = add(
          up([side * 0.16, 1.075 - row * 0.055, -0.175 - 0.02 * (row % 3)]),
          [0, 0, -0.03 * (b - 1)],
        )
      put(
        D.finger + i,
        at,
        times(
          tilt,
          times(
            about([0, 0, 1], side * (1.45 + (row - 1.5) * 0.06)),
            times(
              about([0, 1, 0], 0),
              about([1, 0, 0], open * 1.9 + 0.05 * Math.sin(time * 4 + i)),
            ),
          ),
        ),
      )
    }
  }
  private headTurn: Quat = [0, 0, 0, 1]
  private readonly palms: Quat[] = [
    [0, 0, 0, 1],
    [0, 0, 0, 1],
  ]
}
const slow = (a: Quat, b: Quat, k: number): Quat => {
  const c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1,
    r = a.map((x, i) => x + (b[i]! * c - x) * k) as Quat,
    l = Math.hypot(...r) || 1
  return r.map((x) => x / l) as Quat
}
export { between }
