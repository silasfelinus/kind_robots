import type { RadioEntrySeed } from '../../slimeCity/radio/doc'
import { classicSeeds } from './checkmate-classic'
import { constructedSeeds } from './checkmate-constructed'
import { draftSeeds } from './checkmate-draft'
import { doomedSeeds } from './checkmate-doomed'
import { shuffleSeeds } from './checkmate-shuffle'

export const seeds: RadioEntrySeed[] = [
  {
    slug: 'kind-radio-pawn-with-a-plan',
    kind: 'song',
    station: 'chaos-constructed',
    sortOrder: 10,
    title: 'Pawn with a Plan',
    artist: 'MC Decklist',
    genre: 'Playful boom-bap',
    styleTags:
      'family-friendly boom-bap, swung drums, jazzy piano loop, warm bass, rhythmic clear rap, playful chorus',
    pitch:
      "A young player's anthem for an underestimated pawn, celebrating clever moves rather than raw power. A catchy refrain makes the deckbuilding theme approachable.",
    song: {
      bpm: 92,
      durationSec: 150,
      keyscale: 'C minor',
      lyrics: [
        {
          kind: 'verse',
          lines: [
            'One little step and a pocket of hope',
            'Eight little squares and a whole lot of scope',
            'Queen got a crown and the rook got a tower',
            'I got a plan and a very good hour',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Pawn with a plan, step by step',
            'Think it through, take a breath',
            'Every piece has a part to play',
            'Find your move and make your way',
          ],
        },
        {
          kind: 'verse',
          lines: [
            'Save up your points, make room for a friend',
            'A clever beginning can change the end',
            'No need to brag when the board looks tough',
            'A small good move can be big enough',
          ],
        },
        {
          kind: 'chorus',
          lines: [
            'Pawn with a plan, step by step',
            'Think it through, take a breath',
            'Every piece has a part to play',
            'Find your move and make your way',
          ],
        },
      ],
    },
  },
  ...classicSeeds,
  ...shuffleSeeds,
  ...constructedSeeds,
  ...draftSeeds,
  ...doomedSeeds,
]
