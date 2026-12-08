import type { RadioEntrySeed } from '../../slimeCity/radio/doc'

export const seeds: RadioEntrySeed[] = [
  {
    slug: 'kind-radio-table-for-nobody',
    kind: 'song',
    station: 'empty-room-cabaret',
    sortOrder: 10,
    title: 'Table for Nobody',
    artist: 'Remy',
    genre: 'Cabaret lounge',
    styleTags:
      'theatrical cabaret, brushed drums, upright bass, expressive piano, warm crooning vocal, playful swing',
    pitch:
      "Remy performs a grand showstopper to an audience smaller than the staff. A stage magician's devotion to the empty seat makes the joke unexpectedly tender.",
    song: {
      bpm: 96,
      durationSec: 150,
      keyscale: 'A minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The waiter has a waiting list',
            'The pianist has a cold',
            'The spotlight found a chair it missed',
            'And suddenly turned gold',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Table for nobody, front row seat',
            'Give the empty room a beat',
            'Every curtain has a side',
            'Every silence gets a ride',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The tickets never learned to sell',
            'The roses missed their cue',
            'But if the room has one good spell',
            "I'll save that spell for you",
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Table for nobody, front row seat',
            'Give the empty room a beat',
            'Every curtain has a side',
            'Every silence gets a ride',
          ],
        },
      ],
    },
  },
]
