// /utils/monstressConvention/achievements.ts
//
// MONSTRIQUE achievements (utils/achievements/catalog/main/
// monstress-convention.ts). Both case stores call achievementsFor(prev, next)
// from commit(), so an achievement is earned by the action that changed the
// case, never by loading a save. Nothing here depends on mature-only content:
// the general edition can earn every one.

import {
  CHAPTER_ONE_ENDINGS,
  KIT_ENDINGS,
  SCORE_TABLE,
  type CaseEnding,
  type CaseState,
} from './prologue'
import { CHAPTER_ONE_BANTER, idolArcComplete } from './romance'

const FLAG_ACHIEVEMENTS: ReadonlyArray<readonly [string, string]> = [
  ['odette-hired-us', 'monstress-convention-dead-client'],
  ['double-murder-discovered', 'monstress-convention-room-205'],
  ['fangs-returned', 'monstress-convention-rental-fangs'],
  ['violet-paid', 'monstress-convention-bill-squared'],
  ['billboard-shot', 'monstress-convention-billboard'],
  ['reel-running', 'monstress-convention-midnight-matinee'],
  ['invoice-returned', 'monstress-convention-credit-due'],
  ['records-hosed', 'monstress-convention-hosed-gold'],
  ['billing-1963', 'monstress-convention-second-on-the-bill'],
  ['masters-returned', 'monstress-convention-do-not-credit'],
  ['marta-cleared', 'monstress-convention-night-manager-cleared'],
]

const EVIDENCE_ACHIEVEMENTS: ReadonlyArray<readonly [string, string]> = [
  ['ice-timing', 'monstress-convention-ice-timing'],
  ['fan-exonerated', 'monstress-convention-not-the-fan'],
  ['knife-prop-mark', 'monstress-convention-prop-mark'],
  // The camera-and-fangs close-up is the case's one working combination.
  ['fangs-detail', 'monstress-convention-combiner'],
  ['sleeve-face', 'monstress-convention-scratched-sleeve'],
  ['lagoon-lass', 'monstress-convention-talent-share'],
  ['pawned-hexblade', 'monstress-convention-number-three'],
  ['no-shade', 'monstress-convention-no-shade'],
  ['hexblade-tally', 'monstress-convention-five-knives-counted'],
  ['nice-wig', 'monstress-convention-nice-wig'],
]

/**
 * One badge per filed ending. MONSTRIQUE runs past the thirty-badge main-game
 * cap on a per-game allowance (gameAchievements.ts) so the finale's five
 * endings each have one.
 */
const ENDING_ACHIEVEMENTS: Readonly<Partial<Record<CaseEnding, string>>> = {
  'lead-earned': 'monstress-convention-ending-lead',
  'fifth-hexblade': 'monstress-convention-ending-hexblade',
  'five-knives': 'monstress-convention-ending-five-knives',
  'real-laguna': 'monstress-convention-ending-real-laguna',
  'on-camera': 'monstress-convention-ending-on-camera',
  'little-miss-nobody': 'monstress-convention-ending-little-miss-nobody',
  'last-call': 'monstress-convention-ending-last-call',
  'miss-somebody': 'monstress-convention-ending-somebody',
  'miss-scapegoat': 'monstress-convention-ending-scapegoat',
  'headline-too-early': 'monstress-convention-ending-too-early',
  'ten-percent': 'monstress-convention-ending-ten-percent',
}

/**
 * Every ending, all of them filed stories: "Every Front Page" asks for all of
 * them (Chapter One's convention lead and full file, Chapter Two's five
 * knives, Chapter Three's real Laguna, Chapter Four's empty chair, Chapter
 * Five's empty stool and the finale's five front pages), every ending the scrapbook lists. "Both Sides of the Story" asks for both Chapter
 * One filings.
 */
export const MONSTRIQUE_ENDINGS: CaseEnding[] = [...KIT_ENDINGS]
const chapterOneEnding = (ending: CaseEnding | null): boolean =>
  !!ending && CHAPTER_ONE_ENDINGS.includes(ending)

const GENERAL_ROWS = SCORE_TABLE.filter((row) => !row.mature)

/** The case score counting only what the general edition can earn. */
export function generalCaseScore(state: CaseState): number {
  return GENERAL_ROWS.reduce(
    (sum, row) =>
      state.evidence.includes(row.key) || state.flags.includes(row.key)
        ? sum + row.points
        : sum,
    0,
  )
}

export const GENERAL_MAX_SCORE = GENERAL_ROWS.reduce(
  (sum, row) => sum + row.points,
  0,
)

/** Every achievement this case state shows the player has earned. */
function earnedBy(state: CaseState): Set<string> {
  const codes = new Set<string>()
  for (const [flag, code] of FLAG_ACHIEVEMENTS)
    if (state.flags.includes(flag)) codes.add(code)
  for (const [key, code] of EVIDENCE_ACHIEVEMENTS)
    if (state.evidence.includes(key)) codes.add(code)
  if (state.flags.includes('odette-met') && state.flags.includes('violet-met'))
    codes.add('monstress-convention-both-witnesses')
  if (
    state.asked.some((entry) => entry.startsWith('iris:')) &&
    state.asked.some((entry) => entry.startsWith('nico:'))
  )
    codes.add('monstress-convention-tag-team')
  if (state.room === 'convention-center')
    codes.add('monstress-convention-convention')
  // Side content, all of it general-safe and earnable with romance hidden.
  if (
    state.flags.includes('friend-violet') &&
    state.flags.includes('friend-odette')
  )
    codes.add('monstress-convention-good-company')
  if (idolArcComplete(state)) codes.add('monstress-convention-encore')
  if (CHAPTER_ONE_BANTER.every((id) => state.flags.includes(id)))
    codes.add('monstress-convention-running-commentary')
  if (state.ending) {
    const badge = ENDING_ACHIEVEMENTS[state.ending]
    if (badge) codes.add(badge)
    if (
      chapterOneEnding(state.ending) &&
      generalCaseScore(state) >= GENERAL_MAX_SCORE
    )
      codes.add('monstress-convention-full-file')
  }
  return codes
}

/**
 * Codes the action that turned `prev` into `next` newly earned. `endingsSeen`
 * is the endings this player's scrapbook holds after the action; endings the
 * game has retired never count.
 */
export function achievementsFor(
  prev: CaseState,
  next: CaseState,
  endingsSeen: readonly string[] = [],
): string[] {
  const before = earnedBy(prev)
  const earned = [...earnedBy(next)].filter((code) => !before.has(code))
  if (next.ending && next.ending !== prev.ending) {
    const seen = new Set(endingsSeen)
    if (
      chapterOneEnding(next.ending) &&
      CHAPTER_ONE_ENDINGS.every((ending) => seen.has(ending))
    )
      earned.push('monstress-convention-both-endings')
    if (MONSTRIQUE_ENDINGS.every((ending) => seen.has(ending)))
      earned.push('monstress-convention-all-endings')
  }
  return earned
}
