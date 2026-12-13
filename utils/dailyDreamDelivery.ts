export type StudioDeliveryScope = {
  userId: number
  isPublic: boolean
  isMature: boolean
}
export type StudioDeliveryEntity = 'dream' | 'character' | 'scenario' | 'reward'

export function studioDeliveryEntityType(
  value: unknown,
): value is StudioDeliveryEntity {
  return (
    value === 'dream' ||
    value === 'character' ||
    value === 'scenario' ||
    value === 'reward'
  )
}

export function studioDeliveryScopeMatches(
  scope: StudioDeliveryScope,
  row: {
    userId?: number | null
    isPublic?: unknown
    isMature?: unknown
    isActive?: unknown
  } | null,
): boolean {
  return (
    !!row &&
    row.userId === scope.userId &&
    row.isActive === true &&
    row.isPublic === scope.isPublic &&
    row.isMature === scope.isMature
  )
}

export function studioDeliveryReceiptMatches(
  job: {
    userId: number
    projectSlug: string | null
    attemptFingerprint: string | null
    payload: string
  },
  request: StudioDeliveryScope & { id: number },
  output: {
    id: number
    outputKey: string
    entityId: number | null
    entityType: string | null
  },
  fingerprint: string,
  contextDigest: string,
): boolean {
  if (
    job.userId !== request.userId ||
    job.projectSlug !== 'daily-dream-studio' ||
    job.attemptFingerprint !== fingerprint ||
    !studioDeliveryEntityType(output.entityType) ||
    !output.entityId
  )
    return false
  try {
    const payload = JSON.parse(job.payload)
    const tag = payload.dreamStudioCreation
    return (
      tag?.version === 1 &&
      tag.requestId === request.id &&
      tag.outputId === output.id &&
      tag.outputKey === output.outputKey &&
      tag.entityId === output.entityId &&
      tag.entityType === output.entityType &&
      tag.contextDigest === contextDigest &&
      payload.requestKey === 'ddcreate:' + request.id + ':' + output.id &&
      payload.entityArt == null &&
      payload.save?.isPublic === request.isPublic &&
      payload.save?.isMature === request.isMature
    )
  } catch {
    return false
  }
}

/** One failed image does not discard successful siblings. The parent remains
 * rendering while any image can still complete. */
export function studioDeliveryStatus(
  statuses: readonly string[],
): 'RENDERING' | 'DELIVERED' | 'FAILED' {
  if (statuses.length && statuses.every((status) => status === 'DELIVERED'))
    return 'DELIVERED'
  if (
    statuses.length &&
    statuses.every((status) => status === 'DELIVERED' || status === 'FAILED')
  )
    return 'FAILED'
  return 'RENDERING'
}
