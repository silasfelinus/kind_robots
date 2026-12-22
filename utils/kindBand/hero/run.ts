// One performance: the chart, what has been struck so far, the house's mood
// and Grandeur, the bonus a player earns from golden passages and unleashes
// when the moment demands it. The caller supplies song time from its audio
// clock; nothing here keeps time or draws.
import {
  accuracyOf,
  applyJudgement,
  emptyTally,
  judgementFor,
  multiplier,
  POINTS,
  WINDOWS,
} from './scoring'
import type { Judgement, Tally } from './scoring'
import type { HeroChart, HeroNote } from './chart'

/** Grandeur needed to unleash it, and seconds a full measure lasts. */
export const GRANDEUR_READY = 0.5
export const GRANDEUR_SECONDS = 16
const GOLDEN_WORTH = 0.27
/** Points for each extra strike inside a roll, and the fastest that count. */
export const ROLL_POINTS = 20
const ROLL_GAP = 0.05
const MOOD = { perfect: 0.035, good: 0.02, miss: -0.05, stray: -0.015 } as const

export type StrikeOutcome =
  | {
      kind: 'hit'
      index: number
      judgement: Judgement
      early: boolean
      points: number
      goldenDone: boolean
    }
  | { kind: 'roll'; index: number; points: number }
  /** `ghost` strays fall inside a run of spoons and cost nothing. */
  | { kind: 'stray'; duringRest: boolean; ghost?: boolean }

export type HeroStars = 0 | 1 | 2 | 3 | 4 | 5

export type HeroResult = {
  score: number
  accuracy: number
  stars: HeroStars
  bestCombo: number
  counts: Tally['counts']
  total: number
  flawless: boolean
  strays: number
}

/** Longest quiet stretch, in seconds, that the house treats as a rest. */
const REST_GAP = 4

export class HeroRun {
  tally: Tally = emptyTally()
  readonly judged: (Judgement | null)[]
  /** The house's mood, 0 (crickets) to 1 (delirium). */
  mood = 0.45
  grandeur = 0
  unleashed = false
  strays = 0
  private cursor = 0
  private readonly goldenLeft: number[]
  private readonly goldenLost: boolean[]
  private lastTick = Number.NEGATIVE_INFINITY
  private rolling: { index: number; until: number; last: number } | null = null

  readonly chart: HeroChart
  /** Any strike counts for the one lane in play. */
  private readonly oneLane: boolean

  constructor(chart: HeroChart) {
    this.chart = chart
    this.judged = chart.notes.map(() => null)
    this.oneLane = chart.lanes.length === 1
    this.goldenLeft = Array.from({ length: chart.goldenCount }, () => 0)
    this.goldenLost = this.goldenLeft.map(() => false)
    for (const note of chart.notes)
      if (note.golden >= 0) this.goldenLeft[note.golden]!++
  }

  get multiplier() {
    return multiplier(this.tally.combo) * (this.unleashed ? 2 : 1)
  }
  get finished() {
    return this.cursor >= this.chart.notes.length
  }
  /** Seconds to the next unplayed note. */
  untilNext(at: number): number {
    const next = this.chart.notes[this.cursor]
    return next ? next.time - at : Number.POSITIVE_INFINITY
  }
  isGoldenAlive(golden: number) {
    return golden >= 0 && !this.goldenLost[golden]
  }
  /** The roll sounding at `at`, if the player caught it. */
  rollingNote(at: number): number {
    return this.rolling && at <= this.rolling.until ? this.rolling.index : -1
  }

  /** Whether a note in this lane is close enough to be struck now. */
  awaits(lane: number, at: number): boolean {
    for (let i = this.cursor; i < this.chart.notes.length; i++) {
      const note = this.chart.notes[i]!
      if (note.time - at > WINDOWS.good) return false
      if (
        !this.judged[i] &&
        (this.oneLane || note.lane === lane) &&
        Math.abs(note.time - at) <= WINDOWS.good
      )
        return true
    }
    return false
  }

  private settle(index: number, judgement: Judgement): boolean {
    this.judged[index] = judgement
    this.tally = applyJudgement(this.tally, judgement, this.unleashed ? 2 : 1)
    this.mood = Math.min(1, Math.max(0, this.mood + MOOD[judgement]))
    const golden = this.chart.notes[index]!.golden
    while (this.judged[this.cursor]) this.cursor++
    if (golden < 0) return false
    if (judgement === 'miss') {
      this.goldenLost[golden] = true
      return false
    }
    this.goldenLeft[golden]!--
    if (this.goldenLeft[golden] !== 0 || this.goldenLost[golden]) return false
    this.grandeur = Math.min(1, this.grandeur + GOLDEN_WORTH)
    return true
  }

