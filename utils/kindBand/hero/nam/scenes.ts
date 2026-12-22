// The parts of the night between the music: backstage before it, the five ways
// from one place to the next, the bow, and one light left on. Each is a short
// score of its own in seconds; show.ts plays them. None needs a recording.
import type { SongEvent } from '../notation'
import { SULLY, WARNING } from './friend'
import type { HallCues } from './hall'
import type { NamAct } from './landmarks'
import type { FriendLine } from './line'
import type { NamPlace } from './night'
import type { Air, NamSynth } from './sound'
import { ANNOUNCER, HERMAN } from './words'

export type SceneId =
  | 'backstage'
  | 'lights'
  | 'water'
  | 'road'
  | 'edge'
  | 'listen'
  | 'bow'
  | 'home'
  /** The announcer, when one act is played by itself. */
  | 'programme'

/** The one small light there is when the rest are down. */
export type Lamp = 'standby' | 'exit' | 'moon' | 'road' | 'bulb'

/** What the evening has been like so far. */
export type SoFar = {
  /** He has been through this scene on another night. */
  heard: boolean
  /** He struck the triangle himself, even once. */
  played: boolean
  /** More than half of it went by unplayed. */
  missedMost: boolean
  act: NamAct
  /** Where that act begins. */
  place: NamPlace
}

export type SceneLine = {
  line: FriendLine
  /** Not before this second, and not within `gap` of the line before. */
  at?: number
  gap?: number
}

export type Moment = {
  at: number
  place?: NamPlace
  /** How far up the lights of the place are, and how long they take. */
  house?: number
  over?: number
  /** What the hall is to do meanwhile, in the same time. */
  hall?: HallCues
  lamp?: Lamp | null
  air?: Air
  /** How much of a door, or a lake, is between him and the sound. */
  muffle?: number
  sound?: (synth: NamSynth) => void
}

export type Scene = {
  id: SceneId
  seconds: number
  moments: readonly Moment[]
  lines: readonly SceneLine[]
  /** The orchestra tuning, which stops politely for a triangle. */
  tuning?: readonly { at: number; seconds: number; event: SongEvent }[]
  /** After the last line he may ring it once more, for so many seconds. */
  onceMore?: { seconds: number; line: FriendLine }
}

const note = (
  voice: SongEvent['voice'],
  midi: number,
  velocity: number,
): SongEvent => ({ beat: 0, voice, midi, length: 1, velocity })

/** An oboe gives the A, and then everybody has an opinion about it. */
function tuneUp(from: number, to: number, loud: number, grow = 1) {
  const notes: { at: number; seconds: number; event: SongEvent }[] = []
  const add = (at: number, seconds: number, event: SongEvent) => {
    if (at < to)
      notes.push({ at, seconds: Math.min(seconds, to + 0.4 - at), event })
  }
  add(from, 4, note('reed', 69, loud * 0.8))
  const seats = [
    ['strings', 57],
    ['strings', 69],
    ['strings', 64],
    ['strings', 50],
    ['strings', 43],
    ['reed', 69],
    ['strings', 55],
    ['brass', 58],
    ['strings', 76],
    ['flute', 81],
    ['brass', 53],
  ] as const
  const span = to - from - 3
  const count = Math.max(1, Math.floor(span / 0.55))
  for (let i = 0; i < count; i++) {
    const [voice, midi] = seats[(i * 4) % seats.length]!
    const size = loud * (1 + (grow - 1) * (i / count))
    add(from + 3 + i * 0.55, 2.6, note(voice, midi, size * 0.55))
  }
  return notes
}

const breath = (synth: NamSynth) => synth.once('breath', 0.7)
const hands = (at: number, velocity: number): Moment => ({
  at,
  sound: (synth) =>
    synth.play(note('clap', 60, velocity), synth.context.currentTime, 0.2),
})

