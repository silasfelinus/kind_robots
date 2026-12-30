export const MESH3D_REVISION = 1 as const
export const MESH3D_FINGERPRINT_PREFIX = 'mesh3d:'
export const MESH3D_PROFILES = ['mv-turbo', 'v2.1', 'trellis2'] as const
export const MESH3D_COLOUR_PROFILES: readonly string[] = ['trellis2']
export type Mesh3dProfile = (typeof MESH3D_PROFILES)[number]

export function isMesh3dProfile(value: unknown): value is Mesh3dProfile {
  return MESH3D_PROFILES.some((profile) => profile === value)
}

export type Mesh3dRequest = {
  media: 'mesh-3d'
  mesh3d: {
    schemaVersion: typeof MESH3D_REVISION
    profile: Mesh3dProfile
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
    isMesh3dProfile(spec.profile) &&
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

export function isColourMesh3dRequest(value: unknown): boolean {
  return (
    isMesh3dRequest(value) &&
    MESH3D_COLOUR_PROFILES.includes(value.mesh3d.profile)
  )
}

export const MESH_REFERENCE_MAX_BYTES = 32 * 1024 * 1024
export const MESH_REFERENCE_LEASE_MS = 15 * 60 * 1000

export function meshLeaseOwnerMatches(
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
    job.claimedAt.getTime() <= now
  )
}

export function meshReferenceLeaseMatches(
  job: Parameters<typeof meshLeaseOwnerMatches>[0],
  agentId: unknown,
  attempt: unknown,
  now: number,
): boolean {
  return (
    meshLeaseOwnerMatches(job, agentId, attempt, now) &&
    job.claimedAt !== null &&
    job.claimedAt.getTime() > now - MESH_REFERENCE_LEASE_MS
  )
}

export function meshClaimCapability(
  enabled: boolean,
  singleSlot: boolean,
  agentId: unknown,
  revision: unknown,
  supportsInputImages: boolean,
): boolean {
  return (
    enabled &&
    singleSlot &&
    typeof agentId === 'string' &&
    agentId.trim().length > 0 &&
    agentId.trim().length <= 255 &&
    revision === MESH3D_REVISION &&
    supportsInputImages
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

/** Shared reference acceptance; browser callers can narrow to their own shelf. */
export function meshReferenceUsable(
  image:
    (Parameters<typeof meshReferenceVisible>[0] & { fileType: string }) | null,
  requester: Parameters<typeof meshReferenceVisible>[1],
  ownerOnly = false,
) {
  return (
    !!image &&
    (!ownerOnly || image.userId === requester.id) &&
    meshReferenceVisible(image, requester) &&
    ['png', 'jpg', 'jpeg', 'webp'].includes(image.fileType.toLowerCase())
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

export type Mesh3dSubmission = {
  requestKey: string
  payload: Mesh3dRequest
  priority: number
}

export function parseMesh3dSubmission(value: unknown): Mesh3dSubmission | null {
  const body = record(value)
  if (
    !body ||
    Object.keys(body).some(
      (key) => !['requestKey', 'payload', 'priority'].includes(key),
    ) ||
    typeof body.requestKey !== 'string' ||
    body.requestKey.length > 200 ||
    !/^[A-Za-z0-9][A-Za-z0-9_.:/#@+=-]*$/.test(body.requestKey) ||
    !isMesh3dRequest(body.payload) ||
    Object.keys(body.payload).length !== 2 ||
    body.payload.mesh3d.referenceArtImageId > 2_147_483_647
  )
    return null

  const priority = body.priority === undefined ? 0 : body.priority
  if (
    typeof priority !== 'number' ||
    !Number.isInteger(priority) ||
    priority < -1000 ||
    priority > 1000
  )
    return null

  const { mesh3d } = body.payload
  return {
    requestKey: body.requestKey,
    priority,
    payload: {
      media: 'mesh-3d',
      mesh3d: {
        schemaVersion: MESH3D_REVISION,
        profile: mesh3d.profile,
        referenceArtImageId: mesh3d.referenceArtImageId,
        seed: mesh3d.seed,
      },
    },
  }
}

export function sameMesh3dSubmission(
  payload: unknown,
  submission: Mesh3dSubmission,
): boolean {
  const stored = record(payload)
  if (
    !stored ||
    stored.meshRequestKey !== submission.requestKey ||
    !isMesh3dRequest(stored)
  )
    return false
  const spec = submission.payload.mesh3d
  return (
    stored.mesh3d.schemaVersion === spec.schemaVersion &&
    stored.mesh3d.profile === spec.profile &&
    stored.mesh3d.referenceArtImageId === spec.referenceArtImageId &&
    stored.mesh3d.seed === spec.seed
  )
}

export const MESH_PROGRESS_STAGES = [
  'reference',
  'generating',
  'staging',
  'validating',
  'delivering',
  'acknowledging',
  'retrying',
  'blocked',
] as const

export type MeshProgressStage = (typeof MESH_PROGRESS_STAGES)[number]

export function isMeshProgressStage(
  value: unknown,
): value is MeshProgressStage {
  return MESH_PROGRESS_STAGES.some((stage) => stage === value)
}

export const MESH_REJECTION_REASONS = [
  'import-failed',
  'nonfinite-geometry',
  'not-static',
  'empty-mesh',
  'degenerate-triangle',
  'over-budget',
  'missing-geometry',
  'simplify-failed',
  'surface-torn',
  'export-failed',
  'generation-failed',
] as const

export type MeshRejectionReason = (typeof MESH_REJECTION_REASONS)[number]

export function isMeshRejectionReason(
  value: unknown,
): value is MeshRejectionReason {
  return MESH_REJECTION_REASONS.some((reason) => reason === value)
}

// Which geometry the size check measured when it refused a mesh: the raw
// generated model, or the copy Blender simplified to fit the runtime budget.
export const MESH_REJECTION_STAGES = ['source', 'simplified'] as const
export type MeshRejectionStage = (typeof MESH_REJECTION_STAGES)[number]

export type MeshRejectionDetail = {
  stage: MeshRejectionStage
  triangles: number
  meshObjects: number
}

const MAX_DETAIL_COUNT = 2 ** 31 - 1

function count(value: unknown): value is number {
  return (
    Number.isSafeInteger(value) &&
    (value as number) >= 0 &&
    (value as number) <= MAX_DETAIL_COUNT
  )
}

// undefined when the relay sent none; null when what it sent is malformed.
export function parseMeshRejectionDetail(
  value: unknown,
): MeshRejectionDetail | null | undefined {
  if (value === undefined) return undefined
  const row = record(value)
  if (
    !row ||
    Object.keys(row).length !== 3 ||
    !MESH_REJECTION_STAGES.some((stage) => stage === row.stage) ||
    !count(row.triangles) ||
    !count(row.meshObjects)
  )
    return null
  return {
    stage: row.stage as MeshRejectionStage,
    triangles: row.triangles as number,
    meshObjects: row.meshObjects as number,
  }
}

export function describeMeshRejection(
  reason: MeshRejectionReason,
  detail?: MeshRejectionDetail,
): string {
  if (reason === 'generation-failed')
    return 'ComfyUI stopped with an error while making this mesh'
  const base = `Mesh rejected by validation: ${reason}`
  if (!detail) return base
  const where =
    detail.stage === 'source' ? 'generated model' : 'simplified copy'
  const parts = detail.meshObjects === 1 ? 'part' : 'parts'
  return `${base} (${where}: ${detail.triangles.toLocaleString('en-US')} triangles in ${detail.meshObjects.toLocaleString('en-US')} ${parts})`
}

export type MeshFailure = {
  attempt: number
  agentId: string
  reason: MeshRejectionReason
  detail?: MeshRejectionDetail
}

export function sameMeshFailure(
  stored: unknown,
  failure: MeshFailure,
): boolean {
  const row = record(stored)
  if (
    row === null ||
    row.attempt !== failure.attempt ||
    row.agentId !== failure.agentId ||
    row.reason !== failure.reason
  )
    return false
  const kept = parseMeshRejectionDetail(row.detail)
  const sent = failure.detail
  if (kept === null) return false
  if (kept === undefined || sent === undefined) return kept === sent
  return (
    kept.stage === sent.stage &&
    kept.triangles === sent.triangles &&
    kept.meshObjects === sent.meshObjects
  )
}
