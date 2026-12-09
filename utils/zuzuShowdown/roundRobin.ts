// /utils/zuzuShowdown/roundRobin.ts
//
// Zuzu Showdown balance round robin (conductor zuzu-showdown t-031). Plays CPU-vs-CPU matches through
// the same pure sim and CPU the game uses, over every fighter pair, both sides and a seed range, and
// tallies per-fighter and per-matchup wins, losses and draws. It reads the fighters and never tunes
// them: the baseline is whatever the roster ships (by default with the live showtimeFighter damage
// scale the stage applies). Everything is deterministic, so a report names its exact inputs (fighters,
// level, seeds, match count) and a digest of every match's final state hash; rerunning the same inputs
// on the same source must give the same digest. The CLI is utils/scripts/zuzuShowdownRoundRobin.ts.

import { showtimeFighter } from './combatTuning'
import { CPU_LEVELS, cpuInput, newCpu, type CpuLevel } from './cpu'
import { FIGHTERS } from './fighters'
import { ROUND_FRAMES, MAX_ROUNDS, createMatch, hashState, step } from './sim'
import type { FighterData, MatchState, RoundResult } from './types'

/** Hard stop per match: every round at full clock plus generous intro/KO slack. */
export const MATCH_FRAME_CAP = MAX_ROUNDS * (ROUND_FRAMES + 600)

export type RoundRobinOptions = {
  /** Fighter slugs, in report order. Defaults to the selectable roster. */
  fighters?: string[]
  level?: CpuLevel
  /** Inclusive seed range. */
  seedStart?: number
  seedEnd?: number
  /** Include mirror matches (they measure side bias, not fighter strength). */
  mirrors?: boolean
  /** Use the live showtimeFighter damage scale the stage applies (default true). */
  showtime?: boolean
}

export type MatchRecord = {
  p1: string
  p2: string
  seed: number
  /** 0 = P1, 1 = P2, 'draw' also covers a match that hit the frame cap. */
  winner: RoundResult
  wins: [number, number]
  frames: number
  capped: boolean
  hash: string
}

export type Tally = {
  wins: number
  losses: number
  draws: number
  matches: number
}

export type MatchupTally = {
  /** Unordered pair key "a|b" with a before b in report order. */
  pair: string
  a: string
  b: string
  aWins: number
  bWins: number
  draws: number
  matches: number
}

export type RoundRobinReport = {
  inputs: {
    fighters: string[]
    level: CpuLevel
    seedStart: number
    seedEnd: number
    mirrors: boolean
    showtime: boolean
  }
  matchCount: number
  cappedCount: number
  /** FNV-1a over every match record in play order: the replay contract. */
  digest: string
  fighters: Record<string, Tally & { winRate: number }>
  matchups: MatchupTally[]
  sides: { p1Wins: number; p2Wins: number; draws: number }
  matches: MatchRecord[]
}