const SCENES: Record<SceneId, (so: SoFar) => Omit<Scene, 'id'>> = {
  backstage: () => ({
    seconds: 40,
    moments: [
      { at: 0, place: 'backstage', house: 0, lamp: null, muffle: 0.75 },
      { at: 0, sound: (synth) => synth.setBed(0.5) },
      { at: 0.5, lamp: 'standby', house: 1, hall: { lamp: 1 }, over: 3 },
      // A blade of gold under the curtain.
      { at: 14, hall: { gap: 1 }, over: 2, muffle: 0.55 },
      { at: 24, muffle: 0.3 },
      { at: 31, hall: { curtain: 1 }, over: 3.4, lamp: null, muffle: 0 },
      { at: 31, sound: (synth) => synth.stopBed() },
      { at: 32.4, sound: (synth) => synth.crowd('applause', 0.9, 4) },
      { at: 38.2, sound: (synth) => synth.crowd('cough', 0.7) },
    ],
    lines: [
      { at: 0.8, line: ANNOUNCER.pre1 },
      { at: 6, line: HERMAN.pre2 },
      { at: 14.6, line: HERMAN.pre3 },
      { at: 21, line: ANNOUNCER.pre4 },
      { at: 31, line: ANNOUNCER.pre5 },
    ],
    tuning: tuneUp(14, 30, 0.6),
  }),

  lights: ({ heard }) => ({
    seconds: 12,
    moments: [
      { at: 0, house: 0, over: 2.4 },
      { at: 0.3, lamp: 'exit' },
      // The last sign lit is the moon, in the same place and as big.
      { at: 3, place: 'quiet', lamp: 'moon' },
      { at: 3.4, house: 1, over: 4 },
      { at: 8, lamp: null },
    ],
    lines: [
      { at: 1.4, line: WARNING.call },
      { at: 3.6, line: heard ? WARNING.again : WARNING.rule },
    ],
  }),

  water: () => ({
    seconds: 12,
    moments: [
      { at: 0, house: 0, over: 0.5, muffle: 0.95 },
      { at: 0.1, sound: (synth) => synth.once('splash', 1) },
      { at: 0.6, place: 'marsh', house: 0.12, over: 1.2 },
      { at: 2.3, muffle: 0, house: 1, over: 4 },
      { at: 2.3, sound: (synth) => synth.once('splash', 0.5) },
      { at: 3, sound: (synth) => synth.once('drip', 0.6) },
    ],
    lines: [
      { at: 2.6, line: SULLY.water1 },
      { at: 6.6, line: HERMAN.water2 },
    ],
  }),

  road: () => ({
    seconds: 10,
    moments: [
      { at: 0, house: 0, over: 2.6 },
      { at: 0.4, sound: (synth) => synth.once('splash', 0.4) },
      { at: 2.2, lamp: 'road' },
      { at: 2.8, place: 'village' },
      { at: 4.4, house: 0.5, over: 3 },
      { at: 7.4, house: 1, over: 2.6, lamp: null },
    ],
    lines: [
      { at: 0.8, line: SULLY.road1 },
      { at: 4.8, line: HERMAN.road2 },
    ],
  }),

  edge: () => ({
    seconds: 12,
    moments: [
      { at: 0, house: 0, over: 0.4, air: {} },
      { at: 0.7, sound: breath },
      { at: 1.4, lamp: 'exit' },
      { at: 2.6, sound: breath },
      { at: 3, place: 'dark', air: {} },
      { at: 7, air: { rain: 0.2, under: 0.2 } },
      { at: 7.6, house: 0.7, over: 4 },
      { at: 10.4, lamp: null },
    ],
    lines: [
      { at: 4, line: SULLY.edge1 },
      { at: 8, line: HERMAN.edge2 },
    ],
  }),

  listen: () => ({
    seconds: 18,
    moments: [
      { at: 0, house: 0, over: 1.4, air: {}, muffle: 0.85 },
      { at: 5, muffle: 0.65 },
      { at: 9, muffle: 0.45 },
      { at: 13, muffle: 0.2 },
      { at: 16, muffle: 0 },
    ],
    lines: [
      { at: 1, line: SULLY.answer1 },
      { gap: 1, line: HERMAN.answer2 },
      { gap: 1, line: SULLY.answer3 },
      { gap: 1, line: HERMAN.answer4 },
      { gap: 1, line: SULLY.answer5 },
      { gap: 1, line: HERMAN.answer6 },
      { gap: 1, line: SULLY.answer7 },
    ],
    tuning: tuneUp(1, 16, 0.3, 2.6),
  }),

  bow: () => ({
    seconds: 18,
    moments: [
      { at: 0, house: 1, over: 1, lamp: null, muffle: 0 },
      // Three whole seconds of nothing, and then one pair of hands.
      hands(3, 0.4),
      hands(3.4, 0.45),
      hands(3.8, 0.5),
      { at: 5, hall: { roses: 1 }, over: 7 },
      { at: 4.2, sound: (synth) => synth.crowd('applause', 1.1, 11) },
      { at: 4.8, sound: (synth) => synth.crowd('cheer', 0.9, 8) },
    ],
    lines: [{ at: 8, line: ANNOUNCER.bow1 }],
  }),

  home: ({ played, missedMost }) => {
    const [first, second] = !played
      ? [SULLY.home1c, HERMAN.home2c]
      : missedMost
        ? [SULLY.home1b, HERMAN.home2b]
        : [SULLY.home1, HERMAN.home2]
    return {
      seconds: 50,
      moments: [
        { at: 0, house: 0, over: 1.2, air: {}, muffle: 0 },
        { at: 1.5, place: 'afterwards', lamp: 'bulb' },
        { at: 1.6, house: 1, hall: { bulb: 1 }, over: 2 },
      ],
      lines: [
        { at: 2.8, line: first },
        { gap: 0.6, line: second },
        { gap: 0.6, line: SULLY.home3 },
        { gap: 0.7, line: HERMAN.home4 },
        { gap: 0.6, line: SULLY.home5 },
        { gap: 2, line: HERMAN.home6 },
        { gap: 0.8, line: SULLY.home7 },
        { gap: 0.6, line: HERMAN.home8 },
        { gap: 0.5, line: SULLY.home9 },
        { gap: 0.6, line: HERMAN.home10 },
        { gap: 0.5, line: SULLY.home11 },
        { gap: 2, line: HERMAN.home12 },
        { gap: 0.7, line: SULLY.home13 },
      ],
      onceMore: { seconds: 7, line: SULLY.home14 },
    }
  },

  programme: ({ act, place }) => ({
    seconds: 3,
    moments: [
      { at: 0, place, house: 0.3, lamp: null, muffle: 0 },
      { at: 0.4, house: 1, over: 3 },
    ],
    lines: [{ at: 0.3, line: ANNOUNCER[act] }],
  }),
}

export const sceneFor = (id: SceneId, so: SoFar): Scene => ({
  id,
  ...SCENES[id](so),
})

/** The way into each act, when the whole night is played. */
export const BEFORE: Record<NamAct, SceneId> = {
  debut: 'backstage',
  quiet: 'lights',
  marsh: 'water',
  village: 'road',
  perimeter: 'edge',
  finale: 'listen',
}
/** What follows the last note. */
export const AFTER: readonly SceneId[] = ['bow', 'home']
