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

export type DailyDreamSharedPitch = { id: number; title: string; body: string }

export type DailyDreamSharedOutput = {
  kind: DailyDreamOutputKind
  status: DailyDreamOutputStatus
  pitches: DailyDreamSharedPitch[]
  chosenPitchId: number | null
  creation: { entityType: string; entityId: number } | null
}

export type DailyDreamSharedCard = {
  id: number
  status: SharedStatus
  isMature: boolean
  submittedAt: string
  by: string | null
  direction: string
  outputs: DailyDreamSharedOutput[]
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
  input?: unknown
  User?: { username: string | null } | null
  Outputs: readonly {
    kind: string
    status: string
    pitchRound?: number
    selectedPitchId?: number | null
    entityType?: string | null
    entityId?: number | null
    Pitches?: readonly {
      id: number
      round: number
      title: string
      body: string
    }[]
  }[]
}

/** Explicit summary projection: never spread database rows or output rows.
 * A submitted public request shares its direction and current-round pitches
 * so Family members can react (Silas, 2026-12-13). References, the owner's
 * selection comments and leases stay private. */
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
    const kind = DAILY_DREAM_OUTPUT_KINDS.find((value) => value === output.kind)
    if (kind && isDailyDreamOutputStatus(output.status)) {
      const round = output.pitchRound ?? 0
      const pitches = (output.Pitches ?? [])
        .filter((pitch) => round > 0 && pitch.round === round)
        .map((pitch) => ({
          id: pitch.id,
          title: pitch.title.slice(0, 160),
          body: pitch.body.slice(0, 1200),
        }))
      outputs.push({
        kind,
        status: output.status,
        pitches,
        chosenPitchId: pitches.some(
          (pitch) => pitch.id === output.selectedPitchId,
        )
          ? (output.selectedPitchId ?? null)
          : null,
        creation:
          output.entityType &&
          output.entityId &&
          ['RENDERING', 'DELIVERED'].includes(output.status)
            ? { entityType: output.entityType, entityId: output.entityId }
            : null,
      })
    }
  }
  return {
    id: row.id,
    status,
    isMature: row.isMature,
    submittedAt: row.submittedAt.toISOString(),
    by: row.User?.username ?? null,
    direction: sharedDirection(row.input),
    outputs,
  }
}

function sharedDirection(input: unknown): string {
  const value =
    input && typeof input === 'object' && 'sharedDirection' in input
      ? (input as { sharedDirection: unknown }).sharedDirection
      : ''
  return typeof value === 'string' ? value.trim().slice(0, 400) : ''
}