function fnv1a(text: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

function resolve(slug: string, showtime: boolean): FighterData {
  const fighter = FIGHTERS.find((f) => f.slug === slug)
  if (!fighter) throw new Error(`unknown fighter: ${slug}`)
  return showtime ? showtimeFighter(fighter) : fighter
}

/**
 * One CPU-vs-CPU match. The match seed feeds the sim; each side's CPU gets its own seed derived from
 * it, so P1 and P2 never share a random stream.
 */
export function playMatch(
  p1: string,
  p2: string,
  seed: number,
  level: CpuLevel = 'hard',
  showtime = true,
): MatchRecord {
  const roster: [FighterData, FighterData] = [
    resolve(p1, showtime),
    resolve(p2, showtime),
  ]
  let s: MatchState = createMatch(roster, seed)
  let cpu0 = newCpu(level, seed * 2 + 1)
  let cpu1 = newCpu(level, seed * 2 + 2)
  let frames = 0
  while (s.phase !== 'over' && frames < MATCH_FRAME_CAP) {
    const a = cpuInput(cpu0, s, 0, roster)
    const b = cpuInput(cpu1, s, 1, roster)
    cpu0 = a.cpu
    cpu1 = b.cpu
    s = step(s, [a.input, b.input], roster)
    frames += 1
  }
  const capped = s.phase !== 'over'
  const winner: RoundResult = capped
    ? 'draw'
    : s.wins[0] > s.wins[1]
      ? 0
      : s.wins[1] > s.wins[0]
        ? 1
        : 'draw'
  return {
    p1,
    p2,
    seed,
    winner,
    wins: [s.wins[0], s.wins[1]],
    frames,
    capped,
    hash: hashState(s),
  }
}

/** Every ordered pair of the given fighters (both sides), optionally with mirrors. */
export function schedule(
  fighters: string[],
  mirrors: boolean,
): Array<[string, string]> {
  const out: Array<[string, string]> = []
  for (const a of fighters)
    for (const b of fighters) if (a !== b || mirrors) out.push([a, b])
  return out
}

export function runRoundRobin(
  options: RoundRobinOptions = {},
): RoundRobinReport {
  const fighters = options.fighters ?? FIGHTERS.map((f) => f.slug)
  const level = options.level ?? 'hard'
  const seedStart = options.seedStart ?? 1
  const seedEnd = options.seedEnd ?? seedStart
  const mirrors = options.mirrors ?? false
  const showtime = options.showtime ?? true
  if (!CPU_LEVELS.includes(level))
    throw new Error(`unknown CPU level: ${level}`)
  if (
    !Number.isInteger(seedStart) ||
    !Number.isInteger(seedEnd) ||
    seedEnd < seedStart
  )
    throw new Error(`bad seed range: ${seedStart}..${seedEnd}`)
  if (new Set(fighters).size !== fighters.length)
    throw new Error('duplicate fighter in the list')
  for (const slug of fighters) resolve(slug, false)

  const order = new Map(fighters.map((slug, i) => [slug, i]))
  const tallies: Record<string, Tally> = Object.fromEntries(
    fighters.map((slug) => [
      slug,
      { wins: 0, losses: 0, draws: 0, matches: 0 },
    ]),
  )
  const pairs = new Map<string, MatchupTally>()
  const sides = { p1Wins: 0, p2Wins: 0, draws: 0 }
  const matches: MatchRecord[] = []

  for (const [p1, p2] of schedule(fighters, mirrors)) {
    for (let seed = seedStart; seed <= seedEnd; seed += 1) {
      const m = playMatch(p1, p2, seed, level, showtime)
      matches.push(m)
      if (m.winner === 0) sides.p1Wins += 1
      else if (m.winner === 1) sides.p2Wins += 1
      else sides.draws += 1
      if (p1 === p2) continue
      const winnerSlug = m.winner === 0 ? p1 : m.winner === 1 ? p2 : null
      for (const slug of [p1, p2]) {
        const t = tallies[slug]!
        t.matches += 1
        if (winnerSlug === null) t.draws += 1
        else if (winnerSlug === slug) t.wins += 1
        else t.losses += 1
      }
      const [a, b] = order.get(p1)! < order.get(p2)! ? [p1, p2] : [p2, p1]
      const key = `${a}|${b}`
      const pair = pairs.get(key) ?? {
        pair: key,
        a,
        b,
        aWins: 0,
        bWins: 0,
        draws: 0,
        matches: 0,
      }
      pair.matches += 1
      if (winnerSlug === a) pair.aWins += 1
      else if (winnerSlug === b) pair.bWins += 1
      else pair.draws += 1
      pairs.set(key, pair)
    }
  }

  const digest = fnv1a(
    matches
      .map(
        (m) =>
          `${m.p1}>${m.p2}#${m.seed}:${m.winner}:${m.wins.join('-')}:${m.frames}:${m.hash}`,
      )
      .join('\n'),
  )
  return {
    inputs: { fighters, level, seedStart, seedEnd, mirrors, showtime },
    matchCount: matches.length,
    cappedCount: matches.filter((m) => m.capped).length,
    digest,
    fighters: Object.fromEntries(
      fighters.map((slug) => {
        const t = tallies[slug]!
        return [slug, { ...t, winRate: t.matches ? t.wins / t.matches : 0 }]
      }),
    ),
    matchups: [...pairs.values()],
    sides,
    matches,
  }
}

/** A plain-text table for the CLI and for pasting into a PR. */
export function formatReport(
  report: RoundRobinReport,
  sourceSha: string,
): string {
  const { inputs } = report
  const lines = [
    `Zuzu Showdown round robin @ ${sourceSha}`,
    `level=${inputs.level} seeds=${inputs.seedStart}..${inputs.seedEnd} mirrors=${inputs.mirrors} showtime=${inputs.showtime}`,
    `matches=${report.matchCount} capped=${report.cappedCount} digest=${report.digest}`,
    `sides: P1 ${report.sides.p1Wins} / P2 ${report.sides.p2Wins} / draw ${report.sides.draws}`,
    '',
    'fighter                 W    L    D   win%',
  ]
  const ranked = Object.entries(report.fighters).sort(
    ([, x], [, y]) => y.winRate - x.winRate,
  )
  for (const [slug, t] of ranked)
    lines.push(
      `${slug.padEnd(22)}${String(t.wins).padStart(4)} ${String(t.losses).padStart(4)} ${String(t.draws).padStart(4)}  ${(t.winRate * 100).toFixed(1).padStart(5)}`,
    )
  lines.push('', 'matchup                                   a-b-draw')
  for (const m of report.matchups)
    lines.push(
      `${`${m.a} vs ${m.b}`.padEnd(42)}${m.aWins}-${m.bWins}-${m.draws}`,
    )
  return lines.join('\n')
}
