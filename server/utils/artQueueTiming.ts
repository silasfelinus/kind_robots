export function seconds(from?: Date | null, to?: Date | null): number | null {
  if (!from || !to) return null
  const value = (to.getTime() - from.getTime()) / 1000
  return value >= 0 ? Math.round(value * 10) / 10 : null
}

export function median(values: number[]): number | null {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  const value =
    sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
  return Math.round(value * 10) / 10
}

export type ArtQueueTimingRow = {
  createdAt: Date
  claimedAt?: Date | null
  updatedAt?: Date | null
}

export function completedTiming(rows: readonly ArtQueueTimingRow[]) {
  const renderSeconds = rows
    .map((job) => seconds(job.claimedAt, job.updatedAt))
    .filter((value): value is number => value !== null)
  const waitSeconds = rows
    .map((job) => seconds(job.createdAt, job.claimedAt))
    .filter((value): value is number => value !== null)
  return {
    sampled: renderSeconds.length,
    medianRenderSeconds: median(renderSeconds),
    medianWaitSeconds: median(waitSeconds),
  }
}
