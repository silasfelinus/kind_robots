import type { MusicLoop } from '../sound'
// Original delivery themes, four distinct eight-bar loops.
const song = (
  bpm: number,
  roots: readonly string[],
  melody: readonly string[],
): MusicLoop => ({
  bpm,
  tracks: [
    {
      type: 'triangle',
      vol: 0.07,
      steps: roots
        .map((root) => root + ' . ' + root + ' . ' + root + ' . ' + root + ' .')
        .join(' '),
    },
    { type: 'square', vol: 0.023, steps: melody.join(' ') },
    {
      noise: true,
      vol: 0.012,
      steps: Array(8).fill('x . . x . . x .').join(' '),
    },
  ],
})
export const PETAL_MUSIC = [
  song(
    116,
    ['C3', 'F3', 'G3', 'C3', 'A2', 'F3', 'G3', 'C3'],
    [
      'C5 . E5 . G5 . E5 .',
      'F5 . A5 . C6 . A5 .',
      'G5 . B5 . D6 . B5 .',
      'C6 - G5 - E5 . G5 .',
      'A5 . E5 . C5 . E5 .',
      'F5 . A5 . G5 . F5 .',
      'G5 . B5 . D6 . B5 .',
      'C6 - - - . . . .',
    ],
  ),
  song(
    132,
    ['D3', 'G3', 'A3', 'D3', 'B2', 'G3', 'A3', 'D3'],
    [
      'F#5 . A5 . B5 . A5 .',
      'G5 . B5 . D6 . B5 .',
      'A5 . C#6 . E6 . C#6 .',
      'D6 - A5 - F#5 . A5 .',
      'B5 . F#5 . D5 . F#5 .',
      'G5 . B5 . A5 . G5 .',
      'A5 . C#6 . E6 . C#6 .',
      'D6 - - - . . . .',
    ],
  ),
  song(
    105,
    ['A2', 'F2', 'C3', 'G2', 'A2', 'F2', 'G2', 'A2'],
    [
      'A5 - E5 . C5 . E5 .',
      'F5 . A5 . C6 . A5 .',
      'G5 . E5 . C5 . E5 .',
      'D5 . G5 . B5 . G5 .',
      'A5 - E5 . C5 . E5 .',
      'F5 . A5 . G5 . F5 .',
      'G5 . B5 . D6 . B5 .',
      'A5 - - - . . . .',
    ],
  ),
  song(
    94,
    ['E3', 'C3', 'G3', 'D3', 'E3', 'C3', 'B2', 'E3'],
    [
      'E5 - G5 . B5 - G5 .',
      'C6 - G5 . E5 - G5 .',
      'D6 - B5 . G5 - B5 .',
      'A5 . F#5 . D5 - . .',
      'E5 - G5 . B5 - G5 .',
      'C6 - G5 . E5 - G5 .',
      'B5 . F#5 . D#5 - . .',
      'E5 - - - . . . .',
    ],
  ),
] as const
export const PETAL_FINALE = song(
  140,
  ['C3', 'G3', 'F3', 'G3', 'C3', 'A2', 'G3', 'C3'],
  [
    'C5 E5 G5 C6 G5 E5 C5 .',
    'G5 B5 D6 G6 D6 B5 G5 .',
    'F5 A5 C6 F6 C6 A5 F5 .',
    'G5 B5 D6 G6 D6 B5 G5 .',
    'C6 E6 G6 E6 C6 G5 E5 .',
    'A5 C6 E6 C6 A5 E5 C5 .',
    'G5 B5 D6 G6 D6 B5 G5 .',
    'C6 - - - . . . .',
  ],
)
export const PETAL_ENDING = song(
  88,
  ['C3', 'F3', 'G3', 'C3', 'A2', 'F3', 'G3', 'C3'],
  [
    'E5 - G5 - C6 - . .',
    'A5 - C6 - F6 - . .',
    'B5 - D6 - G6 - . .',
    'C6 - - G5 - - . .',
    'A5 - C6 - E6 - . .',
    'F5 - A5 - C6 - . .',
    'G5 - B5 - D6 - . .',
    'C6 - - - - - . .',
  ],
)
