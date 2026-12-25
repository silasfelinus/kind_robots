// For whoever would rather not come along on a leap, a jetpack, a tongue or a
// tunnel. While their mutant goes where no legs would take it, the picture stays
// where it was and moves up to it in cuts, each behind a blink, with stillness in
// between: a stomach minds being moved, and not being somewhere else. Never more
// than three cuts a second, or the cure would flicker. Pure numbers.
import type { Vec3 } from '../rules/arena'
import type { Leaps } from './wizOptions'

/** Seconds between two cuts at the least, metres that are worth one, and metres off at the end that nobody notices. */
export const STEADY = { every: 0.36, worth: 0.8, near: 0.3 } as const
const apart = (a: Vec3, b: Vec3) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

/** How such a move is shown, from what somebody chose, whether they asked for less motion, and whether the picture is all they see. */
export const shownAs = (wish: Leaps, soft: boolean, headset: boolean): Leaps =>
  wish === 'edges' && soft && headset ? 'steps' : wish

export class Steady {
  private at: Vec3 | null = null
  private since = 0
  /** The picture is being held somewhere just now. */
  get holds() {
    return this.at !== null
  }
  /** Where the picture is for a body that is at `goal`, and whether it has just been put there. `walked` is what the wearer really walked meanwhile. */
  step(
    goal: Vec3,
    wild: boolean,
    seconds: number,
    walked: readonly [number, number] = [0, 0],
  ): { at: Vec3; cut: boolean } {
    if (!wild) {
      const was = this.at
      this.at = null
      return { at: goal, cut: !!was && apart(was, goal) > STEADY.near }
    }
    this.since += seconds
    if (!this.at) {
      this.at = [...goal]
      this.since = 0
      return { at: [...goal], cut: false }
    }
    this.at[0] += walked[0]
    this.at[2] += walked[1]
    if (this.since < STEADY.every || apart(this.at, goal) < STEADY.worth)
      return { at: [...this.at], cut: false }
    this.at = [...goal]
    this.since = 0
    return { at: [...goal], cut: true }
  }
  rest() {
    this.at = null
  }
}
