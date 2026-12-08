import type { RadioEntrySeed } from '../../slimeCity/radio/doc'

export const seeds: RadioEntrySeed[] = [
  {
    slug: 'kind-radio-a-small-light-on',
    kind: 'song',
    station: 'kind-fm',
    sortOrder: 10,
    title: 'A Small Light On',
    artist: 'The Kind Circuits',
    genre: 'Robot soul',
    styleTags:
      'warm bedroom electro, soft electric piano, syncopated bass, analog drum machine, tender vocal harmony',
    pitch:
      'A small domestic robot leaves a lamp on for a stranger. An affectionate house-station single about tiny useful acts instead of heroic spectacle.',
    song: {
      bpm: 94,
      durationSec: 150,
      keyscale: 'C major',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'I was built to count the seconds',
            'Till the hallway fell asleep',
            'Found a switch beside the window',
            'And a promise I could keep',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Leave a small light on',
            'For the stranger coming home',
            'Not a beacon for a hero',
            'Just a room where you belong',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'Every wire has its limit',
            'Every battery runs low',
            'But the warmth we pass between us',
            'Is a thing no gauge can show',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Leave a small light on',
            'For the stranger coming home',
            'Not a beacon for a hero',
            'Just a room where you belong',
          ],
        },
      ],
    },
  },
]
