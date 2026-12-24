// Call and response. Hears what somebody plays, waits until they have finished, and gives it
// back in time: as it was, somewhere else, the wrong way round, or nearly right.
import type { Dice } from './dice'
import { MAJOR, inScale } from './theory'

export type Reply = {
  how: 'same' | 'above' | 'backwards' | 'nearly' | 'and more'
  notes: { note: number; /** Sixteenths after the first. */ steps: number }[]
}
export class Answer {
  private heard: { note: number; at: number }[] = []
  private readonly dice: Dice
  last: Reply | null = null
  constructor(dice: Dice) {
    this.dice = dice
  }
  hear(note: number, at: number) {
    this.heard.push({ note, at })
    if (this.heard.length > 8) this.heard.shift()
  }
  forget() {
    this.heard = []
  }
  /** Once they have been quiet for so long: what to say to that. `sixteenth` in seconds. */
  reply(
    now: number,
    sixteenth: number,
    wait = 0.9,
    scale: readonly number[] = MAJOR,
  ): Reply | null {
    const h = this.heard,
      end = h[h.length - 1]
    if (!end || now - end.at < wait) return null
    this.heard = []
    if (h.length < 2) return null
    const how = this.dice.pick([
        'same',
        'above',
        'above',
        'backwards',
        'nearly',
        'and more',
      ] as const),
      notes = h.map((n) => ({
        note: n.note,
        steps: Math.max(0, Math.round((n.at - h[0]!.at) / sixteenth / 2) * 2),
      }))
    for (let i = 1; i < notes.length; i++)
      notes[i]!.steps = Math.min(
        notes[i - 1]!.steps + 8,
        Math.max(notes[i - 1]!.steps + 2, notes[i]!.steps),
      )
    if (how === 'above')
      for (const n of notes) n.note = inScale(n.note + 4, scale)
    if (how === 'backwards') {
      const back = notes.map((n) => n.note).reverse()
      notes.forEach((n, i) => {
        n.note = back[i]!
      })
    }
    // It thought it had it.
    if (how === 'nearly')
      notes[notes.length - 1]!.note += this.dice.chance(0.5) ? 1 : -1
    if (how === 'and more') {
      const l = notes[notes.length - 1]!
      notes.push(
        { note: inScale(l.note + 2, scale), steps: l.steps + 2 },
        { note: l.note, steps: l.steps + 4 },
      )
    }
    return (this.last = { how, notes })
  }
}
