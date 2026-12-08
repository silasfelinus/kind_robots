import type { RadioEntrySeed } from '../../slimeCity/radio/doc'

export const seeds: RadioEntrySeed[] = [
  {
    slug: 'kind-radio-hold-music-hero',
    kind: 'song',
    station: 'clog-radio',
    sortOrder: 10,
    title: 'Hold Music Hero',
    artist: 'The Rescue Hotline Band',
    genre: 'Platformer pop',
    styleTags:
      'bouncy platformer pop, bright synth arpeggios, pizzicato strings, handclaps, upbeat lead vocals',
    pitch:
      "The captive plumber's interminable hold music becomes a cheer for the person actually doing the rescuing. Jumping melodic phrases celebrate perseverance rather than borrowing any familiar game tune.",
    song: {
      bpm: 144,
      durationSec: 150,
      keyscale: 'D major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The hotline says to please remain',
            'A cheerful tune will numb the pain',
            'I found a ladder made of steam',
            'And someone climbing through the dream',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            "Hold music hero, don't hang up",
            'The castle needs a coffee cup',
            'The world can spin and bridges fall',
            "I'll keep on singing through the call",
          ],
        },
        {
          kind: 'verse',
          lines: [
            'Your map is printed upside down',
            'Your boots are halfway out of town',
            'But every wrong and winding stair',
            'Is one more way of getting there',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            "Hold music hero, don't hang up",
            'The castle needs a coffee cup',
            'The world can spin and bridges fall',
            "I'll keep on singing through the call",
          ],
        },
      ],
    },
  },
]
