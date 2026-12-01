import type { MusicLoop } from '../sound'

export const REPAIR_RAMPAGE_MUSIC: MusicLoop = {
  bpm: 122,
  stepsPerBeat: 2,
  tracks: [
    {
      steps: 'C4 . E4 . G4 . E4 . A4 . G4 . E4 . D4 .',
      type: 'square',
      vol: 0.026,
    },
    {
      steps: 'C3 - . . G2 - . . A2 - . . G2 - . .',
      type: 'triangle',
      vol: 0.048,
    },
    {
      steps: 'x . . . x . x . x . . . x . x .',
      noise: true,
      vol: 0.016,
    },
  ],
}

// Stable objects avoid restarting the sequencer every simulation tick.
const BRICK: MusicLoop = {
  ...REPAIR_RAMPAGE_MUSIC,
  bpm: 112,
  tracks: [
    {
      steps: 'D4 . F4 A4 . F4 G4 . E4 . G4 B4 . A4 F4 .',
      type: 'square',
      vol: 0.026,
    },
    {
      steps: 'D3 - . . A2 - . . C3 - . . G2 - . .',
      type: 'triangle',
      vol: 0.048,
    },
    REPAIR_RAMPAGE_MUSIC.tracks[2]!,
  ],
}
const HARBOUR_NIGHT: MusicLoop = {
  ...REPAIR_RAMPAGE_MUSIC,
  bpm: 96,
  tracks: [
    {
      steps: 'C4 . . E4 . G4 . . A4 . . G4 . E4 . .',
      type: 'triangle',
      vol: 0.035,
    },
    REPAIR_RAMPAGE_MUSIC.tracks[1]!,
    REPAIR_RAMPAGE_MUSIC.tracks[2]!,
  ],
}
const BRICK_NIGHT: MusicLoop = {
  ...BRICK,
  bpm: 90,
  tracks: [
    {
      steps: 'D4 . . F4 . A4 . . G4 . . E4 . F4 . .',
      type: 'triangle',
      vol: 0.035,
    },
    BRICK.tracks[1]!,
    BRICK.tracks[2]!,
  ],
}
export function repairRegionMusic(city: number, night: boolean): MusicLoop {
  const brick = Math.floor(((city - 1) % 25) / 5) === 1
  return brick
    ? night
      ? BRICK_NIGHT
      : BRICK
    : night
      ? HARBOUR_NIGHT
      : REPAIR_RAMPAGE_MUSIC
}
