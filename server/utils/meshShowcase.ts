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
  updatedAt: Date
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
  const delivery = record(payload.meshDelivery)
  const receipt = record(delivery?.receipt)
  const artifact = record(receipt?.artifact)
  if (
    !delivery ||
    !meshDigest(delivery.deliveryReceiptSha256) ||
    receipt?.jobId !== job.id ||
    receipt.attempt !== job.attempts ||
    receipt.referenceArtImageId !== payload.mesh3d.referenceArtImageId ||
    typeof artifact?.bytes !== 'number' ||
    !meshDigest(artifact.sha256)
  )
    return null
  const requestKey = (payload as Record<string, unknown>).meshRequestKey
  return {
    jobId: job.id,
    attempt: job.attempts,
    requestKey: typeof requestKey === 'string' ? requestKey : null,
    referenceArtImageId: payload.mesh3d.referenceArtImageId,
    profile: payload.mesh3d.profile,
    bytes: artifact.bytes,
    sha256: artifact.sha256,
    deliveryReceiptSha256: delivery.deliveryReceiptSha256,
    completedAt: job.updatedAt.toISOString(),
    catalogApproved: false,
  }
}
