import type { RadioEntrySeed } from '../../slimeCity/radio/doc'

export const seeds: RadioEntrySeed[] = [
  {
    slug: 'kind-radio-water-on-credit',
    kind: 'song',
    station: 'kdst-dust-devil',
    sortOrder: 10,
    title: 'Water on Credit',
    artist: 'The Dry Wells',
    genre: 'Desert surf rock',
    styleTags:
      'baritone guitar, whistled melody, spring reverb, dusty trumpet, slow surf drums, desert rock',
    pitch:
      'A frontier ballad for a traveler discovering that even the rain apparently owes the town council money. The joke is carried by a lonely western melody.',
    song: {
      bpm: 112,
      durationSec: 150,
      keyscale: 'A minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The well wore a padlock Sunday',
            'The clouds wore a note from the bank',
            'I offered a song for the bucket',
            'The clerk said the bucket was blank',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Water on credit, dust for free',
            'Write my name on the empty sea',
            'A mile of road and a copper sky',
            'Even the rain has an alibi',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The preacher blessed my canteen',
            'The crows took turns with the shade',
            'I traded the last of my silver',
            'For a receipt that the thunder had paid',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Water on credit, dust for free',
            'Write my name on the empty sea',
            'A mile of road and a copper sky',
            'Even the rain has an alibi',
          ],
        },
      ],
    },
  },
]
