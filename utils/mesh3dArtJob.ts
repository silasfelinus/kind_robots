export const MESH3D_REVISION = 1 as const

export type Mesh3dRequest = {
  media: 'mesh-3d'
  mesh3d: {
    schemaVersion: typeof MESH3D_REVISION
    profile: 'mv-turbo' | 'v2.1'
    referenceArtImageId: number
    seed: number
  }
}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

export function isMesh3dRequest(value: unknown): value is Mesh3dRequest {
  const body = record(value)
  if (body?.media !== 'mesh-3d') return false
  const spec = record(body.mesh3d)
  if (!spec || Object.keys(spec).length !== 4) return false
  return (
    spec.schemaVersion === MESH3D_REVISION &&
    (spec.profile === 'mv-turbo' || spec.profile === 'v2.1') &&
    typeof spec.referenceArtImageId === 'number' &&
    Number.isSafeInteger(spec.referenceArtImageId) &&
    spec.referenceArtImageId > 0 &&
    typeof spec.seed === 'number' &&
    Number.isSafeInteger(spec.seed) &&
    spec.seed >= 0 &&
    !Object.hasOwn(body, 'workflow') &&
    !Object.hasOwn(body, 'images')
  )
}

export const MESH_REFERENCE_MAX_BYTES = 32 * 1024 * 1024
export const MESH_REFERENCE_LEASE_MS = 15 * 60 * 1000

export function meshReferenceLeaseMatches(
  job: {
    status: string
    engine: string
    projectSlug: string | null
    claimedBy: string | null
    claimedAt: Date | null
    attempts: number
  },
  agentId: unknown,
  attempt: unknown,
  now: number,
): boolean {
  return (
    job.status === 'RUNNING' &&
    job.engine === 'COMFY' &&
    job.projectSlug === 'holodeck' &&
    typeof agentId === 'string' &&
    agentId.length > 0 &&
    agentId.length <= 255 &&
    job.claimedBy === agentId &&
    typeof attempt === 'number' &&
    Number.isSafeInteger(attempt) &&
    attempt > 0 &&
    job.attempts === attempt &&
    job.claimedAt !== null &&
    job.claimedAt.getTime() <= now &&
    job.claimedAt.getTime() > now - MESH_REFERENCE_LEASE_MS
  )
}

export function meshReferenceVisible(
  image: {
    userId: number | null
    isActive: boolean | null
    isPublic: boolean | null
    isMature: boolean | null
  },
  requester: { id: number; isActive: boolean | null; showMature: boolean },
): boolean {
  return (
    requester.isActive === true &&
    image.isActive === true &&
    (image.isPublic === true || image.userId === requester.id) &&
    (image.isMature === false || requester.showMature)
  )
}

export function meshReferenceMime(bytes: Uint8Array): string | null {
  if (!bytes.length || bytes.length > MESH_REFERENCE_MAX_BYTES) return null
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((b, i) => bytes[i] === b))
    return 'image/png'
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
    return 'image/jpeg'
  if (
    [82, 73, 70, 70].every((b, i) => bytes[i] === b) &&
    [87, 69, 66, 80].every((b, i) => bytes[i + 8] === b)
  )
    return 'image/webp'
  return null
}
