import { isEnemyKind, type EnemyKind } from './enemies'
import type { RoundResult } from './run'
import { MAX_ROUND } from './run'
import { RING_THEMES, ringTheme } from './themes'

export const BHOP_GAME = 'bhop-ring'
export const BHOP_KEYS = {
  settings: 'kr-bhop-ring-settings-v1',
  progress: 'kr-bhop-ring-progress-v1',
  run: 'kr-bhop-ring-run-v1',
} as const

export type BhopSettings = {
  sensitivity: number
  cameraFov: number
  volume: number
  music: number
  /** null follows the device: on for touch, off for mouse. */
  easyStrafe: boolean | null
  /** null follows the device's reduced-motion setting. */
  calm: boolean | null
  /** Cover the whole screen while playing. */
  fullScreen: boolean
  theme: string
}

export const DEFAULT_BHOP_SETTINGS: BhopSettings = {
  sensitivity: 1,
  cameraFov: 75,
  volume: 0.6,
  music: 0.4,
  easyStrafe: null,
  calm: null,
  fullScreen: true,
  theme: RING_THEMES[0]!.id,
}

export type BhopProgress = {
  runs: number
  clears: number
  bestRound: number
  bestScore: number
  topSpeed: number
  bestChain: number
  /** Enemies drafted at least once, in the order they were met. */
  met: EnemyKind[]
}

export const NEW_BHOP_PROGRESS: BhopProgress = {
  runs: 0,
  clears: 0,
  bestRound: 0,
  bestScore: 0,
  topSpeed: 0,
  bestChain: 0,
  met: [],
}

const within = (value: unknown, low: number, high: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(high, Math.max(low, value))
    : fallback

const choice = (value: unknown) => (typeof value === 'boolean' ? value : null)

export function readBhopSettings(value: unknown): BhopSettings {
  const raw = (value ?? {}) as Partial<BhopSettings>
  const base = DEFAULT_BHOP_SETTINGS
  return {
    sensitivity: within(raw.sensitivity, 0.2, 3, base.sensitivity),
    cameraFov: within(raw.cameraFov, 60, 100, base.cameraFov),
    volume: within(raw.volume, 0, 1, base.volume),
    music: within(raw.music, 0, 1, base.music),
    easyStrafe: choice(raw.easyStrafe),
    calm: choice(raw.calm),
    fullScreen: choice(raw.fullScreen) ?? base.fullScreen,
    theme: ringTheme(raw.theme).id,
  }
}

export function readBhopProgress(value: unknown): BhopProgress {
  const raw = (value ?? {}) as Partial<BhopProgress>
  const count = (entry: unknown, high = 1e9) =>
    Math.floor(within(entry, 0, high, 0))
  return {
    runs: count(raw.runs),
    clears: count(raw.clears),
    bestRound: count(raw.bestRound, MAX_ROUND),
    bestScore: count(raw.bestScore),
    topSpeed: within(raw.topSpeed, 0, 1_000_000, 0),
    bestChain: count(raw.bestChain),
    met: Array.isArray(raw.met)
      ? [...new Set(raw.met.filter(isEnemyKind))]
      : [],
  }
}

/** Achievement keys a cleared round earns. */
export function clearAwards(
  result: RoundResult,
  roster: readonly EnemyKind[],
): string[] {
  const awards = ['middle']
  const { round, topSpeed, bestChain, seconds } = result
  if (bestChain >= 10) awards.push('ten-hops')
  if (topSpeed >= 35) awards.push('speed-20')
  if (topSpeed >= 55) awards.push('speed-30')
  if (seconds < 30) awards.push('seven-seconds')
  if (round >= 5) awards.push('round-5')
  if (round >= 10) awards.push('round-10')
  if (round >= 15) awards.push('round-15')
  if (round >= 20) awards.push('untouched')
  if (round >= 4 && seconds >= 90) awards.push('last-heart')
  if (roster.length >= 8) awards.push('bad-company')
  if (roster.length >= 4 && new Set(roster).size === 1) awards.push('one-kind')
  return awards
}
