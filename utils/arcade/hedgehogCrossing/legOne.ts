// Leg One's special crossings and region soundtracks.
import type { MusicLoop } from '../sound'

export type SpecialKind = 'ladybugs' | 'fruit' | 'signals' | 'roundup'
export type SpecialCrossing = {
  kind: SpecialKind
  waiting: number[]
  carried: number | null
  delivered: number
  sweep: number
}

const POSITIONS = [50, 90, 150, 210, 250]
export const SWEEP_TICKS = 900

export function specialFor(level: number): SpecialCrossing | null {
  if (![3, 8, 13, 18].includes(level)) return null
  return {
    kind:
      level === 3
        ? 'ladybugs'
        : level === 8
          ? 'fruit'
          : level === 13
            ? 'signals'
            : 'roundup',
    waiting: level === 18 ? POSITIONS.slice(0, 3) : [...POSITIONS],
    carried: null,
    delivered: 0,
    sweep: SWEEP_TICKS,
  }
}

export function sweepFruit(s: SpecialCrossing): boolean {
  if (s.kind !== 'fruit' || s.delivered === 5) return false
  if (--s.sweep > 0) return false
  s.waiting = [...POSITIONS]
  s.delivered = 0
  s.sweep = SWEEP_TICKS
  return true
}

const parkRoad: MusicLoop = {
  bpm: 110,
  tracks: [
    {
      steps: 'C4 . E4 G4 . E4 D4 . C4 . E4 G4 A4 G4 E4 .',
      type: 'triangle',
      vol: 0.13,
    },
    { steps: 'C3 - . . G3 - . . C3 - . . G3 - . .', type: 'sine', vol: 0.08 },
  ],
}
const parkWater: MusicLoop = {
  bpm: 100,
  tracks: [
    {
      steps: 'G4 - E4 . D4 - C4 . E4 - G4 . A4 - G4 .',
      type: 'sine',
      vol: 0.13,
    },
    {
      steps: 'C3 - - . F3 - - . C3 - - . G3 - - .',
      type: 'triangle',
      vol: 0.07,
    },
  ],
}
const marketRoad: MusicLoop = {
  bpm: 124,
  tracks: [
    {
      steps: 'D4 F4 A4 . D5 . A4 F4 E4 G4 B4 . G4 E4 D4 .',
      type: 'triangle',
      vol: 0.12,
    },
    {
      steps: 'D3 . D3 . A3 . A3 . G3 . G3 . A3 . A3 .',
      type: 'sine',
      vol: 0.08,
    },
  ],
}
const marketWater: MusicLoop = {
  bpm: 108,
  tracks: [
    {
      steps: 'A4 - F4 . D4 - E4 . G4 - E4 . C4 - D4 .',
      type: 'sine',
      vol: 0.13,
    },
    {
      steps: 'D3 - - . A3 - - . G3 - - . A3 - - .',
      type: 'triangle',
      vol: 0.07,
    },
  ],
}
const railRoad: MusicLoop = {
  bpm: 128,
  tracks: [
    {
      type: 'triangle',
      vol: 0.12,
      steps: 'D4 . F4 A4 D5 . F4 A4 E4 . G4 B4 E5 . B4 G4',
    },
    {
      type: 'sine',
      vol: 0.08,
      steps: 'D3 . D3 . A3 . A3 . G3 . G3 . A3 . A3 .',
    },
  ],
}
const railWater: MusicLoop = {
  bpm: 96,
  tracks: [
    {
      type: 'sine',
      vol: 0.12,
      steps: 'A4 - F4 . D4 - F4 . G4 - E4 . D4 - - .',
    },
    {
      type: 'triangle',
      vol: 0.07,
      steps: 'D3 - - . F3 - - . G3 - - . D3 - - .',
    },
  ],
}
const farmRoad: MusicLoop = {
  bpm: 116,
  tracks: [
    {
      type: 'triangle',
      vol: 0.12,
      steps: 'G4 B4 D5 B4 A4 C5 E5 C5 G4 B4 D5 B4 A4 F#4 G4 .',
    },
    {
      type: 'sine',
      vol: 0.08,
      steps: 'G3 . D3 . G3 . D3 . C3 . G3 . D3 . G3 .',
    },
  ],
}
const farmWater: MusicLoop = {
  bpm: 90,
  tracks: [
    {
      type: 'sine',
      vol: 0.12,
      steps: 'B4 - G4 . D5 - B4 . A4 - G4 . F#4 - G4 .',
    },
    {
      type: 'triangle',
      vol: 0.07,
      steps: 'G3 - - . C3 - - . D3 - - . G3 - - .',
    },
  ],
}
export function crossingMusic(level: number, water: boolean): MusicLoop {
  if (level >= 11 && level <= 15) return water ? railWater : railRoad
  if (level >= 16 && level <= 20) return water ? farmWater : farmRoad
  return level >= 6 && level <= 10
    ? water
      ? marketWater
      : marketRoad
    : water
      ? parkWater
      : parkRoad
}