  strike(lane: number, at: number): StrikeOutcome {
    this.tick(at)
    const notes = this.chart.notes
    let best = -1
    let bestError = Number.POSITIVE_INFINITY
    for (let i = this.cursor; i < notes.length; i++) {
      const note = notes[i]!
      if (note.time - at > WINDOWS.good) break
      if (this.judged[i] || (!this.oneLane && note.lane !== lane)) continue
      const error = Math.abs(note.time - at)
      if (error <= WINDOWS.good && error < bestError) {
        best = i
        bestError = error
      }
    }
    if (best >= 0) {
      const note = notes[best]!
      const judgement = judgementFor(bestError)!
      const before = this.tally.score
      const goldenDone = this.settle(best, judgement)
      if (note.roll > 0)
        this.rolling = { index: best, until: note.time + note.roll, last: at }
      return {
        kind: 'hit',
        index: best,
        judgement,
        early: at < note.time,
        points: this.tally.score - before,
        goldenDone,
      }
    }
    const rolling = this.rolling
    if (rolling && at <= rolling.until) {
      if (at - rolling.last < ROLL_GAP)
        return { kind: 'roll', index: rolling.index, points: 0 }
      rolling.last = at
      const points = ROLL_POINTS * this.multiplier
      this.tally = { ...this.tally, score: this.tally.score + points }
      return { kind: 'roll', index: rolling.index, points }
    }
    const lately = this.cursor ? at - notes[this.cursor - 1]!.time : Infinity
    if (Math.min(lately, this.untilNext(at)) < (this.chart.ghosts ?? 0))
      return { kind: 'stray', duringRest: false, ghost: true }
    this.strays++
    const duringRest = this.untilNext(at) > REST_GAP
    this.mood = Math.max(0, this.mood + MOOD.stray * (duringRest ? 6 : 1))
    this.tally = { ...this.tally, combo: 0 }
    return { kind: 'stray', duringRest }
  }

  /**
   * One more rattle of the roll the player is holding on to. It never reaches
   * for the next note; false once the roll is over or was never caught.
   */
  rattle(at: number): boolean {
    const rolling = this.rolling
    if (!rolling || at > rolling.until) return false
    if (at - rolling.last < ROLL_GAP) return true
    rolling.last = at
    const points = ROLL_POINTS * this.multiplier
    this.tally = { ...this.tally, score: this.tally.score + points }
    return true
  }

  /** Moves time on: unplayed notes behind the line become misses. Returns them. */
  tick(at: number): number[] {
    const missed: number[] = []
    const notes = this.chart.notes
    for (let i = this.cursor; i < notes.length; i++) {
      if (at - notes[i]!.time <= WINDOWS.good) break
      if (this.judged[i]) continue
      missed.push(i)
    }
    for (const index of missed) this.settle(index, 'miss')
    if (this.unleashed && Number.isFinite(this.lastTick)) {
      this.grandeur -= Math.max(0, at - this.lastTick) / GRANDEUR_SECONDS
      if (this.grandeur <= 0) {
        this.grandeur = 0
        this.unleashed = false
      }
    }
    this.lastTick = Math.max(this.lastTick, at)
    return missed
  }

  /** Spends Grandeur: double points until it runs out. */
  unleash(): boolean {
    if (this.unleashed || this.grandeur < GRANDEUR_READY) return false
    this.unleashed = true
    this.mood = Math.min(1, this.mood + 0.2)
    return true
  }

  result(): HeroResult {
    const total = this.chart.notes.length
    const accuracy = accuracyOf(this.tally, total)
    return {
      score: this.tally.score,
      accuracy,
      stars: starsFor(accuracy),
      bestCombo: this.tally.bestCombo,
      counts: this.tally.counts,
      total,
      flawless: total > 0 && this.tally.counts.miss === 0 && this.finished,
      strays: this.strays,
    }
  }
}

export function starsFor(accuracy: number): HeroStars {
  if (accuracy >= 0.95) return 5
  if (accuracy >= 0.85) return 4
  if (accuracy >= 0.7) return 3
  if (accuracy >= 0.5) return 2
  return accuracy >= 0.25 ? 1 : 0
}

/** The most a note can be worth, for comparing scores across songs. */
export const topPoints = (note: HeroNote) =>
  POINTS.perfect * (note.golden >= 0 ? 2 : 1)

export type TitledInstrument = 'triangle' | 'cowbell' | 'spoons'

const TITLES: Record<TitledInstrument, readonly string[]> = {
  triangle: [
    'Holder of the Triangle',
    'Page Turner',
    'Second Triangle',
    'First Chair, Only Chair',
    'Virtuoso of the Third Side',
    'Ting Eternal',
  ],
  cowbell: [
    'Near a Cowbell',
    'Barn Regular',
    'Certified Clonker',
    'Head of the Herd',
    'Legend of the Pasture',
    'The One They Asked For',
  ],
  spoons: [
    'Setter of the Table',
    'Soup Adjacent',
    'Second Helping',
    'Keeper of the Good Cutlery',
    'Sovereign of the Knee',
    'The Sterling Thunder',
  ],
}

export const titleFor = (
  instrument: TitledInstrument,
  stars: HeroStars,
): string => TITLES[instrument][stars]!
