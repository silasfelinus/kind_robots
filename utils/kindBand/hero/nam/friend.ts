// Sully, who is only ever a voice. In the dark he wants one thing, which is
// for Herman to be quiet, and the music wants the opposite. He is written to
// be funny because he was, and to be missed because he is. Pure: it decides
// what is said; something else gives it a voice.
import { lineFor, spokenSeconds } from './line'
import type { FriendLine } from './line'
import type { Warning } from './stakes'
import { ANNOUNCER, HERMAN } from './words'

export { spokenSeconds }
export type { FriendLine }

const line = lineFor('sully', 0.75)

/** Before the first note, and on any night after the first. */
export const WARNING = {
  call: line('warn-1', 'Herman. Herman! Get down.', 1),
  rule: line(
    'warn-2',
    "Charlie's out there. Right in that treeline. Not a sound, okay?",
    1,
  ),
  again: line('warn-3', 'Same treeline. Same rule. Not a sound.', 1),
} as const

/** One for each time he does it anyway, in rising order. */
export const PROTESTS: readonly FriendLine[] = [
  line('ting-1', 'What was that?', 1, 0.75),
  line('ting-2', 'Herman. Was that you?', 1, 0.75),
  line('ting-3', 'Is that a triangle?', 1, 0.8),
  line('ting-4', 'Why do you have a triangle?', 0.95, 0.8),
  line('ting-14', 'Who issued you a triangle?', 0.95, 0.81),
  line('ting-5', 'Put the triangle down, Herman.', 0.9, 0.82),
  line('ting-6', 'You did it again!', 0.85, 0.84, 1.05),
  line('ting-15', 'There is a war on, Herman.', 0.85, 0.85),
  line('ting-7', 'What part of not a sound was unclear?', 0.8, 0.86, 1.15),
  line('ting-8', 'Stop. Tinging.', 0.7, 0.88),
  line(
    'ting-16',
    'Give me the stick. Give me the little stick.',
    0.65,
    0.89,
    1.1,
  ),
  line('ting-9', 'Why is it getting faster?', 0.6, 0.9, 1.1),
  line('ting-17', 'Why do I know this one?', 0.55, 0.91, 1.1),
  line('ting-10', "What do you mean, it's on the beat?", 0.5, 0.92, 1.15),
  line('ting-11', "I don't care what the conductor wants!", 0.35, 0.95, 1.15),
  line('ting-18', "There is no conductor! It's a jungle!", 0.3, 0.96, 1.15),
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

/** For playing it far too well: five in a row, then ten, then all of them. */
export const PRAISE: readonly FriendLine[] = [
  line(
    'fine-1',
    'That was perfect. I hate that it was perfect.',
    0.7,
    0.88,
    1.1,
  ),
  line('fine-2', 'You never rush. Why do you never rush?', 0.7, 0.88, 1.1),
  line('fine-3', "When we get home, I'm buying a ticket.", 0.7, 0.88),
]
/** For a ting that nobody wrote: the first, and the third. */
export const OFF_BEAT: readonly FriendLine[] = [
  line('off-1', "That one wasn't even on the beat!", 0.6, 0.9, 1.15),
  line('off-2', "If you're going to do it, do it right!", 0.6, 0.9, 1.15),
]

/** For too much noise that is not in the music. */
export const LOUD: readonly FriendLine[] = [
  line('loud-1', "Shh! That's too much.", 1, 0.85),
  line('loud-2', 'Only the ones in the music. Only those.', 0.9, 0.85),
  line('loud-3', 'They can hear us in Ohio, Herman.', 0.7, 0.9),
]
/** The last thing he says about it. */
export const LAST_WARNING: FriendLine = line(
  'loud-4',
  "One more like that and it's the whole treeline.",
  0.4,
  0.95,
  1.15,
)
/** For noise that was never Herman's: it is in the room the player sits in. */
export const ROOM: readonly FriendLine[] = [
  line('room-1', 'Who said that? Was that you?', 1, 0.85),
  line('room-2', 'Whoever that is, shh!', 0.9, 0.85),
  line(
    'room-3',
    'That was not a triangle. I know what a triangle sounds like now.',
    0.7,
    0.9,
    1.05,
  ),
]
/** For a room that has kept still a good while. */
export const STILL_ROOM: FriendLine = line(
  'room-4',
  "That's it. Not even a breath.",
  1,
  0.75,
  0.95,
)
/** Behind the curtain, when an act has broken off. */
export const FALLS = {
  heard: line(
    'fall-1',
    "They heard us. Everybody's fine. Go back, and quieter this time.",
    0.3,
    0.95,
  ),
  heardAgain: line(
    'fall-2',
    "And again. Everybody's still fine. Still quieter, please.",
    0.3,
    0.95,
  ),
  neverPlayed: line(
    'fall-3',
    'Not one sound. That was the best night of my life.',
    0.8,
    0.85,
    0.95,
  ),
  fromTheTop: line(
    'fall-4',
    "You're all right, Herman. Take it from the top.",
    0.2,
    0.95,
  ),
} as const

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
export const SULLY = {
  flee1: line('flee-1', "Don't stop now! They already know!", 0.1, 1.05, 1.15),
  flee2: line('flee-2', 'Why is there a faster part?', 0, 1.1, 1.15),
  flee3: line(
    'flee-3',
    'Is that the end? Tell me that is the end!',
    0,
    1.1,
    1.15,
  ),
  water1: line('water-1', 'In here. In the water. Up to your chin.', 0.9, 0.8),
  marsh1: line('marsh-1', 'Breathe, Herman. Slow.', 1, 0.75, 0.9),
  marsh2: line('marsh-2', 'Light coming. Go under. Triangle stays up.', 1, 0.7),
  marsh3: line(
    'marsh-3',
    "Keep it out of the water. If it rusts, I'll never hear the end of it.",
    0.9,
    0.75,
    1.1,
  ),
  marsh7: line(
    'marsh-7',
    'Nobody heard that but me. It was nice.',
    1,
    0.75,
    0.95,
  ),
  marsh8: line('marsh-8', 'Take your time. Swans do.', 1, 0.75, 0.95),
  marsh4: line('marsh-4', 'Still with me? Good.', 1, 0.75, 0.95),
  road1: line(
    'road-1',
    "There's a road. There's a light on the road.",
    0.8,
    0.8,
  ),
  village1: line(
    'village-1',
    'Everybody got out, Herman. Keep moving.',
    0.1,
    1,
    1.1,
  ),
  village5: line(
    'village-5',
    "You're all right. That one was far.",
    0.1,
    1,
    1.05,
  ),
  village6: line('village-6', "That's it. Louder than the fire.", 0.1, 1, 1.05),
  village2: line('village-2', "Don't look back. Just play.", 0.1, 1, 1.05),
  edge1: line('edge-1', "Stay close. I can't see my own hands.", 0.9, 0.8),
  dark1: line('dark-1', 'Can you see anybody?', 0.9, 0.8),
  dark2: line('dark-2', "I can't see anybody!", 0.2, 1, 1.05),
  dark6: line('dark-6', "It's all right. It's only loud.", 0.2, 1),
  dark3: line(
    'dark-3',
    "Hold it. Hold it. There's nobody out there, Herman.",
    0.5,
    0.85,
    0.9,
  ),
  answer1: line('answer-1', 'Listen. What do you hear?', 0.7, 0.85, 0.95),
  answer3: line('answer-3', 'There are no strings out here.', 0.6, 0.85, 0.95),
  answer5: line('answer-5', 'So where are you?', 0.5, 0.85, 0.95),
  answer7: line('answer-7', 'Then what are we whispering for?', 0, 1.05),
  end1: line(
    'end-1',
    "That's only the music, Herman. It's only the cannon in the music.",
    0.1,
    1,
    1.05,
  ),
  end2: line('end-2', "You don't have to be quiet any more.", 0, 1, 0.95),
  end7: line(
    'end-7',
    "That's my friend! That's my friend on the triangle!",
    0,
    1.1,
    1.1,
  ),
  end8: line(
    'end-8',
    "Never mind that one! There's another one coming!",
    0,
    1.1,
    1.1,
  ),
  end3: line('end-3', 'Loud as you want!', 0, 1.1, 1.05),
  end4: line('end-4', 'Go on. One more.', 0.9, 0.8, 0.9),
  home1: line('home-1', 'That was loud.', 0, 0.9),
  home1b: line('home-1b', 'You missed a few.', 0, 0.9),
  home1c: line('home-1c', 'That was quiet.', 0, 0.9),
  home1d: line('home-1d', 'Herman. They stood up.', 0, 0.9),
  home1e: line('home-1e', 'They asked for you again.', 0, 0.9),
  home3: line('home-3', "I did, didn't I.", 0, 0.9),
  home3d: line('home-3d', 'Nobody left.', 0, 0.9, 0.95),
  home3e: line('home-3e', 'I was wrong about the triangle.', 0, 0.9, 0.95),
  home5: line(
    'home-5',
    'I know. Good seat. You could really hear the triangle.',
    0,
    0.9,
  ),
  home7: line(
    'home-7',
    "It wasn't you. I told you so at the time.",
    0,
    0.9,
    0.95,
  ),
  home9: line(
    'home-9',
    'And you ran. And you learned the triangle. I call that a good life.',
    0,
    0.9,
  ),
  home11: line(
    'home-11',
    'Every one of them on the beat. It drove me up the wall.',
    0,
    0.9,
  ),
  home13: line('home-13', 'Go home, Herman. Leave the light on.', 0, 0.9, 0.95),
  home13b: line(
    'home-13b',
    'Come back and play it again, Herman. Leave the light on.',
    0,
    0.9,
    0.95,
  ),
  home14: line('home-14', 'Lovely.', 0.4, 0.85, 0.9),
} as const

/** All of Sully, soonest needed first. */
export const SULLY_LINES: readonly FriendLine[] = [
  ...Object.values(WARNING),
  ...PROTESTS,
  FOUND,
  THANKS[0]!,
  SLIPPED,
  ...PRAISE,
  ...OFF_BEAT,
  ...LOUD,
  LAST_WARNING,
  ...Object.values(FALLS),
  ...Object.values(SULLY),
  ...THANKS.slice(1),
  ...ROOM,
  STILL_ROOM,
]
/** Every line of the night. */
export const ALL_LINES: readonly FriendLine[] = [
  ...SULLY_LINES,
  ...Object.values(HERMAN),
  ...Object.values(ANNOUNCER),
]

/**
 * Listens in the dark. Tell it what Herman does as he does it, and ask it for
 * a line whenever Sully has breath for one; it never runs out of patience early.
 */
export class Protest {
  strikes = 0
  private inARow = 0
  private strays = 0
  private said = 0
  private thanked = 0
  private loud = 0
  private rooms = 0
  private praisedRoom = false
  /** Too much noise: this goes before anything else he has to say. */
  private warning: FriendLine | null = null
  private waiting: 'none' | 'ting' | 'quiet' = 'none'
  /** What he has to say about how it was played goes first. */
  private readonly remarks: FriendLine[] = []

  hit(perfect: boolean) {
    this.strikes++
    this.waiting = 'ting'
    this.inARow = perfect ? this.inARow + 1 : 0
    if (this.inARow === 5) this.remarks.push(PRAISE[0]!)
    if (this.inARow === 10) this.remarks.push(PRAISE[1]!)
  }
  stray() {
    this.strikes++
    this.strays++
    this.waiting = 'ting'
    this.inARow = 0
    if (this.strays === 1) this.remarks.push(OFF_BEAT[0]!)
    if (this.strays === 3) this.remarks.push(OFF_BEAT[1]!)
  }
  missed() {
    this.inARow = 0
    if (this.waiting === 'none') this.waiting = 'quiet'
  }
  /** It has got too loud. The last warning is always the same one. */
  warn(of: Warning) {
    this.warning =
      of === 'last'
        ? LAST_WARNING
        : of === 'room'
          ? (ROOM[this.rooms++] ?? LOUD[0]!)
          : LOUD[this.loud++ % LOUD.length]!
  }
  get warned(): boolean {
    return this.warning !== null
  }
  /** The room he is really in has not made a sound. */
  stillRoom() {
    if (this.praisedRoom) return
    this.praisedRoom = true
    this.remarks.push(STILL_ROOM)
  }
  /** What he would say now. It is not said until it is taken. */
  get next(): FriendLine | null {
    if (this.warning) return this.warning
    if (this.remarks.length) return this.remarks[0]!
    if (this.waiting === 'ting') return PROTESTS[this.said] ?? null
    if (this.waiting === 'quiet') {
      // "Not one sound" is only for a night that has kept to it.
      const last = this.thanked === THANKS.length - 1
      return last && (this.strikes || this.rooms)
        ? null
        : (THANKS[this.thanked] ?? null)
    }
    return null
  }
  take() {
    if (this.warning) this.warning = null
    else if (this.remarks.length) this.remarks.shift()
    else if (this.waiting === 'ting') this.said++
    else if (this.waiting === 'quiet') this.thanked++
    this.waiting = 'none'
  }
  /** The moment the whole treeline looks round. */
  found(): FriendLine {
    return this.strikes ? FOUND : SLIPPED
  }
}
