// How somebody made of hoses moves: things that follow a little late, overshoot and settle.
import { add, clamp, dist, ease, len, mix3, scale, sub, unit } from './math'
import type { Vec3 } from './math'

/** A number, or three, on a spring. */
export class Spring {
  v = 0
  x: number
  to: number
  readonly stiff: number
  readonly damp: number
  constructor(x = 0, stiff = 120, damp = 12) {
    this.x = x
    this.to = x
    this.stiff = stiff
    this.damp = damp
  }
  step(dt: number, to = this.to) {
    this.to = to
    const n = Math.max(1, Math.ceil(dt / 0.012)),
      h = dt / n
    for (let i = 0; i < n; i++) {
      this.v += ((to - this.x) * this.stiff - this.v * this.damp) * h
      this.x += this.v * h
    }
    return this.x
  }
  kick(v: number) {
    this.v += v
  }
}
export class Spring3 {
  v: Vec3 = [0, 0, 0]
  x: Vec3
  readonly stiff: number
  readonly damp: number
  constructor(x: Vec3 = [0, 0, 0], stiff = 120, damp = 12) {
    this.x = [...x]
    this.stiff = stiff
    this.damp = damp
  }
  step(dt: number, to: Readonly<Vec3>) {
    const n = Math.max(1, Math.ceil(dt / 0.012)),
      h = dt / n
    for (let k = 0; k < n; k++)
      for (let i = 0; i < 3; i++) {
        this.v[i] =
          this.v[i]! +
          ((to[i]! - this.x[i]!) * this.stiff - this.v[i]! * this.damp) * h
        this.x[i] = this.x[i]! + this.v[i]! * h
      }
    return this.x
  }
  kick(v: Readonly<Vec3>) {
    this.v = add(this.v, v)
  }
}
/** An arm without a bone in it: it leaves the shoulder one way and arrives another. */
export class Arm {
  readonly tip: Spring3
  goal: Vec3
  /** Which way it bulges, and how much. */
  readonly out: Vec3
  readonly reach: number
  root: Vec3
  constructor(root: Vec3, rest: Vec3, out: Vec3, reach: number, stiff = 70) {
    this.root = root
    this.goal = [...rest]
    this.tip = new Spring3(rest, stiff, 11)
    this.out = out
    this.reach = reach
  }
  step(dt: number, goal = this.goal) {
    this.goal = goal
    const off = sub(goal, this.root),
      l = len(off)
    this.tip.step(
      dt,
      l > this.reach ? add(this.root, scale(off, this.reach / l)) : goal,
    )
  }
  points(): [Vec3, Vec3, Vec3, Vec3] {
    const a = this.root,
      d = this.tip.x,
      l = dist(a, d),
      slack = Math.max(0.08, this.reach * 1.15 - l),
      v = this.tip.v
    const p1 = add(
        a,
        add(scale(this.out, 0.16 + slack * 0.42), scale(v, -0.01)),
      ),
      p2 = add(
        mix3(d, a, 0.24),
        add(
          scale(this.out, slack * 0.55),
          add([0, -slack * 0.45, 0], scale(v, -0.03)),
        ),
      )
    return [a, p1, p2, [...d]]
  }
}
/** Eyes that look at things, one jump at a time, and shut now and then. */
export class Gaze {
  at: Vec3
  private to: Vec3
  private hold = 0
  private blinking = 0
  private next: number
  /** 0 shut, 1 as wide as they go; about 0.72 is at ease. */
  wide = 0.72
  private lidNow = 0.72
  constructor(at: Vec3, seed: number) {
    this.at = [...at]
    this.to = [...at]
    this.next = 1 + (seed % 3)
  }
  look(at: Readonly<Vec3>, hold = 0.4) {
    if (dist(at, this.to) > 0.03) {
      this.to = [...at]
      this.hold = hold
    }
  }
  step(dt: number, roll: number) {
    this.hold -= dt
    this.at = mix3(this.at, this.to, ease(16, dt))
    this.next -= dt
    if (this.next < 0) {
      this.blinking = 0.16
      this.next = 1.6 + roll * 4
    }
    this.blinking = Math.max(0, this.blinking - dt)
    this.lidNow +=
      ((this.blinking > 0.03 ? 0 : this.wide) - this.lidNow) * ease(38, dt)
  }
  get lid() {
    return clamp(this.lidNow)
  }
}
export const toward = (
  from: Readonly<Vec3>,
  to: Readonly<Vec3>,
  far: number,
): Vec3 => add(from, scale(unit(sub(to, from)), far))
