import type { RadioEntrySeed } from '../../slimeCity/radio/doc'

export const seeds: RadioEntrySeed[] = [
  {
    slug: 'kind-radio-last-years-gravity',
    kind: 'song',
    station: 'light-lag-40',
    sortOrder: 10,
    title: "Last Year's Gravity",
    artist: 'The Late Arrivals',
    genre: 'Gravity-wave disco',
    styleTags:
      'alien disco, syncopated electric bass, funky clavinet, shimmering strings, vocoder harmonies, four-on-the-floor',
    pitch:
      'A forty-light-year-old dance hit about a fashionable gravity field that has since been discontinued. The groove is completely serious about a physically ridiculous dance.',
    song: {
      bpm: 118,
      durationSec: 150,
      keyscale: 'B minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'We wore our shoes upon the wall',
            'The floor was just a rumor then',
            'The ceiling sent a dinner call',
            'And all the chairs came back again',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            "Dance to last year's gravity",
            'Hold on loosely if you please',
            'Every step is history',
            'When the room forgets its knees',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'The signal took its time to land',
            'The band dissolved into a cloud',
            'But somewhere in the empty stand',
            'A single atom cheered out loud',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            "Dance to last year's gravity",
            'Hold on loosely if you please',
            'Every step is history',
            'When the room forgets its knees',
          ],
        },
      ],
    },
  },
]
