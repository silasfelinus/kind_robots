// What Herman thinks, what the hall is told, what the triangle is told, and
// what the papers said.

import { lineFor } from './line'
import type { NamPlace } from './night'
import type { EndingId } from './stakes'

const thinks = lineFor('herman')
const calls = lineFor('announcer', 1)

/**
 * What Herman thinks, and from the fifth interlude on, what he says. A man
 * keeping himself in order; he has no idea that any of it is funny.
 */
export const HERMAN = {
  pre2: thinks('pre-2', 'Beater. Spare beater. Clean shirt.', 0.6),
  pre3: thinks('pre-3', 'Nobody here has to know. It is only a triangle.', 0.6),
  debut1: thinks('debut-1', 'Thirteen notes. You practised.', 0.6),
  debut4: thinks('debut-4', 'They heard that at the back.', 0.6),
  debut2: thinks('debut-2', 'That was a cough. Somebody coughed.', 0.7),
  debut5: thinks('debut-5', 'Leaves. There are no leaves in here.', 0.7),
  debut3: thinks('debut-3', 'Who turned the lights down?', 0.8),
  water2: thinks('water-2', 'The shirt is rented.', 0.8),
  marsh5: thinks(
    'marsh-5',
    'There is a red velvet seat in the water. Fine.',
    0.7,
  ),
  road2: thinks('road-2', 'That is not a light.', 0.7),
  village3: thinks(
    'village-3',
    'The exits are at the back of the hall. The hall is on fire.',
    0.6,
  ),
  village4: thinks('village-4', 'Page four. Where is page four?', 0.6),
  edge2: thinks('edge-2', 'I can see the exit sign.', 0.8),
  dark4: thinks('dark-4', 'Shoot at the dark. Only the dark.', 0.6),
  dark5: thinks('dark-5', 'Was that the drums?', 0.6),
  answer2: thinks('answer-2', 'Strings.', 0.5),
  answer4: thinks('answer-4', 'No.', 0.5),
  answer6: thinks('answer-6', 'Carnegie Hall.', 0.3),
  end5: thinks('end-5', 'It says cannon. It is written in the score.', 0.5),
  end6: thinks('end-6', 'Everybody is still here.', 0.5),
  home2: thinks('home-2', 'You said I could.', 0),
  home2b: thinks('home-2b', 'I ducked.', 0),
  home2c: thinks('home-2c', 'You asked me to.', 0),
  home2d: thinks('home-2d', 'I thought they were leaving.', 0),
  home2e: thinks('home-2e', 'You asked me to stop.', 0),
  home4: thinks('home-4', 'I kept you a seat. Row F.', 0),
  home6: thinks(
    'home-6',
    'I made a noise. Out there. I always thought it was me.',
    0,
    0.8,
    0.9,
  ),
  home8: thinks('home-8', 'You also told me to run.', 0),
  home10: thinks('home-10', 'Thirteen notes.', 0),
  home12: thinks('home-12', 'Good night, Sully.', 0),
} as const

/** The grandest voice in New York. Never amused. */
export const ANNOUNCER = {
  pre1: calls(
    'pre-1',
    'Five minutes, please. Five minutes. The triangle is in the building.',
    0,
  ),
  pre4: calls(
    'pre-4',
    'Ladies and gentlemen. Strings, by the orchestra. Brass, by the orchestra.',
    0,
  ),
  pre5: calls('pre-5', 'On the triangle. Herman.', 0, 1, 0.75),
  bow1: calls('bow-1', 'Ladies and gentlemen. The triangle.', 0),
  bow2: calls('bow-2', 'Ladies and gentlemen. That was the triangle.', 0),
  bow3: calls('bow-3', 'Ladies and gentlemen. You may sit down.', 0),
  stop1: calls(
    'stop-1',
    'One moment, please. The triangle is collecting himself.',
    0,
  ),
  stop2: calls(
    'stop-2',
    'The orchestra will go back. The triangle will go with it.',
    0,
  ),
  debut: calls('act-1', 'The debut. Tchaikovsky, with triangle.', 0),
  quiet: calls(
    'act-2',
    'Not a sound. Grieg, with triangle, against advice.',
    0,
  ),
  marsh: calls(
    'act-3',
    'The marsh. Tchaikovsky, with triangle, held above the water.',
    0,
  ),
  village: calls('act-4', 'The village. Verdi, with triangle.', 0),
  perimeter: calls(
    'act-5',
    'Into the dark. Wagner, with triangle, at nobody.',
    0,
  ),
  finale: calls(
    'act-6',
    'Every cannon. Tchaikovsky, with sixteen cannon. And triangle.',
    0,
  ),
  encore: calls('encore-1', 'The house has asked for the triangle again.', 0),
  encore2: calls(
    'encore-2',
    'Thank you. There is no more triangle. Good night.',
    0,
  ),
} as const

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
/** Each step up, while he keeps time. */
const GLOWS = ['Warming', 'Ringing', 'Radiant', 'Incandescent'] as const
const CLEARED = ['Clear', 'Missed him', 'Not today', 'Still here'] as const
const FLINCHED = ['Flinch', 'Too close', 'Breathe'] as const

const pick = (words: readonly string[], n: number) => words[n % words.length]!

export const quietWord = (n: number) => pick(QUIET, n)
export const hitWord = (place: NamPlace, n: number) =>
  pick(HITS[place] ?? QUIET, n)
export const extraWord = (n: number) => pick(EXTRA, n)
export const helpedWord = (n: number) => pick(HELPED, n)
export const glowWord = (step: number) => pick(GLOWS, step - 1)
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
/** For a night that he left with the curtain down. */
const UNFINISHED = [
  '“The triangle is resting. It has been promised for tomorrow.”',
  'The Evening Bandstand, page nine',
] as const
export const nightReview = (
  stars: number,
  ending?: EndingId,
): readonly [string, string] =>
  ending === 'curtain' ? UNFINISHED : REVIEWS[Math.min(5, Math.max(0, stars))]!

/** What each way the night can end is called. */
export const ENDING_NAMES: Record<EndingId, string> = {
  curtain: 'The curtain came down',
  quiet: 'Not one sound',
  polite: 'Polite applause',
  warm: 'Everybody stayed',
  standing: 'They stood up',
  encore: 'They asked for more',
}
