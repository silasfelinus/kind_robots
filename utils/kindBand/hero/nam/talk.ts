// One voice at a time. Lines are handed in as the night calls for them; each
// waits for the one before it, and one that has waited too long is let go.
import type { FriendLine, Speaker } from './line'

export type Caption = {
  who: Speaker
  text: string
  age: number
  loud: boolean
}

/** Quiet between two lines, and how late one may start and still make sense. */
const BREATH = 0.25
const TOO_LATE = 2
const THOUGHT_SECONDS = 4.2
/** He only thinks, until the fifth interlude. From there on he says it. */
const ALOUD = /^(answer|end|home)-/

export class Talk {
  /** What is being said aloud, and what is only thought. */
  caption: Caption | null = null
  thought: Caption | null = null
  private readonly voice: (line: FriendLine) => number
  private queue: { line: FriendLine; since: number; keep: boolean }[] = []
  private now = 0
  private endsAt = 0
  private captionEnds = 0

  constructor(voice: (line: FriendLine) => number) {
    this.voice = voice
  }

  /** Seconds since the last line ended; less than 0 while one is being said. */
  get quietFor(): number {
    return this.now - this.endsAt
  }
  get free(): boolean {
    return !this.queue.length && this.quietFor >= BREATH
  }
  /** `keep` is for a line the story cannot do without. */
  tell(line: FriendLine, keep = false) {
    this.queue.push({ line, since: this.now, keep })
  }
  tick(delta: number) {
    this.now += delta
    for (const said of [this.caption, this.thought]) if (said) said.age += delta
    if (this.now > this.captionEnds) this.caption = null
    if (this.thought && this.thought.age > THOUGHT_SECONDS) this.thought = null
    this.queue = this.queue.filter(
      ({ since, keep }) => keep || this.now - since <= TOO_LATE,
    )
    if (this.queue.length && this.quietFor >= BREATH)
      this.say(this.queue.shift()!.line)
  }
  clear() {
    this.queue = []
    this.caption = null
    this.thought = null
    this.endsAt = this.now
  }
  private say(line: FriendLine) {
    const { who, text, hush, id } = line
    this.endsAt = this.now + this.voice(line)
    const said = { who, text, age: 0, loud: hush < 0.5 }
    if (who === 'herman' && !ALOUD.test(id)) {
      this.thought = said
      this.caption = null
      return
    }
    this.thought = null
    this.caption = said
    this.captionEnds = this.endsAt + 0.5
  }
}
