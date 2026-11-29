/**
 * The MONSTRIQUE title trailer (conductor monstress-convention t-010): a
 * short in-engine animatic on the title screen, cut from painted room
 * backgrounds that are already delivered (stageArt.ts, every one
 * general-safe) and vector fallback cards where no painting exists yet.
 *
 * Spoiler-free by rule: no line, kicker or picture names or shows the
 * culprit, the night manager or the drummer, and nothing says who did it.
 * The same lines feed the Playbook Kit trailer, so the in-game shell's
 * trailer button tells the same story.
 */
import { ROOM_BACKDROPS, type StageBackdrop } from './stageArt'

export interface TrailerShot {
  id: string
  /** Small caps over the line: a place or a year. */
  kicker: string
  line: string
  /** A delivered painting, or null for the vector fallback card. */
  art: StageBackdrop | null
  /** The fallback card's look when there is no painting. */
  fallback?: 'eras' | 'neon'
  /** Years the eras card counts through. */
  years?: readonly number[]
  /** A scrapbook moment this shot stands for in the kit trailer. */
  moment?: string
}

const room = (id: keyof typeof ROOM_BACKDROPS): StageBackdrop | null =>
  ROOM_BACKDROPS[id] ?? null

export const MONSTRIQUE_TRAILER: readonly TrailerShot[] = [
  {
    id: 'last-call',
    kicker: 'Midnight City · 3 a.m.',
    line: 'The Last Call Motor Lodge. The ice machine clanks twice.',
    art: room('motel-exterior'),
  },
  {
    id: 'room-205',
    kicker: 'Room 205',
    line: 'Two women, a door that never opened and one very strange knife.',
    art: room('odette-room'),
    moment: 'double-murder',
  },
  {
    id: 'the-client',
    kicker: 'The client',
    line: 'The client is dead. She is hiring anyway.',
    art: room('balcony'),
    moment: 'dead-client',
  },
  {
    id: 'the-team',
    kicker: 'The Unwashed Truth',
    line: 'Midnight City’s premiere blogger will not touch a thing. His assistant touches everything.',
    art: room('investigators-room'),
  },
  {
    id: 'beach-hex',
    kicker: '1964 · Beach Hex',
    line: 'Four girls on a beach, and a face scratched off the sleeve.',
    art: room('drive-in'),
    moment: 'midnight-matinee',
  },
  {
    id: 'velvet-crypt',
    kicker: '1974 · Velvet Crypt',
    line: 'A lagoon girl’s song, sold under somebody else’s name.',
    art: room('brine-bottoms'),
    moment: 'hosed-gold',
  },
  {
    id: 'every-line-up',
    kicker: 'Six decades of screams',
    line: 'Every new line-up, somebody disappears.',
    art: null,
    fallback: 'eras',
    years: [1986, 1994, 2006, 2017, 2024],
  },
  {
    id: 'ten-percent',
    kicker: 'Seven missing women',
    line: 'One agent took ten percent of all of them.',
    art: room('velvet-crypt'),
  },
  {
    id: 'everybody',
    kicker: 'Fame · fangs · very bad contracts',
    line: 'Everybody had a reason.',
    art: null,
    fallback: 'neon',
  },
]

/** How long each shot holds before the next one, in milliseconds. */
export const TRAILER_SHOT_MS = 3800

/** The shots the Playbook Kit trailer plays, as kit beats. */
export const MONSTRIQUE_TRAILER_BEATS = MONSTRIQUE_TRAILER.flatMap((shot) =>
  shot.moment ? [{ moment: shot.moment, line: shot.line }] : [],
)
