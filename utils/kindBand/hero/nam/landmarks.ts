// The named moments of the night. The score is laid out on them, and scenes,
// words, blows and lights hang from them by name, so an act can grow a passage
// without anything else having to count bars. Pure.

/** Beats in a bar; everything but the Valkyries is in four. */
const METRE = { perimeter: 3 } as Record<string, number | undefined>

/** The bar each moment begins on. A passage heard again keeps its name, with a letter. */
export const LANDMARK_BARS = {
  debut: {
    'hymn-1': 1,
    'hymn-1b': 5,
    'hymn-2': 9,
    'hymn-3': 13,
    'hymn-4': 17,
    'hymn-4b': 21,
    'wrong-drum': 23,
    'last-chord': 25,
  },
  quiet: {
    'creep-1': 1,
    'creep-2': 5,
    'creep-3': 9,
    'creep-3b': 13,
    'creep-4': 17,
    'creep-4b': 21,
    found: 25,
    'run-2': 29,
    'run-3': 33,
    'run-3b': 37,
    'run-4': 41,
    'run-4b': 45,
    'run-5': 49,
    'run-5b': 53,
    'run-6': 57,
    'run-6b': 61,
    'run-7': 65,
    'run-7b': 69,
    chords: 73,
    'last-chord': 76,
  },
  marsh: {
    'theme-1': 1,
    'theme-2': 5,
    'climb-1': 9,
    'climb-2': 13,
    turn: 17,
    'flood-1': 18,
    'flood-2': 22,
    'climb-2b': 26,
    'turn-b': 30,
    'flood-2b': 31,
    still: 35,
  },
  village: {
    'hammer-1': 0,
    'wrath-1': 4,
    'wrath-1b': 12,
    'verdict-1': 20,
    'hammer-2': 28,
    'wrath-2': 30,
    'verdict-2': 38,
    tremor: 46,
    'hammer-3': 54,
    'last-chord': 58,
  },
  perimeter: {
    gallop: 0,
    'ride-1': 6,
    'gallop-b': 14,
    'ride-2': 18,
    'ride-2b': 26,
    press: 34,
    stop: 40,
  },
  finale: {
    stair: 0,
    'stair-b': 4,
    'bells-1': 8,
    'bells-1b': 12,
    'bells-2': 16,
    'bells-2b': 20,
    'charge-1': 24,
    'charge-2': 28,
    'charge-3': 32,
    cannons: 36,
    'final-1': 40,
    'final-2': 41,
    silence: 42,
    ting: 44,
  },
} as const

export type NamAct = keyof typeof LANDMARK_BARS
export type Landmark<A extends NamAct> = keyof (typeof LANDMARK_BARS)[A]

/** The beat a moment falls on, or so many bars and beats after it. */
export function mark<A extends NamAct>(
  act: A,
  name: Landmark<A>,
  bars = 0,
  beats = 0,
): number {
  const bar = (LANDMARK_BARS[act] as Record<Landmark<A>, number>)[name]
  return (bar + bars) * (METRE[act] ?? 4) + beats
}
