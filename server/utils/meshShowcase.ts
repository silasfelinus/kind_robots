import { createError, type H3Event } from 'h3'
import type { AuthGuardResult } from './authGuard'
import { requireChatMeshAdmin } from './chatMeshAvailability'
import { effectiveShowMature } from './contentAccess'
import prisma from '~/server/utils/prisma'
import { parseArtJobPayload } from '~/server/utils/artJobPayload'
import {
  meshDigest,
  readVerifiedMeshDelivery,
} from '~/server/utils/meshDeliveryReceipt'
import {
  isMesh3dRequest,
  MESH3D_FINGERPRINT_PREFIX,
} from '~/utils/mesh3dArtJob'
import {
  meshRuntimeEntry,
  type MeshRuntimeEntry,
} from '~/server/utils/meshRuntime'

export type MeshShowcaseJob = {
  id: number
  status: string
  attempts: number
  artImageId: number | null
  attemptFingerprint: string | null
  updatedAt: Date | null
  payload: unknown
}

export type MeshCatalogEntry = {
  schemaVersion: 1
  status: 'approved'
  title: string
  isPublic: boolean
  sha256: string
  approvedBy: number
  approvedAt: string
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
  isMature: boolean
  catalog: MeshCatalogEntry | null
  runtime: MeshRuntimeEntry | null
}

export const MESH_SHOWCASE_SELECT = {
  id: true,
  userId: true,
  status: true,
  attempts: true,
  artImageId: true,
  attemptFingerprint: true,
  updatedAt: true,
  payload: true,
} as const

export const MESH_TITLE_MAX = 80

// A deleted model keeps its job, whose request identity must never be reused,
// and its private file. Everything that lists or serves models leaves it out.
export const MESH_NOT_DELETED = {
  NOT: { payload: { contains: '"meshDeleted":' } },
} as const

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

export function meshCatalogEntry(
  value: unknown,
  sha256: string,
): MeshCatalogEntry | null {
  const row = record(value)
  if (
    !row ||
    row.schemaVersion !== 1 ||
    row.status !== 'approved' ||
    typeof row.title !== 'string' ||
    !row.title.trim() ||
    row.title.length > MESH_TITLE_MAX ||
    typeof row.isPublic !== 'boolean' ||
    row.sha256 !== sha256 ||
    typeof row.approvedBy !== 'number' ||
    typeof row.approvedAt !== 'string'
  )
    return null
  return {
    schemaVersion: 1,
    status: 'approved',
    title: row.title,
    isPublic: row.isPublic,
    sha256,
    approvedBy: row.approvedBy,
    approvedAt: row.approvedAt,
  }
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
  if (fields.meshDeleted) return null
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
    isMature: record(fields.save)?.isMature !== false,
    catalog: meshCatalogEntry(fields.meshCatalog, sha256),
    runtime: meshRuntimeEntry(fields.meshRuntime, sha256),
  }
}

// Conductor art ledgers ask for a model as ledger-mesh:<round>:<key>:<picture>…
// The key is how a room asks for that piece, whatever title it was approved under.
export function meshLedgerKey(requestKey: string | null): string | null {
  return (
    /^ledger-mesh:[^:]+:([a-z0-9][a-z0-9-]{0,79}):/.exec(
      requestKey ?? '',
    )?.[1] ?? null
  )
}

export function isPublicMesh(item: MeshShowcaseItem) {
  return Boolean(item.catalog?.isPublic) && !item.isMature
}

export function mayReviewMesh(
  auth: AuthGuardResult,
  ownerId: number | null,
  isMature: boolean,
) {
  return (
    auth.isAdmin &&
    (!isMature ||
      (auth.kind === 'jwt' &&
        auth.user.isActive === true &&
        auth.user.id === ownerId &&
        effectiveShowMature(auth.user)))
  )
}

export async function findAdminMeshShowcaseItem(
  auth: AuthGuardResult,
  id: number,
) {
  const review = await findMeshShowcaseItem(id)
  if (!mayReviewMesh(auth, review.job.userId, review.item.isMature))
    throw createError({
      statusCode: 404,
      message: 'No delivered mesh for this job.',
    })
  return review
}

export async function findOwnedMeshShowcaseItem(event: H3Event, id: number) {
  const { user } = await requireChatMeshAdmin(event)
  return findMeshShowcaseItem(id, {
    userId: user.id,
    showMature: effectiveShowMature(user),
  })
}

export async function findMeshShowcaseItem(
  id: number,
  owner?: { userId: number; showMature: boolean },
) {
  if (!Number.isSafeInteger(id) || id <= 0)
    throw createError({ statusCode: 400, message: 'Invalid mesh job.' })
  const job = await prisma.artJob.findUnique({
    where: {
      id,
      ...(owner ? { userId: owner.userId, projectSlug: 'holodeck' } : {}),
    },
    select: MESH_SHOWCASE_SELECT,
  })
  const item = job ? meshShowcaseItem(job) : null
  if (!job || !item || (owner && item.isMature && !owner.showMature))
    throw createError({
      statusCode: 404,
      message: 'No delivered mesh for this job.',
    })
  return { job, item }
}

export async function readShowcaseMeshBytes(item: MeshShowcaseItem) {
  const root = process.env.KR_MESH_PRIVATE_DELIVERY_ROOT
  if (!root)
    throw createError({
      statusCode: 503,
      message: 'Mesh storage is not configured.',
    })
  try {
    const verified = await readVerifiedMeshDelivery(
      root,
      {
        jobId: item.jobId,
        attempt: item.attempt,
        referenceArtImageId: item.referenceArtImageId,
      },
      item.deliveryReceiptSha256,
    )
    if (verified.receipt.artifact.sha256 !== item.sha256)
      throw new Error('Stored and delivered mesh differ.')
    return verified.bytes
  } catch {
    throw createError({
      statusCode: 409,
      message: 'Mesh delivery could not be verified.',
    })
  }
}
