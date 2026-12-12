import { MAX_RANDOM_BATCH } from './artRandomBatch'

const TARGET_TYPES = [
  'character',
  'scenario',
  'reward',
  'dream',
  'location',
  'bot',
  'project',
  'facet',
  'resource',
] as const
export type DreamArtSetTarget = (typeof TARGET_TYPES)[number]

function id(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value > 0 &&
    value <= 2147483647
  )
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid Art Set attachment.')
  return value as Record<string, unknown>
}

export function parseDreamArtSetAttachment(value: unknown) {
  const raw = record(value)
  const targetType = TARGET_TYPES.find((type) => type === raw.targetType)
  if (
    Object.keys(raw).some(
      (key) => !['targetType', 'targetId', 'ordinals'].includes(key),
    ) ||
    !targetType ||
    !id(raw.targetId) ||
    !Array.isArray(raw.ordinals) ||
    !raw.ordinals.length ||
    raw.ordinals.length > MAX_RANDOM_BATCH ||
    raw.ordinals.some((n) => !id(n) || n > 50)
  )
    throw new Error('Invalid Art Set attachment.')
  return {
    targetType,
    targetId: raw.targetId,
    ordinals: [...new Set(raw.ordinals as number[])].sort((a, b) => a - b),
  }
}

type ScopedRecord = {
  userId?: number | null
  isActive?: unknown
  isPublic?: unknown
  isMature?: unknown
}

/** No admin override, no automatic reclassification or cross-owner edits.
 * Exact flags also avoid leaking private image metadata in public galleries. */
export function dreamArtSetAttachmentAllowed(
  ownerId: number,
  scope: { isPublic: boolean; isMature: boolean },
  row: ScopedRecord | null | undefined,
): boolean {
  return (
    !!row &&
    row.userId === ownerId &&
    row.isActive === true &&
    row.isPublic === scope.isPublic &&
    row.isMature === scope.isMature
  )
}

export function dreamArtSetCompletionMatches(
  job: { status: string; artImageId: number | null; payload: string },
  setId: number,
  ordinal: number,
  requestKey: string,
): boolean {
  if (job.status !== 'DONE' || !id(job.artImageId)) return false
  try {
    const payload = record(JSON.parse(job.payload))
    const tag = record(payload.dreamArtSet)
    return (
      tag.id === setId &&
      tag.ordinal === ordinal &&
      payload.requestKey === requestKey
    )
  } catch {
    return false
  }
}
