// Moobleth acting: what she is told to feel, look at and reach for, turned into the places
// of her forty-four parts.
import { Arm, Gaze, Spring, Spring3 } from './acting'
import { M, MOUTH, SHOULDERS, STALKS } from './mother'
import { BLOOM, DRUM, HATCH, HATCH_R, LANTERN, LOBE, LOBE_ROOT } from './places'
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
  mix,
  mix3,
  scale,
  still,
  sub,
  times,
  turn,
  unit,
} from './math'
import type { Quat, Vec3 } from './math'

const REST: readonly Vec3[] = [
  [-0.74, 0.92, 1.02],
  [0.74, 0.92, 1.02],
  [-0.5, 0.72, 0.98],
  [0.52, 0.7, 0.98],
]
export type ArmPlay = {
  at: Vec3
  /** Where the palm faces. */ palm?: Vec3
  up?: Vec3
} | null
export class Moobleth {
  readonly sheet = new Sheet('mother', stock('mother'))
  readonly shake: Shake = [0, 0, 0, 0]
  readonly arms = SHOULDERS.map(
    (s, i) =>
      new Arm(
        [...s],
        [...REST[i]!],
        i % 2 ? [0.9, 0.1, -0.4] : [-0.9, 0.1, -0.4],
        i < 2 ? 1.05 : 0.86,
      ),
  )
  readonly eyes = STALKS.map((s, i) => new Gaze([0, 1.5, -0.4], i * 1.7))
  /** What her arms have been told to do, over their rest. */
  readonly play: ArmPlay[] = [null, null, null, null]
  smile = 0.5
  talk = 0
  private smiling = 0.5
  readonly jaw = new Spring(0.05, 160, 14)
  readonly wobble = new Spring3([0, 0, 0], 210, 6.5)
  // The works.
  hatch = 0
  private readonly shutter = new Spring(0, 190, 13)
  /** Held open by lobes of horn. */ pried = 0
  readonly lobe = new Spring3(LOBE, 90, 5)
  lobeHeld: Vec3 | null = null
  lobeBig = 1
  drumOut = 0
  private readonly drum = new Spring(0, 170, 10)
  gland: Vec3 | null = null
  private readonly knob = new Spring3(
    [DRUM[0], DRUM[1], DRUM[2] - 0.05],
    150,
    11,
  )
  lantern = 0
  lanternBig = 1
  private readonly lampSize = new Spring(1, 140, 7)
  bloom = 0
  private readonly petals = new Spring(0, 90, 9)
  lockTurn = 0
  lockGone = 0
  goo = 1
  gooTone: Vec3 = [1, 1, 1]
  /** The whole of her lit from inside, for the end of it. */
  aglow = 0
  hue = 0
  private headTilt = 0
  tilt = 0
  private readonly bob = new Spring(0, 120, 9)
  private readonly turns: Quat[] = [still, still, still, still].map(
    (q) => [...q] as Quat,
  )
  time = 0
  /** How full she is, and how far that opens her mouth. */ lung = 0
  puff = 0
  private filled = 0
  /** Something in there that is not breath. */ stuffed = 0
  laugh(much = 1) {
    this.bob.kick(1.2 * much)
    this.wobble.kick([0, 1.3 * much, 0])
  }
  hit(push: Readonly<Vec3>) {
    this.wobble.kick(scale(push, 2.2))
  }
  /** Where her hand is, for something to hang from. */
  hand(i: number): Vec3 {
    return this.arms[i]!.tip.x
  }
  update(dt: number, roll: () => number) {
    this.time += dt
    const { sheet: s, time } = this
    this.wobble.step(dt, [0, 0, 0])
    this.shake[0] = clamp(this.wobble.x[0], -0.09, 0.09)
    this.shake[1] = clamp(this.wobble.x[1], -0.09, 0.09)
    this.shake[2] = clamp(this.wobble.x[2], -0.09, 0.09)
    this.filled += (this.lung - this.filled) * ease(16, dt) // Full is how they are modelled, so that nobody's hand is swallowed by a deep breath.
    this.shake[3] = 0.045 * (this.filled - 1) + 0.05 * this.stuffed
    this.headTilt += (this.tilt - this.headTilt) * ease(6, dt)
    this.bob.step(dt, 0)
    const pivot: Vec3 = [0, 1.7, 1.46],
      headTurn = euler(
        0.03 * Math.sin(time * 0.8),
        0.05 * Math.sin(time * 0.53),
        this.headTilt + 0.02 * Math.sin(time * 0.9),
      ),
      lift = this.bob.x * 0.09 + 0.05 * this.filled
    const onHead = (p: Readonly<Vec3>): Vec3 =>
      add([pivot[0], pivot[1] + lift, pivot[2]], turn(headTurn, sub(p, pivot)))
    s.put(M.body, [0, 0, 0]).put(M.head, onHead([0, 0, 0]), headTurn)
    s.tint(
      M.body,
      this.aglow > 0
        ? mix3(
            [1, 1, 1],
            [
              1 + 0.3 * Math.sin(this.hue),
              1 + 0.3 * Math.sin(this.hue + 2.1),
              1 + 0.3 * Math.sin(this.hue + 4.2),
            ],
            this.aglow,
          )
        : [1, 1, 1],
      this.aglow * (0.22 + 0.12 * Math.sin(time * 5)),
    )
    // Eyes on stalks: each leans toward what it looks at.
    for (let i = 0; i < 3; i++) {
      const eye = this.eyes[i]!,
        root = onHead(STALKS[i]!)
      eye.step(dt, roll())
      const home = add(
          root,
          turn(headTurn, [
            (i - 1) * 0.1 + 0.015 * Math.sin(time * 1.1 + i * 2),
            (i === 1 ? 0.25 : 0.19) + 0.012 * Math.sin(time * 1.4 + i),
            -0.05,
          ]),
        ),
        lean = unit(sub(eye.at, home)),
        at = add(home, scale(lean, 0.055)),
        look = facing(sub(at, eye.at))
      s.bend(M.stalk + i, [
        root,
        add(root, turn(headTurn, [(i - 1) * 0.03, 0.1, 0.02])),
        add(at, [-lean[0] * 0.09, -0.08, -lean[2] * 0.09]),
        at,
      ])
      s.put(M.eye + i, at, look)
      // The lid comes over from above: at rest it covers the top third.
      s.put(
        M.lid + i,
        at,
        times(look, about([1, 0, 0], mix(-1.25, 0.75, eye.lid))),
      )
    }
    // A mouth is two lips and what is between them.
    this.smiling += (this.smile - this.smiling) * ease(9, dt)
    this.jaw.step(dt, Math.max(0.04, this.talk))
    const open = clamp(Math.max(this.jaw.x, this.puff * 0.5), 0, 1.2),
      w =
        0.135 +
        0.03 * Math.max(0, this.smiling) -
        0.035 * open * (1 - Math.max(0, this.smiling)),
      corner = 0.045 * this.smiling,
      z = MOUTH[2]
    const lip = (dy: number, out: number): [Vec3, Vec3, Vec3, Vec3] =>
      [
        [-w, MOUTH[1] + corner, z + 0.075],
        [-w * 0.5, MOUTH[1] + dy - corner * 0.5, z - out],
        [w * 0.5, MOUTH[1] + dy - corner * 0.5, z - out],
        [w, MOUTH[1] + corner, z + 0.075],
      ].map((p) => onHead(p as Vec3)) as [Vec3, Vec3, Vec3, Vec3]
    s.bend(M.lipTop, lip(0.022 + open * 0.035, 0.03))
    s.bend(M.lipLow, lip(-0.022 - open * 0.17, 0.02))
    s.put(
      M.mouth,
      onHead([0, MOUTH[1] - open * 0.062 + corner * 0.1, z + 0.012]),
      headTurn,
      [w * 0.82, 0.012 + open * 0.082, 0.12],
    )
    s.put(
      M.tongue,
      onHead([
        0.012 * Math.sin(time * 9),
        MOUTH[1] - 0.012 - open * 0.1,
        z - 0.002,
      ]),
      times(headTurn, euler(-0.25 * open, 0)),
      open > 0.12 ? 1 : 0.01,
    )
    // Arms.
    for (let i = 0; i < 4; i++) {
      const arm = this.arms[i]!,
        told = this.play[i],
        side = i % 2 ? 1 : -1
      arm.step(
        dt,
        told
          ? told.at
          : add(REST[i]!, [
              0.012 * Math.sin(time * 0.9 + i),
              0.016 * Math.sin(time * 1.3 + i * 2),
              0,
            ]),
      )
      s.bend(M.arm + i, arm.points())
      // Palm out: the mitten's own palm is toward -z, its fingers up.
      const palm = told?.palm
          ? unit(sub(told.palm, arm.tip.x))
          : ([-side * 0.5, -0.75, -0.45] as Vec3),
        up =
          told?.up ??
          (told ? ([0, 1, 0] as Vec3) : ([-side * 0.45, -0.2, -0.9] as Vec3)),
        want = facing(scale(palm, -1), up),
        k = ease(12, dt),
        q = this.turns[i]!
      for (
        let n = 0,
          c =
            q[0] * want[0] + q[1] * want[1] + q[2] * want[2] + q[3] * want[3] <
            0
              ? -1
              : 1;
        n < 4;
        n++
      )
        q[n] = q[n]! + (want[n]! * c - q[n]!) * k
      const l = Math.hypot(...q) || 1
      for (let n = 0; n < 4; n++) q[n] = q[n]! / l
      s.put(M.hand + i, arm.tip.x, q)
    }
    // The shutter: six petals swing out about the rim.
    const o = this.shutter.step(dt, Math.max(this.hatch, this.pried)),
      spread = clamp(o, -0.06, 1.15)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2,
        wide = HATCH_R + 0.012 + 0.022 * spread,
        rim: Vec3 = [
          Math.sin(a) * wide,
          Math.cos(a) * wide,
          0.012 - 0.03 * spread,
        ]
      s.put(
        M.petal + i,
        add(HATCH, rim),
        times(
          about([0, 0, 1], -a),
          times(
            about([1, 0, 0], spread * 2.0),
            about([0, 0, 1], (1 - spread) * 0.42),
          ),
        ),
        [1, 1 - 0.3 * spread, 1],
      )
    }
    s.put(
      M.goo,
      [
        HATCH[0],
        HATCH[1] - 0.004 * Math.sin(time * 2),
        HATCH[2] + 0.05 + (1 - this.goo) * 1.05,
      ],
      about([1, 0, 0], 0.04 * Math.sin(time * 1.9)),
      [1, 1, 1 + 0.4 * Math.sin(time * 2.3)],
    ).tint(M.goo, this.gooTone, 0.1 + 0.08 * Math.sin(time * 3.1))
    if (this.goo <= 0.02) s.hide(M.goo)
    // What dangles.
    const lobe = this.lobe.step(dt, this.lobeHeld ?? LOBE)
    s.bend(M.lobeCord, [
      LOBE_ROOT,
      add(LOBE_ROOT, [0.01, -0.02, -0.09]),
      add(lobe, [0, 0.1, -0.01]),
      add(lobe, [0, 0.05, 0]),
    ]).put(
      M.lobe,
      lobe,
      between([0, 1, 0], sub(add(LOBE_ROOT, [0, 0.1, -0.06]), lobe)),
      this.lobeBig * (1 + 0.03 * Math.sin(time * 2.2)),
    )
    // The drum, and the handle that lives behind it.
    const out = this.drum.step(dt, this.drumOut),
      away: Vec3 = unit([-0.42, 0.2, -0.9])
    s.put(
      M.drum,
      add(
        DRUM,
        add(
          scale(away, 0.012 + 0.02 * Math.max(0, -out)),
          scale([0.105, 0.03, -0.02], clamp(out)),
        ),
      ),
      times(facing(scale(away, -1)), about([0, 1, 0], -1.9 * clamp(out))),
    )
    const rest = add(DRUM, scale(away, -0.05 + 0.13 * clamp(out))),
      knob = this.knob.step(dt, this.gland ?? rest)
    s.bend(M.gland, [
      add(DRUM, scale(away, -0.06)),
      add(DRUM, scale(away, 0.05)),
      add(knob, [0, 0.01, 0.05]),
      knob,
    ]).put(
      M.glandKnob,
      knob,
      facing(unit(add(sub(add(DRUM, scale(away, -0.1)), knob), [0, 0, 1e-3]))),
      0.55 + 0.45 * clamp(out),
    )
    // The lamp.
    const lamp = this.lampSize.step(dt, this.lanternBig)
    s.put(
      M.lantern,
      add(LANTERN, [0, 0, -0.03 * (lamp - 1)]),
      still,
      lamp,
    ).tint(
      M.lantern,
      mix3([0.5, 0.55, 0.6], [1.15, 1.2, 0.9], this.lantern),
      this.lantern * (0.65 + 0.15 * Math.sin(time * 4)),
    )
    // The bloom.
    const b = this.petals.step(dt, this.bloom),
      tip = unit([-0.35, 0.75, -0.55]),
      stand = between([0, 1, 0], tip)
    s.put(M.bloomCup, BLOOM, stand)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      s.put(
        M.bloom + i,
        add(
          BLOOM,
          turn(stand, [Math.sin(a) * 0.05, 0.025, Math.cos(a) * 0.05]),
        ),
        times(
          stand,
          times(about([0, 1, 0], a), about([1, 0, 0], mix(-0.42, 0.85, b))),
        ),
        mix(1, 1.25, clamp(b)),
      )
    }
    s.put(
      M.lock,
      add(BLOOM, turn(stand, [0, 0.085, 0.098])),
      times(
        times(stand, about([0, 1, 0], Math.PI)),
        times(about([1, 0, 0], 0.42), about([0, 0, 1], this.lockTurn)),
      ),
      Math.max(0.001, 1 - this.lockGone),
    )
  }
}
