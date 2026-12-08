import type { RadioEntrySeed } from '../../slimeCity/radio/doc'

export const seeds: RadioEntrySeed[] = [
  {
    slug: 'kind-radio-applause-in-the-pipes',
    kind: 'song',
    station: 'monstrique-losers-lounge',
    sortOrder: 10,
    title: 'Applause in the Pipes',
    artist: 'Albina',
    genre: 'Noir torch ballad',
    styleTags:
      'smoky torch ballad, upright bass, brushes, muted trumpet, vintage lounge piano, weary lead vocal',
    pitch:
      'Albina sings to the plumbing of the dressing suite where the forgotten star can still hear her old ovations. A theatrical, intimate number about owning a voice after losing a credit.',
    song: {
      bpm: 72,
      durationSec: 150,
      keyscale: 'D minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'The mirror has a little crack',
            'The tiles remember every show',
            'The marquee never called me back',
            'But water knows the words I know',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Hear the applause in the pipes',
            'Still coming down through the floor',
            'I need no name in the lights',
            'To know I was here before',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'They kept the photograph and frame',
            'I kept the tune they could not buy',
            'A dressing room without my name',
            'Still has a ceiling full of sky',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Hear the applause in the pipes',
            'Still coming down through the floor',
            'I need no name in the lights',
            'To know I was here before',
          ],
        },
      ],
    },
  },
]
