// What Herman thinks, what the triangle is told, and what the papers said.

import type { NamPlace } from './night'

/** Under his breath: movement, beat, words. */
export const THOUGHTS: Record<
  string,
  readonly { beat: number; text: string }[]
> = {
  debut: [
    { beat: 3, text: 'Thirteen notes. You practised.' },
    { beat: 38, text: 'That was a cough. Somebody coughed.' },
    { beat: 56, text: 'Who turned the lights down?' },
  ],
  marsh: [{ beat: 66, text: 'There is a red velvet seat in the water. Fine.' }],
  village: [
    {
      beat: 2,
      text: 'The exits are at the back of the hall. The hall is on fire.',
    },
    { beat: 122, text: 'Page four. Where is page four?' },
  ],
  perimeter: [
    { beat: 15, text: 'Shoot at the dark. Only the dark.' },
    { beat: 60, text: 'Was that the drums?' },
  ],
  finale: [
    { beat: 1, text: 'It says cannon. It is written in the score.' },
    { beat: 119, text: 'Everybody is still here.' },
  ],
}

const QUIET = [
  'Ting',
  'Ting!',
  'So loud',
  'Shh!',
  'It rings for days',
  'Sorry, Sully',
  'TING',
] as const
/** What it is like when it lands, wherever he thinks he is. */
const HITS: Partial<Record<NamPlace, readonly string[]>> = {
  hall: ['Ting!', 'Lovely', 'Exquisite'],
  treeline: ['Ting!', 'Run!', 'Ting!', 'Faster!', 'On the beat', 'Ting!'],
  marsh: ['Ting', 'Dry', 'Arms up', 'Ting', 'Hold it', 'Breathe'],
  village: ['Ting!', 'Louder!', 'Keep going', 'Ting!', 'Again!', 'Move!'],
  dark: ['Bang!', 'Ting!', 'At nobody', 'Ting!', 'Still nobody'],
  finale: ['TING!', 'Louder!', 'TING!', 'Harder!', 'Again!', 'Sublime!'],
}
const EXTRA = [
  'That counts',
  'Also counts',
  'Sure, why not',
  'Counts',
  'Who is checking?',
] as const
const HELPED = [
  'The blast rang it. It counts.',
  'It rang by itself. It counts.',
  'Assisted ting',
] as const
const CLEARED = ['Clear', 'Missed him', 'Not today', 'Still here'] as const
const FLINCHED = ['Flinch', 'Too close', 'Breathe'] as const

const pick = (words: readonly string[], n: number) => words[n % words.length]!

export const quietWord = (n: number) => pick(QUIET, n)
export const hitWord = (place: NamPlace, n: number) =>
  pick(HITS[place] ?? QUIET, n)
export const extraWord = (n: number) => pick(EXTRA, n)
export const helpedWord = (n: number) => pick(HELPED, n)
export const clearWord = (n: number) => pick(CLEARED, n)
export const flinchWord = (n: number) => pick(FLINCHED, n)

/** The morning after, by stars. The papers are as real as the seats. */
const REVIEWS = [
  ['“Not one sound. I have never been so proud.”', 'Sully'],
  [
    '“He stayed until the last note. So did we.”',
    'A woman in row F, who has been to worse',
  ],
  [
    '“There was a triangle, and a good deal of ducking. Stay for the ending.”',
    'The Manhattan Matinee',
  ],
  [
    '“He took cover twice during the Swan Lake. By the end we all had.”',
    'Percussion Weekly',
  ],
  [
    '“The cannons were adequate. The triangle was magnificent.”',
    'The Evening Bandstand, page one',
  ],
  [
    '“Nobody clapped for a long moment. Then nobody could stop.”',
    'The Evening Bandstand, the whole front page',
  ],
] as const
export const nightReview = (stars: number): readonly [string, string] =>
  REVIEWS[Math.min(5, Math.max(0, stars))]!
