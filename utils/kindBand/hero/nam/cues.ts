// What is said during the music, and what it hangs on. The words are in
// friend.ts and words.ts; Act II's replies are Protest's, in friend.ts.
import { SULLY } from './friend'
import type { FriendLine } from './line'
import { mark } from './landmarks'
import type { NamAct } from './landmarks'
import { HERMAN } from './words'

export type LineCue = {
  beat: number
  /** Seconds after that beat, where the script counts in seconds. */
  wait?: number
  line: FriendLine
}

export const LINE_CUES: Record<NamAct, readonly LineCue[]> = {
  debut: [
    { beat: mark('debut', 'hymn-1', 0, 2), line: HERMAN.debut1 },
    { beat: mark('debut', 'hymn-3', 0, 2), line: HERMAN.debut2 },
    { beat: mark('debut', 'hymn-4'), line: HERMAN.debut5 },
    { beat: mark('debut', 'wrong-drum'), line: HERMAN.debut3 },
  ],
  quiet: [
    { beat: mark('quiet', 'run-2'), line: SULLY.flee1 },
    { beat: mark('quiet', 'run-4'), line: SULLY.flee2 },
    { beat: mark('quiet', 'chords'), line: SULLY.flee3 },
  ],
  marsh: [
    { beat: mark('marsh', 'theme-1', 0, 1), line: SULLY.marsh1 },
    { beat: mark('marsh', 'theme-1', 0, 8), line: SULLY.marsh2 },
    { beat: mark('marsh', 'climb-1'), line: SULLY.marsh3 },
    { beat: mark('marsh', 'turn'), line: HERMAN.marsh5 },
    { beat: mark('marsh', 'still'), line: SULLY.marsh4 },
  ],
  village: [
    { beat: mark('village', 'hammer-1', 0, 1), line: HERMAN.village3 },
    { beat: mark('village', 'wrath-1'), line: SULLY.village1 },
    { beat: mark('village', 'hammer-2'), line: SULLY.village2 },
    { beat: mark('village', 'verdict-2'), line: HERMAN.village4 },
  ],
  perimeter: [
    { beat: mark('perimeter', 'gallop'), line: SULLY.dark1 },
    { beat: mark('perimeter', 'ride-1'), line: HERMAN.dark4 },
    { beat: mark('perimeter', 'ride-2'), line: SULLY.dark2 },
    { beat: mark('perimeter', 'press'), line: HERMAN.dark5 },
    { beat: mark('perimeter', 'stop'), line: SULLY.dark3 },
  ],
  finale: [
    { beat: mark('finale', 'stair'), line: HERMAN.end5 },
    { beat: mark('finale', 'bells-1'), line: SULLY.end1 },
    { beat: mark('finale', 'charge-1'), line: SULLY.end2 },
    { beat: mark('finale', 'charge-3', 0, 13), line: SULLY.end3 },
    { beat: mark('finale', 'silence'), line: HERMAN.end6 },
    { beat: mark('finale', 'silence'), wait: 3, line: SULLY.end4 },
  ],
}

/** Said once an act, the first time he has done so much of something. */
export type Deed = 'struck' | 'inARow' | 'missedInARow' | 'flinched'
export const DEEDS: Record<
  NamAct,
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
