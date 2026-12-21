// Everything the house has to say. Total sincerity, always.
import type { HeroInstrumentId } from '../hero/instruments'
import type { HeroStars } from '../hero/run'

type Playable = 'triangle' | 'cowbell' | 'spoons'
const voice = (id: HeroInstrumentId): Playable =>
  id === 'harmonica' ? 'cowbell' : id

const PRAISE: Record<Playable, { perfect: string[]; good: string[] }> = {
  triangle: {
    perfect: ['Ting!', 'Exquisite', 'Sublime', 'Radiant', 'Ting!', 'Flawless'],
    good: ['Lovely', 'Tasteful', 'Quite so'],
  },
  cowbell: {
    perfect: [
      'Tonk!',
      'More!',
      'Fever pitch',
      'Tonk!',
      'Legendary',
      'Glorious',
    ],
    good: ['Solid', 'Decent', 'Rustic'],
  },
  spoons: {
    perfect: [
      'Clack!',
      'Sterling',
      'Silver service',
      'Clack!',
      'Polished',
      'Impeccable',
    ],
    good: ['Stirring', 'Stainless', 'Well set'],
  },
}

/** What the house shouts when Grandeur is let go. */
export const unleashWords = (id: HeroInstrumentId) =>
  ({ triangle: 'Grandeur!', cowbell: 'More cowbell!', spoons: 'Extra gravy!' })[
    voice(id)
  ]

export const praise = (id: HeroInstrumentId, perfect: boolean, n: number) => {
  const list = PRAISE[voice(id)][perfect ? 'perfect' : 'good']
  return list[n % list.length]!
}
export const strayWord = (duringRest: boolean) =>
  duringRest ? 'The house gasps' : 'Unwritten'

const NUMBERS: Record<number, string> = {
  25: 'Twenty-five',
  50: 'Fifty',
  75: 'Seventy-five',
  100: 'One hundred',
  150: 'One hundred and fifty',
  200: 'Two hundred',
}
export function streakBanner(
  id: HeroInstrumentId,
  combo: number,
): string | null {
  const count = NUMBERS[combo]
  if (!count) return null
  const sound = { triangle: 'tings', cowbell: 'clonks', spoons: 'clacks' }
  return `${count} consecutive ${sound[voice(id)]}`
}

/** What to say while the player has nothing to play. */
export function restWords(
  seconds: number,
  longRest: boolean,
  elapsed: number,
  id: HeroInstrumentId = 'triangle',
): readonly [string, string] {
  if (longRest) {
    if (seconds < 2.6) return ['', '']
    const lines = [
      ['Rest', 'You have one note. This is not it.'],
      ['Rest', 'Stand with purpose.'],
      ['Rest', 'The violins are doing their best without you.'],
      ['Rest', 'Do not wave at anyone you know.'],
      ['Rest', `They paid to hear the ${voice(id)}.`],
      [
        'Soon',
        `Lift the ${id === 'spoons' ? 'spoons' : 'beater'}. Not that high.`,
      ],
      ['Breathe', 'Everyone is looking at you now.'],
    ] as const
    const at = Math.min(
      lines.length - 1,
      Math.floor((elapsed / (elapsed + seconds)) * lines.length),
    )
    return lines[at]!
  }
  return ['Rest', 'Hold your nerve.']
}

const REVIEWS: Record<Playable, readonly (readonly string[])[]> = {
  triangle: [
    ['“The triangle was present.”', 'The Evening Ting'],
    ['“At several points, metal was struck.”', 'The Evening Ting'],
    [
      '“A promising relationship with two of the three sides.”',
      'Percussion Quarterly',
    ],
    ['“I forgot there were violins.”', 'The Evening Ting'],
    [
      '“I wept at the base. I wept at the left side. I had to be helped from the right.”',
      'Percussion Quarterly',
    ],
    [
      '“There was music before tonight. We may now stop looking into it.”',
      'The Evening Ting',
    ],
  ],
  cowbell: [
    ['“The cows have asked not to be associated.”', 'Barn & Stage'],
    ['“It was certainly a cowbell.”', 'Barn & Stage'],
    ['“More was requested. Some more was supplied.”', 'The Daily Clonk'],
    ['“The herd moved as one.”', 'Barn & Stage'],
    [
      '“I have got a fever, and I would like it left alone.”',
      'The Daily Clonk',
    ],
    [
      '“Enough cowbell. I never thought I would write those words.”',
      'The Daily Clonk',
    ],
  ],
  spoons: [
    [
      '“Two spoons were brought out. Two spoons were put away.”',
      'The Silver Drawer',
    ],
    ['“The knee is expected to recover.”', 'The Silver Drawer'],
    ['“I came for the soup. I stayed for some of it.”', 'Cutlery & Stage'],
    ['“My own cutlery will no longer look at me.”', 'The Silver Drawer'],
    [
      '“I have eaten with spoons all my life. I see now that I was wasting their time.”',
      'Cutlery & Stage',
    ],
    [
      '“The forks have issued a statement conceding the evening.”',
      'The Silver Drawer',
    ],
  ],
}
export const reviewFor = (id: HeroInstrumentId, stars: HeroStars) =>
  REVIEWS[voice(id)][stars]!

export function longRestReview(
  hit: boolean,
  perfect: boolean,
  strays: number,
): readonly string[] {
  if (!hit)
    return [
      '“We waited. Nothing came. It was the bravest silence I have ever heard.”',
      'The Evening Ting',
    ]
  if (strays > 0)
    return [
      '“One perfect note, and a few we agreed not to discuss.”',
      'The Evening Ting',
    ]
  return perfect
    ? [
        '“One note. Five stars. My life now has a before and an after.”',
        'The Evening Ting',
      ]
    : [
        '“A hair off centre, like all great love affairs.”',
        'Percussion Quarterly',
      ]
}

export const LOADING_LINES = [
  'Polishing all three sides',
  'Tuning a thing that cannot be tuned',
  'Asking the violins to keep it down',
  'Seating six hundred triangle enthusiasts',
  'Pressing the cape',
  'Waxing the moustache',
  'Counting the spoons, and counting them again',
] as const
