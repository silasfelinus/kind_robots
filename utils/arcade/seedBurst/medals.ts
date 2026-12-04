import type { PlotData } from './plots'

export const FULL_BLOOM = 1
export const NO_BONKS = 2
export const SWIFT_GATE = 4
export const ALL_MEDALS = FULL_BLOOM | NO_BONKS | SWIFT_GATE

export type PlotMedals = Record<string, number>

export function plotMedals(
  plot: PlotData,
  inBloom: number,
  bonks: number,
  remaining: number,
): number {
  if (plot.bonus || plot.boss) return 0
  return (
    (inBloom === 100 ? FULL_BLOOM : 0) |
    (bonks === 0 ? NO_BONKS : 0) |
    (remaining > plot.time * 30 ? SWIFT_GATE : 0)
  )
}

export function readPlotMedals(
  raw: unknown,
  plots: readonly PlotData[],
): PlotMedals {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const values = raw as Record<string, unknown>
  const result: PlotMedals = {}
  for (const plot of plots) {
    const value = values[plot.id]
    if (
      typeof value === 'number' &&
      Number.isInteger(value) &&
      value > 0 &&
      value <= ALL_MEDALS
    )
      result[plot.id] = value
  }
  return result
}
