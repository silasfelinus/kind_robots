import type { RadioEntrySeed } from '../../slimeCity/radio/doc'

export const seeds: RadioEntrySeed[] = [
  {
    slug: 'kind-radio-one-more-quarter',
    kind: 'song',
    station: 'quarter-pocket',
    sortOrder: 10,
    title: 'One More Quarter',
    artist: 'The Mall After Midnight',
    genre: 'Cassette synth-pop',
    styleTags:
      'retro synth-pop, bright FM keys, gated snare, pulsing bass, arcade percussion, group harmonies',
    pitch:
      'An arcade closing-time anthem about stretching the last coin into another adventure. The melody feels like a neon sign that refuses to turn off.',
    song: {
      bpm: 128,
      durationSec: 150,
      keyscale: 'G major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The food court folded up its chairs',
            'The fountain lost its silver flare',
            'A little screen still calls my name',
            'And all my friends are in the game',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'One more quarter, one more try',
            'Pixel stars across the sky',
            'When the mall turns out the light',
            'We can keep the score tonight',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The carpet holds a thousand dreams',
            'In soda stains and laser beams',
            'The change machine has nothing left',
            'Except a heartbeat in its chest',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'One more quarter, one more try',
            'Pixel stars across the sky',
            'When the mall turns out the light',
            'We can keep the score tonight',
          ],
        },
      ],
    },
  },
]
