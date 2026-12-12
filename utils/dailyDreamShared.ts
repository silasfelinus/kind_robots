import {
  DAILY_DREAM_OUTPUT_KINDS,
  type DailyDreamOutputKind,
} from './dailyDreamRequest'
import {
  isDailyDreamOutputStatus,
  type DailyDreamOutputStatus,
} from './dailyDreamLifecycle'

export const DAILY_DREAM_SHARED_STATUSES = [
  'QUEUED',
  'PITCHING',
  'AWAITING_SELECTION',
  'QUEUED_FOR_CREATION',
  'MATERIALIZING',
  'RENDERING',
  'DELIVERED',
  'FAILED',
] as const

type SharedStatus = (typeof DAILY_DREAM_SHARED_STATUSES)[number]

export type DailyDreamSharedCard = {
  id: number
  status: SharedStatus
  isMature: boolean
  submittedAt: string
  outputs: { kind: DailyDreamOutputKind; status: DailyDreamOutputStatus }[]
}

export type DailyDreamSharedPage = {
  items: DailyDreamSharedCard[]
  nextBefore: number | null
}

/** Restrict the query itself, not just the response. Public draft intent
 * does not constitute submission to the shared workshop. */
export function dailyDreamSharedWhere(showMature: boolean) {
  return {
    isPublic: true,
    submittedAt: { not: null },
    status: { in: [...DAILY_DREAM_SHARED_STATUSES] },
    User: { isActive: true },
    ...(showMature ? {} : { isMature: false }),
  }
}

type SharedSource = {
  id: number
  status: string
  isPublic: boolean
  isMature: boolean
  submittedAt: Date | null
  Outputs: readonly { kind: string; status: string }[]
}

/** Explicit summary projection: never spread database rows or output rows.
 * Directions, private references, pitches, comments and leases are not
 * shared, even if a request has public visibility. */
export function dailyDreamSharedCard(
  row: SharedSource,
  showMature: boolean,
): DailyDreamSharedCard | null {
  const status = DAILY_DREAM_SHARED_STATUSES.find(
    (value) => value === row.status,
  )
  if (
    !row.isPublic ||
    !status ||
    !row.submittedAt ||
    (row.isMature && !showMature)
  ) {
    return null
  }
  const outputs: DailyDreamSharedCard['outputs'] = []
  for (const output of row.Outputs) {
    const kind = DAILY_DREAM_OUTPUT_KINDS.find(
      (value) => value === output.kind,
    )
    if (kind && isDailyDreamOutputStatus(output.status)) {
      outputs.push({ kind, status: output.status })
    }
  }
  return {
    id: row.id,
    status,
    isMature: row.isMature,
    submittedAt: row.submittedAt.toISOString(),
    outputs,
  }
}
