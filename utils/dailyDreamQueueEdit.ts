import type { DailyDreamRequestInput } from './dailyDreamRequest'

export function dailyDreamWaitingStatus(status: string) {
  return status === 'QUEUED' || status === 'QUEUED_FOR_CREATION'
}
export function dailyDreamCanEditQueued(row: {
  status: string
  attempts?: number
  input: DailyDreamRequestInput
  Outputs?: readonly {
    pitchRound: number
    entityId: number | null
    selectedPitchId: number | null
  }[]
}) {
  return (
    dailyDreamWaitingStatus(row.status) &&
    row.attempts === 0 &&
    !!row.Outputs?.length &&
    row.Outputs.length === row.input.outputs.length &&
    row.Outputs.every(
      (output) =>
        output.pitchRound === 0 &&
        output.entityId === null &&
        output.selectedPitchId === null,
    )
  )
}

/** Existing output receipts and the stage are immutable once submitted. */
export function dailyDreamSameQueuedShape(
  before: DailyDreamRequestInput,
  after: DailyDreamRequestInput,
) {
  return (
    before.pitchCount === after.pitchCount &&
    before.outputs.length === after.outputs.length &&
    before.outputs.every(
      (output, index) =>
        output.key === after.outputs[index]?.key &&
        output.kind === after.outputs[index]?.kind,
    )
  )
}

type LaneRow = {
  id: number
  userId: number
  status: string
  provider?: string
  queuePosition?: number
  input: { provider: string }
}
export function dailyDreamQueueNeighbor<T extends LaneRow>(
  row: T,
  rows: readonly T[],
  direction: 'earlier' | 'later',
): T | undefined {
  if (
    !dailyDreamWaitingStatus(row.status) ||
    !Number.isInteger(row.queuePosition) ||
    row.queuePosition! < 1
  )
    return
  const lane = rows.filter(
    (item) =>
      item.id !== row.id &&
      item.userId === row.userId &&
      item.status === row.status &&
      (item.provider ?? item.input.provider) ===
        (row.provider ?? row.input.provider) &&
      Number.isInteger(item.queuePosition) &&
      item.queuePosition! > 0 &&
      (direction === 'earlier'
        ? item.queuePosition! < row.queuePosition!
        : item.queuePosition! > row.queuePosition!),
  )
  return lane.sort((a, b) =>
    direction === 'earlier'
      ? b.queuePosition! - a.queuePosition!
      : a.queuePosition! - b.queuePosition!,
  )[0]
}
export function parseDailyDreamSwap(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid queue swap.')
  const raw = value as Record<string, unknown>
  if (
    Object.keys(raw).some((k) => k !== 'otherId' && k !== 'otherRevision') ||
    ![raw.otherId, raw.otherRevision].every(
      (v) =>
        typeof v === 'number' &&
        Number.isSafeInteger(v) &&
        v > 0 &&
        v <= 2147483647,
    )
  )
    throw new Error('Invalid queue swap.')
  return {
    otherId: raw.otherId as number,
    otherRevision: raw.otherRevision as number,
  }
}
