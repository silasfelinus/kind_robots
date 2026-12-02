import type { MusicLoop } from '../sound'

export const RAIN_CATCHER_MUSIC: MusicLoop = {
  bpm: 104,
  stepsPerBeat: 2,
  tracks: [
    {
      steps: 'G4 . A4 . B4 - . . D5 . B4 . A4 - . .',
      type: 'triangle',
      vol: 0.036,
    },
    {
      steps: 'G3 - . . D3 - . . E3 - . . D3 - . .',
      type: 'square',
      vol: 0.018,
    },
    {
      steps: 'x . . . . . x . x . . . . . x .',
      noise: true,
      vol: 0.012,
    },
  ],
}

export const TERRACE_MUSIC: MusicLoop = {
  bpm: 112,
  stepsPerBeat: 2,
  tracks: [
    {
      steps: 'D4 . F4 A4 . F4 G4 . A4 . C5 A4 . G4 F4 .',
      type: 'triangle',
      vol: 0.036,
    },
    {
      steps: 'D3 - . . A2 - . . F3 - . . C3 - . .',
      type: 'square',
      vol: 0.018,
    },
    { steps: 'x . x . . . x . x . . x . . x .', noise: true, vol: 0.015 },
  ],
}

export const SPIRIT_MUSIC: MusicLoop = {
  bpm: 132,
  stepsPerBeat: 2,
  tracks: [
    {
      steps: 'A4 . C5 . E5 D5 . C5 A4 . G4 . E4 . G4 .',
      type: 'triangle',
      vol: 0.036,
    },
    {
      steps: 'A2 . A2 . E3 . E3 . F3 . F3 . G3 . G3 .',
      type: 'square',
      vol: 0.023,
    },
    { steps: 'x . . x x . x . x . . x x . x .', noise: true, vol: 0.019 },
  ],
}
