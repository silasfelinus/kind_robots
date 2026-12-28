import { createError } from 'h3'
import { join, resolve } from 'node:path'
import {
  meshDigest,
  meshSha256,
  ordinaryDirectory,
  readBounded,
} from '~/server/utils/meshDeliveryReceipt'

// Headset-budget derivative of an approved catalog mesh (Holodeck t-085).
// Conductor's ops/home-server/prepare_runtime_mesh.py writes a candidate
// directory (model.glb + receipt.json) with Blender; the owner copies it into
// the original delivery folder as runtime-v1/. The original stays immutable.
// An admin records the reviewed candidate's digest; only then is it served.

export const MESH_RUNTIME_VERSION = 'runtime-v1'
export const MESH_RUNTIME_TRIANGLE_BUDGET = 10_000
const MAX_RUNTIME_BYTES = 16 * 1024 * 1024
const MAX_RUNTIME_RECEIPT_BYTES = 8 * 1024

export type MeshRuntimeEntry = {
  schemaVersion: 1
  version: typeof MESH_RUNTIME_VERSION
  sourceSha256: string
  sha256: string
  bytes: number
  triangles: number
  sourceTriangles: number
  receiptSha256: string
  approvedBy: number
  approvedAt: string
}

export type MeshRuntimeCandidate = {
  sha256: string
  bytes: number
  triangles: number
  sourceTriangles: number
  blenderVersion: string
  receiptSha256: string
  data: Buffer
}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function count(value: unknown, max: number): value is number {
  return (
    Number.isSafeInteger(value) &&
    (value as number) > 0 &&
    (value as number) <= max
  )
}

export function meshRuntimeEntry(
  value: unknown,
  sourceSha256: string,
): MeshRuntimeEntry | null {
  const row = record(value)
  if (
    !row ||
    row.schemaVersion !== 1 ||
    row.version !== MESH_RUNTIME_VERSION ||
    row.sourceSha256 !== sourceSha256 ||
    !meshDigest(row.sha256) ||
    !count(row.bytes, MAX_RUNTIME_BYTES) ||
    !count(row.triangles, MESH_RUNTIME_TRIANGLE_BUDGET) ||
    !count(row.sourceTriangles, 2_000_000) ||
    (row.sha256 === sourceSha256) !== (row.triangles === row.sourceTriangles) ||
    !meshDigest(row.receiptSha256) ||
    typeof row.approvedBy !== 'number' ||
    typeof row.approvedAt !== 'string'
  )
    return null
  return {
    schemaVersion: 1,
    version: MESH_RUNTIME_VERSION,
    sourceSha256,
    sha256: row.sha256,
    bytes: row.bytes,
    triangles: row.triangles,
    sourceTriangles: row.sourceTriangles,
    receiptSha256: row.receiptSha256,
    approvedBy: row.approvedBy,
    approvedAt: row.approvedAt,
  }
}

export function recordedMeshRuntime(
  candidate: MeshRuntimeCandidate,
  sourceSha256: string,
  approvedBy: number,
): MeshRuntimeEntry {
  return {
    schemaVersion: 1,
    version: MESH_RUNTIME_VERSION,
    sourceSha256,
    sha256: candidate.sha256,
    bytes: candidate.bytes,
    triangles: candidate.triangles,
    sourceTriangles: candidate.sourceTriangles,
    receiptSha256: candidate.receiptSha256,
    approvedBy,
    approvedAt: new Date().toISOString(),
  }
}

function parseCandidateReceipt(value: unknown, sourceSha256: string) {
  const row = record(value)
  const metrics = record(row?.metrics)
  const artifact = record(row?.artifact)
  if (
    !row ||
    !metrics ||
    !artifact ||
    row.schemaVersion !== 1 ||
    row.status !== 'runtime-candidate' ||
    row.sourceSha256 !== sourceSha256 ||
    row.triangleBudget !== MESH_RUNTIME_TRIANGLE_BUDGET ||
    metrics.schemaVersion !== 1 ||
    !['blender-decimate-collapse', 'none'].includes(
      metrics.optimization as string,
    ) ||
    !count(metrics.triangles, MESH_RUNTIME_TRIANGLE_BUDGET) ||
    !count(metrics.sourceTriangles, 2_000_000) ||
    (metrics.triangles as number) > (metrics.sourceTriangles as number) ||
    typeof metrics.blenderVersion !== 'string' ||
    !/^[0-9.]{1,30}$/.test(metrics.blenderVersion) ||
    artifact.filename !== 'model.glb' ||
    !count(artifact.bytes, MAX_RUNTIME_BYTES) ||
    !meshDigest(artifact.sha256)
  )
    return null
  // A coloured mesh is generated inside the budget, so its headset copy is the
  // delivered file itself. Any other copy must be a smaller, different file.
  const untouched = metrics.optimization === 'none'
  if (
    (artifact.sha256 === sourceSha256) !== untouched ||
    (metrics.triangles === metrics.sourceTriangles) !== untouched
  )
    return null
  return {
    sha256: artifact.sha256,
    bytes: artifact.bytes as number,
    triangles: metrics.triangles as number,
    sourceTriangles: metrics.sourceTriangles as number,
    blenderVersion: metrics.blenderVersion,
  }
}

// Reads and verifies the candidate from the configured private delivery mount.
// Throws 503 when storage is unconfigured, 404 when no valid candidate exists.
export async function readMeshRuntimeCandidate(target: {
  jobId: number
  attempt: number
  sourceSha256: string
}): Promise<MeshRuntimeCandidate> {
  const root = process.env.KR_MESH_PRIVATE_DELIVERY_ROOT
  if (!root)
    throw createError({
      statusCode: 503,
      message: 'Mesh storage is not configured.',
    })
  try {
    const base = resolve(root)
    const folder = join(
      base,
      'artjob-' + target.jobId + '-attempt-' + target.attempt,
      MESH_RUNTIME_VERSION,
    )
    await ordinaryDirectory(base)
    await ordinaryDirectory(folder)
    const marker = await readBounded(
      join(folder, 'receipt.json'),
      MAX_RUNTIME_RECEIPT_BYTES,
    )
    const receipt = parseCandidateReceipt(
      JSON.parse(marker.toString('utf8')),
      target.sourceSha256,
    )
    if (!receipt) throw new Error('Invalid runtime receipt.')
    const data = await readBounded(join(folder, 'model.glb'), receipt.bytes)
    if (
      data.length !== receipt.bytes ||
      meshSha256(data) !== receipt.sha256 ||
      data.length < 20 ||
      data.toString('ascii', 0, 4) !== 'glTF' ||
      data.readUInt32LE(4) !== 2 ||
      data.readUInt32LE(8) !== data.length
    )
      throw new Error('Runtime artifact mismatch.')
    return { ...receipt, receiptSha256: meshSha256(marker), data }
  } catch {
    throw createError({
      statusCode: 404,
      message: 'No verified runtime candidate for this mesh.',
    })
  }
}
