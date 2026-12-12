/** Stable identity for a single frozen Art Set image, shared by dispatch and
 * status recovery. The namespace is reserved to the owner-scoped server path. */
export const DREAM_ART_SET_REQUEST_PREFIX = 'ddset:'

export function isDreamArtSetRequestKey(key: string | null): boolean {
  return (
    key !== null && key.toLowerCase().startsWith(DREAM_ART_SET_REQUEST_PREFIX)
  )
}

function positiveId(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value > 0 &&
    value <= 2147483647
  )
}

export function dreamArtSetRequestKey(setId: number, ordinal: number): string {
  if (!positiveId(setId) || !positiveId(ordinal) || ordinal > 50)
    throw new Error('Invalid Art Set image.')
  return DREAM_ART_SET_REQUEST_PREFIX + setId + ':' + ordinal
}

export function parseDreamArtSetDispatch(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid Art Set dispatch.')
  const raw = value as Record<string, unknown>
  if (
    Object.keys(raw).some(
      (key) => !['dreamArtSetId', 'ordinal', 'retryJobId'].includes(key),
    ) ||
    !positiveId(raw.dreamArtSetId) ||
    !positiveId(raw.ordinal) ||
    raw.ordinal > 50 ||
    (raw.retryJobId != null && !positiveId(raw.retryJobId))
  )
    throw new Error('Invalid Art Set dispatch.')
  return {
    setId: raw.dreamArtSetId,
    ordinal: raw.ordinal,
    retryJobId: (raw.retryJobId ?? null) as number | null,
  }
}

/** An ordinary resubmit returns even a failed receipt. Only an explicit
 * retry of the latest terminal failure can create a replacement. Replaying
 * an older retry after a lost response returns the newer receipt instead. */
export function dreamArtSetReceiptDecision(
  latest: { id: number; status: string } | null,
  retryJobId: number | null,
): 'create' | 'reuse' | 'conflict' {
  if (!latest) return retryJobId === null ? 'create' : 'conflict'
  if (
    retryJobId === latest.id &&
    ['FAILED', 'CANCELLED'].includes(latest.status)
  )
    return 'create'
  return 'reuse'
}
