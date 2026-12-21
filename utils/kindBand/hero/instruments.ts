// The instruments a hero game can be played on. One definition is everything
// the shared game needs: its lanes, what they are called, how each is played
// and which sound a strike makes. The harmonica is here so the song charts,
// the menus and both front ends already have a place for it.

export const HERO_LEVELS = ['easy', 'medium', 'hard'] as const
export type HeroLevel = (typeof HERO_LEVELS)[number]

export const HERO_INSTRUMENT_IDS = [
  'triangle',
  'cowbell',
  'spoons',
  'harmonica',
] as const
export type HeroInstrumentId = (typeof HERO_INSTRUMENT_IDS)[number]

export type HeroLane = {
  id: string
  label: string
  /** Lane colour, bright enough to read on a dark runway. */
  color: string
}

export type HeroInstrument = {
  id: HeroInstrumentId
  label: string
  game: string
  tagline: string
  ready: boolean
  /** Left to right as the player faces the instrument. */
  lanes: readonly HeroLane[]
  /** A roll goes on for as long as the player holds on, not strike by strike. */
  holdRolls?: boolean
}

export const HERO_INSTRUMENTS: Record<HeroInstrumentId, HeroInstrument> = {
  triangle: {
    id: 'triangle',
    label: 'Triangle',
    game: 'Triangle Hero',
    tagline: 'Three sides. One destiny.',
    ready: true,
    lanes: [
      { id: 'left', label: 'Left side', color: '#38d9ff' },
      { id: 'base', label: 'Base', color: '#ffc83d' },
      { id: 'right', label: 'Right side', color: '#ff5fa8' },
    ],
  },
  cowbell: {
    id: 'cowbell',
    label: 'Cowbell',
    game: 'Cowbell Hero',
    tagline: 'The people have asked for more.',
    ready: true,
    lanes: [
      { id: 'heel', label: 'Heel', color: '#7ee787' },
      { id: 'body', label: 'Body', color: '#ff9f43' },
      { id: 'mouth', label: 'Mouth', color: '#ff5d5d' },
    ],
  },
  spoons: {
    id: 'spoons',
    label: 'Spoons',
    game: 'Spoons Hero',
    tagline: 'Dinner was only the beginning.',
    ready: true,
    // The fingers stand between knee and palm, so two lanes are the plain
    // bounce every spoons player starts with, and the third is the rake.
    lanes: [
      { id: 'knee', label: 'Knee', color: '#5aa2ff' },
      { id: 'fingers', label: 'Fingers', color: '#ffd95a' },
      { id: 'palm', label: 'Palm', color: '#ff7d5c' },
    ],
    holdRolls: true,
  },
  harmonica: {
    id: 'harmonica',
    label: 'Harmonica',
    game: 'Harmonica Hero',
    tagline: 'In rehearsal. Breathing in, breathing out.',
    ready: false,
    lanes: [
      { id: 'low', label: 'Low holes', color: '#8bd3c7' },
      { id: 'mid', label: 'Middle holes', color: '#ffd166' },
      { id: 'high', label: 'High holes', color: '#b79cff' },
    ],
  },
}

/** How many lanes each level uses: one side, two sides, the whole instrument. */
export const LEVEL_LANES: Record<HeroLevel, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
}

/** Which of the instrument's lanes are in play at this level, left to right. */
export function lanesInPlay(level: HeroLevel): readonly number[] {
  if (level === 'easy') return [1]
  if (level === 'medium') return [0, 2]
  return [0, 1, 2]
}

/**
 * The part of the instrument that sounds when a lane is struck. With one lane
 * in play the spoons still bounce: knee, palm, knee, palm.
 */
export function soundingLane(
  instrument: HeroInstrumentId,
  lanes: readonly number[],
  lane: number,
  strikes: number,
): number {
  if (instrument !== 'spoons' || lanes.length !== 1) return lane
  return strikes % 2 ? 2 : 0
}
