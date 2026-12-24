// The first lesson, for somebody who has never held a Gel Blaster: walk, shoot,
// climb, go down a drain, go down altogether, grow something, use it, and start
// over. One line at a time, and the next one comes when they have done it, never
// because time has passed. Which button that is, the client knows: `jump`, `rack`
// and `reset` stand in the lines between brackets.
import type { Vec3 } from './arena'
import type { Lab } from './lab'
import type { WizEvent } from './match'
import { offerFor } from './mutations'
import { dice } from './random'

type Step = {
  id: string
  line: string
  /** Somewhere to go, with a light on it. */
  goal?: Vec3
  begins?(lab: Lab, lesson: Lesson): void
  done(lab: Lab, events: readonly WizEvent[], lesson: Lesson): boolean
}
const near = (lab: Lab, [x, , z]: Vec3, far: number) =>
  lab.me.alive && Math.hypot(lab.me.at[0] - x, lab.me.at[2] - z) < far
const splatted = (lab: Lab, events: readonly WizEvent[]) =>
  events.some(
    (e) => e.type === 'fall' && e.by === lab.me.id && e.who !== lab.me.id,
  )
export const STEPS: readonly Step[] = [
  {
    id: 'walk',
    line: 'Walk into the light.',
    goal: [0, 0, -4],
    begins: (lab) => lab.set('still', false),
    done: (lab) => near(lab, [0, 0, -4], 1.3),
  },
  { id: 'shoot', line: 'Shoot a dummy until it splats.', done: splatted },
  {
    id: 'climb',
    line: 'Up on the orange crates: [jump].',
    goal: [-11, 1, 5],
    done: (lab) =>
      near(lab, [-11, 1, 5], 2.6) && lab.me.grounded && lab.me.at[1] > 0.9,
  },
  {
    id: 'drain',
    line: 'Now down the drain on the left. It comes out on the right.',
    goal: [-17.6, 0, -1],
    done: (lab, events) =>
      events.some((e) => e.type === 'drain' && e.who === lab.me.id),
  },
  {
    id: 'fall',
    line: 'They shoot back now. Let them get you: going down is how you grow.',
    begins: (lab) => lab.set('shooting', false),
    done: (lab, events) =>
      events.some((e) => e.type === 'fall' && e.who === lab.me.id),
  },
  {
    id: 'grow',
    line: 'Take one of these three. In a match, everybody but the winner does.',
    begins: (lab, lesson) => {
      lab.set('moving', false)
      lesson.offer = offerFor(lab.taken, dice(lab.match.state.tick))
    },
    done: (_, __, lesson) => !lesson.offer.length,
  },
  {
    id: 'use',
    line: 'They pile up, and they mix. Splat one with what you have now.',
    done: splatted,
  },
  {
    id: 'reset',
    line: 'The room as it was: [reset].',
    done: (_, __, lesson) => lesson.resets > 0,
  },
]
export class Lesson {
  at = 0
  /** The three to choose from, while there are any. */
  offer: string[] = []
  resets = 0
  /** Over: everything has been done once. */
  over = false
  constructor(lab: Lab) {
    STEPS[0]!.begins?.(lab, this)
  }
  get step(): Step | null {
    return this.over ? null : STEPS[this.at]!
  }
  see(lab: Lab, events: readonly WizEvent[]) {
    const { step } = this
    if (!step?.done(lab, events, this)) return
    this.at++
    this.resets = 0
    if (this.at >= STEPS.length) {
      this.over = true
      return
    }
    STEPS[this.at]!.begins?.(lab, this)
  }
  /** One of the three. */
  take(lab: Lab, choice: number) {
    const id = this.offer[choice]
    if (!id) return false
    this.offer = []
    lab.grow(id)
    return true
  }
}
