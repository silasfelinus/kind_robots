import { parseArtJobPayload } from '~/server/utils/artJobPayload'
import { meshDigest } from '~/server/utils/meshDeliveryReceipt'
import {
  isMesh3dRequest,
  MESH3D_FINGERPRINT_PREFIX,
} from '~/utils/mesh3dArtJob'

export type MeshShowcaseJob = {
  id: number
  status: string
  attempts: number
  artImageId: number | null
  attemptFingerprint: string | null
  updatedAt: Date | null
  payload: unknown
}

export type MeshShowcaseItem = {
  jobId: number
  attempt: number
  requestKey: string | null
  referenceArtImageId: number
  profile: string
  bytes: number
  sha256: string
  deliveryReceiptSha256: string
  completedAt: string
  catalogApproved: false
}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

export function meshShowcaseItem(
  job: MeshShowcaseJob,
): MeshShowcaseItem | null {
  if (
    job.status !== 'DONE' ||
    job.artImageId !== null ||
    !job.attemptFingerprint?.startsWith(MESH3D_FINGERPRINT_PREFIX)
  )
    return null
  const payload = parseArtJobPayload(job.payload)
  if (!isMesh3dRequest(payload)) return null
  const fields = payload as Record<string, unknown>
  const delivery = record(fields.meshDelivery)
  const receipt = record(delivery?.receipt)
  const artifact = record(receipt?.artifact)
  const deliveryReceiptSha256 = delivery?.deliveryReceiptSha256
  const sha256 = artifact?.sha256
  const bytes = artifact?.bytes
  if (
    !meshDigest(deliveryReceiptSha256) ||
    receipt?.jobId !== job.id ||
    receipt.attempt !== job.attempts ||
    receipt.referenceArtImageId !== payload.mesh3d.referenceArtImageId ||
    typeof bytes !== 'number' ||
    !meshDigest(sha256)
  )
    return null
  const requestKey = fields.meshRequestKey
  return {
    jobId: job.id,
    attempt: job.attempts,
    requestKey: typeof requestKey === 'string' ? requestKey : null,
    referenceArtImageId: payload.mesh3d.referenceArtImageId,
    profile: payload.mesh3d.profile,
    bytes,
    sha256,
    deliveryReceiptSha256,
    completedAt: (job.updatedAt ?? new Date(0)).toISOString(),
    catalogApproved: false,
  }
}
