// What is said during the music, and what it hangs on. The words are in
// friend.ts and words.ts; Act II's replies are Protest's, in friend.ts.
import { SULLY } from './friend'
import type { FriendLine } from './line'
import { beatOf } from './landmarks'
import type { ActId } from './landmarks'
import { HERMAN } from './words'

export type LineCue = {
  beat: number
  /** Seconds after that beat, where the script counts in seconds. */
  wait?: number
  line: FriendLine
}

export const LINE_CUES: Record<ActId, readonly LineCue[]> = {
  debut: [
    { beat: beatOf('debut', 'hymn-1', 2), line: HERMAN.debut1 },
    { beat: beatOf('debut', 'hymn-3', 2), line: HERMAN.debut2 },
    { beat: beatOf('debut', 'hymn-4'), line: HERMAN.debut5 },
    { beat: beatOf('debut', 'wrong-drum'), line: HERMAN.debut3 },
  ],
  quiet: [
    { beat: beatOf('quiet', 'run-2'), line: SULLY.flee1 },
    { beat: beatOf('quiet', 'run-4'), line: SULLY.flee2 },
    { beat: beatOf('quiet', 'chords'), line: SULLY.flee3 },
  ],
  marsh: [
    { beat: beatOf('marsh', 'theme-1', 1), line: SULLY.marsh1 },
    { beat: beatOf('marsh', 'theme-1', 8), line: SULLY.marsh2 },
    { beat: beatOf('marsh', 'climb-1'), line: SULLY.marsh3 },
    { beat: beatOf('marsh', 'turn'), line: HERMAN.marsh5 },
    { beat: beatOf('marsh', 'still'), line: SULLY.marsh4 },
  ],
  village: [
    { beat: beatOf('village', 'hammer-1', 1), line: HERMAN.village3 },
    { beat: beatOf('village', 'wrath-1'), line: SULLY.village1 },
    { beat: beatOf('village', 'hammer-2'), line: SULLY.village2 },
    { beat: beatOf('village', 'verdict-2'), line: HERMAN.village4 },
  ],
  perimeter: [
    { beat: beatOf('perimeter', 'gallop'), line: SULLY.dark1 },
    { beat: beatOf('perimeter', 'ride-1'), line: HERMAN.dark4 },
    { beat: beatOf('perimeter', 'ride-2'), line: SULLY.dark2 },
    { beat: beatOf('perimeter', 'press'), line: HERMAN.dark5 },
    { beat: beatOf('perimeter', 'stop'), line: SULLY.dark3 },
  ],
  finale: [
    { beat: beatOf('finale', 'stair'), line: HERMAN.end5 },
    { beat: beatOf('finale', 'bells-1'), line: SULLY.end1 },
    { beat: beatOf('finale', 'charge-1'), line: SULLY.end2 },
    { beat: beatOf('finale', 'charge-3', 13), line: SULLY.end3 },
    { beat: beatOf('finale', 'silence'), line: HERMAN.end6 },
    { beat: beatOf('finale', 'silence'), wait: 3, line: SULLY.end4 },
  ],
}

/** Said once an act, the first time he has done so much of something. */
export type Deed = 'struck' | 'inARow' | 'missedInARow' | 'flinched'
export const DEEDS: Record<
  ActId,
  readonly { deed: Deed; count: number; line: FriendLine }[]
> = {
  debut: [{ deed: 'struck', count: 1, line: HERMAN.debut4 }],
  quiet: [],
  marsh: [
    { deed: 'inARow', count: 8, line: SULLY.marsh7 },
    { deed: 'missedInARow', count: 2, line: SULLY.marsh8 },
  ],
  village: [
    { deed: 'flinched', count: 1, line: SULLY.village5 },
    { deed: 'inARow', count: 16, line: SULLY.village6 },
  ],
  perimeter: [{ deed: 'flinched', count: 1, line: SULLY.dark6 }],
  finale: [
    { deed: 'inARow', count: 24, line: SULLY.end7 },
    { deed: 'missedInARow', count: 3, line: SULLY.end8 },
  ],
}
