// Scoring shared by every Kind Band hero game: the sax and accordion trainers
// on the Band Stage, and Triangle Hero in VR and on the Kind Robots Play page.
// Timing windows, points, the combo multiplier and the tally live here once.
// Pure and deterministic; no renderer, no clock of its own.

export type Judgement = 'perfect' | 'good' | 'miss'

export const WINDOWS = { perfect: 0.07, good: 0.14 } as const
export const POINTS = { perfect: 100, good: 50 } as const

/** Combo length that earns the next multiplier step. */
export const COMBO_STEP = 8
export const MAX_MULTIPLIER = 4

export const multiplier = (combo: number) =>
  Math.min(MAX_MULTIPLIER, 1 + Math.floor(combo / COMBO_STEP))

/** How a hit this many seconds off the note counts; undefined is no hit. */
export function judgementFor(error: number): Judgement | undefined {
  const off = Math.abs(error)
  if (off <= WINDOWS.perfect) return 'perfect'
  if (off <= WINDOWS.good) return 'good'
  return undefined
}

export type Tally = {
  score: number
  combo: number
  bestCombo: number
  counts: Record<Judgement, number>
}

export const emptyTally = (): Tally => ({
  score: 0,
  combo: 0,
  bestCombo: 0,
  counts: { perfect: 0, good: 0, miss: 0 },
})

/** The tally after one judged note; `boost` doubles the points while a game's bonus is on. */
export function applyJudgement(
  tally: Tally,
  judgement: Judgement,
  boost = 1,
): Tally {
  const counts = { ...tally.counts, [judgement]: tally.counts[judgement] + 1 }
  if (judgement === 'miss') return { ...tally, counts, combo: 0 }
  const combo = tally.combo + 1
  return {
    counts,
    combo,
    bestCombo: Math.max(tally.bestCombo, combo),
    score: tally.score + POINTS[judgement] * multiplier(tally.combo) * boost,
  }
}

/** Accuracy from 0 to 1: a Good counts half. */
export const accuracyOf = (tally: Tally, total: number) =>
  (tally.counts.perfect + tally.counts.good * 0.5) / (total || 1)
