// Sully, who is only ever a voice. In the dark he wants one thing, which is
// for Herman to be quiet, and the music wants the opposite. He is written to
// be funny because he was, and to be missed because he is. Pure: it decides
// what is said and when; something else gives it a voice.

import { mark } from './landmarks'

export type FriendLine = {
  id: string
  text: string
  /** 1 is a whisper, 0 is out loud. */
  hush: number
  /** How loud, and how fast he talks. */
  level: number
  speed: number
}

const line = (
  id: string,
  text: string,
  hush: number,
  level = 0.7,
  speed = 1,
): FriendLine => ({ id, text, hush, level, speed })

/** Before the first note. */
export const WARNING: readonly FriendLine[] = [
  line('warn-1', 'Herman. Herman! Get down.', 1, 0.75, 1),
  line(
    'warn-2',
    "Charlie's out there. Right in that treeline. Not a sound, okay?",
    1,
    0.75,
    1,
  ),
]

/** One for each time he does it anyway, in rising order. */
export const PROTESTS: readonly FriendLine[] = [
  line('ting-1', 'What was that?', 1, 0.75),
  line('ting-2', 'Herman. Was that you?', 1, 0.75),
  line('ting-3', 'Is that a triangle?', 1, 0.8),
  line('ting-4', 'Why do you have a triangle?', 0.95, 0.8),
  line('ting-5', 'Put the triangle down, Herman.', 0.9, 0.82),
  line('ting-6', 'You did it again!', 0.85, 0.84, 1.05),
  line('ting-7', 'What part of not a sound was unclear?', 0.8, 0.86, 1.15),
  line('ting-8', 'Stop. Tinging.', 0.7, 0.88),
  line('ting-9', 'Why is it getting faster?', 0.6, 0.9, 1.1),
  line('ting-10', "What do you mean, it's on the beat?", 0.5, 0.92, 1.15),
  line('ting-11', "I don't care what the conductor wants!", 0.35, 0.95, 1.15),
  line('ting-12', 'Okay, that one was lovely. Stop it!', 0.25, 0.97, 1.1),
  line('ting-13', 'Herman, I am begging you!', 0.12, 1, 1.1),
]

/** For anyone who does as he says and lets the notes go by. */
export const THANKS: readonly FriendLine[] = [
  line('hush-1', 'Good. Nice and quiet.', 1, 0.7),
  line('hush-2', 'Thank you, Herman.', 1, 0.7),
  line('hush-3', 'See? Was that so hard?', 1, 0.72),
  line('hush-4', 'Beautiful. Not one sound.', 1, 0.7),
]

export const FOUND: FriendLine = line(
  'found',
  'Herman! Great. Now they know. Run!',
  0,
  1.1,
  1.15,
)
/** If he never played a note, the triangle does it by itself. */
export const SLIPPED: FriendLine = line(
  'slipped',
  "It wasn't you. I know it wasn't you. Run!",
  0,
  1.1,
  1.15,
)

/** Later, when he needs a friend more than he needs telling. */
export const CUES: Record<
  string,
  readonly { beat: number; line: FriendLine }[]
> = {
  marsh: [
    {
      beat: mark('marsh', 'theme-1', 0, -2),
      line: line('marsh-1', 'Breathe, Herman. Slow.', 1, 0.75, 0.9),
    },
    {
      beat: mark('marsh', 'theme-1', 2, 1),
      line: line('marsh-2', 'Light coming. Go under. Triangle stays up.', 1),
    },
    {
      beat: mark('marsh', 'climb-1', 0, 2),
      line: line(
        'marsh-3',
        "Keep it out of the water. If it rusts, I'll never hear the end of it.",
        0.9,
        0.75,
        1.1,
      ),
    },
    {
      beat: mark('marsh', 'still', 0, 3),
      line: line('marsh-4', 'Still with me? Good.', 1, 0.75, 0.95),
    },
  ],
  village: [
    {
      beat: mark('village', 'wrath-1', -1, 1),
      line: line(
        'village-1',
        'Everybody got out, Herman. Keep moving.',
        0.1,
        1,
        1.1,
      ),
    },
    {
      beat: mark('village', 'hammer-2', 0, -2),
      line: line('village-2', "Don't look back. Just play.", 0.1, 1, 1.05),
    },
  ],
  perimeter: [
    {
      beat: mark('perimeter', 'gallop', 0, 1),
      line: line('dark-1', 'Can you see anybody?', 0.9, 0.8),
    },
    {
      beat: mark('perimeter', 'ride-2', 0, -2),
      line: line('dark-2', "I can't see anybody!", 0.2, 1, 1.05),
    },
    {
      beat: mark('perimeter', 'stop', 0, 2),
      line: line(
        'dark-3',
        "Hold it. Hold it. There's nobody out there, Herman.",
        0.5,
        0.85,
        0.9,
      ),
    },
  ],
  finale: [
    {
      beat: mark('finale', 'bells-1', 0, -1),
      line: line(
        'end-1',
        "That's only the music, Herman. It's only the cannon in the music.",
        0.1,
        1,
        1.05,
      ),
    },
    {
      beat: mark('finale', 'charge-1', 0, -1),
      line: line('end-2', "You don't have to be quiet any more.", 0, 1, 0.95),
    },
    {
      beat: mark('finale', 'charge-3', 3, 2),
      line: line('end-3', 'Loud as you want!', 0, 1.1, 1.05),
    },
    {
      beat: mark('finale', 'silence', 0, 3),
      line: line('end-4', 'Go on. One more.', 0.9, 0.8, 0.9),
    },
  ],
}

/** Every line, soonest needed first. */
export const ALL_LINES: readonly FriendLine[] = [
  ...WARNING,
  ...PROTESTS,
  FOUND,
  THANKS[0]!,
  SLIPPED,
  ...Object.values(CUES).flatMap((cues) => cues.map((c) => c.line)),
  ...THANKS.slice(1),
]

/** About how long a line takes, for captions when nothing can say it aloud. */
export const spokenSeconds = (text: string, speed = 1) =>
  Math.max(1.1, (0.35 + text.length * 0.058) / speed)

/**
 * Listens in the dark. Call struck() and missed() as they happen and poll
 * next(); it never talks over itself, and it never runs out of patience early.
 */
export class Protest {
  strikes = 0
  private said = 0
  private thanked = 0
  private warned = 0
  private waiting: 'none' | 'ting' | 'quiet' = 'none'
  private freeAt = 0

  struck() {
    this.strikes++
    this.waiting = 'ting'
  }
  missed() {
    if (this.waiting === 'none') this.waiting = 'quiet'
  }
  /** The line to say now, if he has one. `length` tells how long it will take. */
  next(at: number, length: (line: FriendLine) => number): FriendLine | null {
    if (at < this.freeAt) return null
    let say: FriendLine | null = null
    if (this.warned < WARNING.length) say = WARNING[this.warned++]!
    else if (this.waiting === 'ting') {
      this.waiting = 'none'
      if (this.said < PROTESTS.length) say = PROTESTS[this.said++]!
    } else if (this.waiting === 'quiet') {
      this.waiting = 'none'
      if (this.thanked < THANKS.length) say = THANKS[this.thanked++]!
    }
    if (say) this.freeAt = at + length(say) + 0.25
    return say
  }
  /** The moment the whole treeline looks round. */
  found(): FriendLine {
    return this.strikes ? FOUND : SLIPPED
  }
}
