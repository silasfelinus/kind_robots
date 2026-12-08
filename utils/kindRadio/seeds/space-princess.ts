import type { RadioEntrySeed } from '../../slimeCity/radio/doc'

export const seeds: RadioEntrySeed[] = [
  {
    slug: 'kind-radio-color-outside-the-orders',
    kind: 'song',
    station: 'prism-barrage',
    sortOrder: 10,
    title: 'Color Outside the Orders',
    artist: 'The Prism Patrol',
    genre: 'Sparkle trance',
    styleTags:
      'eurobeat, sparkle trance, rolling synth bass, bright piano stabs, fast four-on-the-floor, soaring vocals',
    pitch:
      "An exhilarating pilot anthem with a tiny crack in its official morale message. It invites pilots to trust each other without revealing the game's story turn.",
    song: {
      bpm: 160,
      durationSec: 150,
      keyscale: 'F minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'Seven lights across the bay',
            'Every star has words to say',
            'They sent us out with painted charts',
            'But left no space for beating hearts',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Color outside the orders',
            'Draw a new line through the night',
            'Rainbow across the borders',
            'Find your friends among the lights',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'Every signal has a source',
            'Every pilot charts a course',
            'If a voice gets lost in blue',
            'We will turn and follow through',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Color outside the orders',
            'Draw a new line through the night',
            'Rainbow across the borders',
            'Find your friends among the lights',
          ],
        },
      ],
    },
  },
]
