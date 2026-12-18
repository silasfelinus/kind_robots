import { createHash } from 'node:crypto'
import { constants } from 'node:fs'
import { lstat, open, realpath } from 'node:fs/promises'
import { isAbsolute, join, resolve } from 'node:path'

const MAX_MESH_BYTES = 64 * 1024 * 1024
const MAX_RECEIPT_BYTES = 64 * 1024
const digest = (bytes: Uint8Array) =>
  createHash('sha256').update(bytes).digest('hex')

export function meshDigest(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{64}$/.test(value)
}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

export type MeshDeliveryIdentity = {
  jobId: number
  attempt: number
  referenceArtImageId: number
}

export function parseMeshDeliveryReceipt(
  value: unknown,
  identity: MeshDeliveryIdentity,
) {
  const row = record(value)
  const artifact = record(row?.artifact)
  if (
    !row ||
    row.schemaVersion !== 1 ||
    row.status !== 'private-delivery' ||
    row.approval !== 'not-catalogued' ||
    row.jobId !== identity.jobId ||
    row.attempt !== identity.attempt ||
    row.referenceArtImageId !== identity.referenceArtImageId ||
    typeof row.promptId !== 'string' ||
    !/^[a-zA-Z0-9_-]{1,128}$/.test(row.promptId) ||
    !meshDigest(row.sourceReceiptSha256) ||
    !meshDigest(row.validationReceiptSha256) ||
    !artifact ||
    artifact.filename !== 'model.glb' ||
    typeof artifact.bytes !== 'number' ||
    !Number.isSafeInteger(artifact.bytes) ||
    artifact.bytes < 20 ||
    artifact.bytes > MAX_MESH_BYTES ||
    !meshDigest(artifact.sha256)
  ) {
    throw new Error('Mesh delivery identity is invalid.')
  }
  return {
    schemaVersion: 1,
    status: 'private-delivery',
    approval: 'not-catalogued',
    ...identity,
    promptId: row.promptId,
    sourceReceiptSha256: row.sourceReceiptSha256,
    validationReceiptSha256: row.validationReceiptSha256,
    artifact: {
      filename: 'model.glb',
      bytes: artifact.bytes,
      sha256: artifact.sha256,
    },
  }
}

export const meshSha256 = digest

export async function ordinaryDirectory(path: string) {
  const stat = await lstat(path)
  if (
    !stat.isDirectory() ||
    stat.isSymbolicLink() ||
    (await realpath(path)) !== path
  ) {
    throw new Error('Mesh delivery directory redirected.')
  }
}

export async function readBounded(path: string, maxBytes: number) {
  if ((await realpath(path)) !== path || !(await lstat(path)).isFile()) {
    throw new Error('Mesh delivery file redirected.')
  }
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW)
  try {
    const stat = await handle.stat()
    if (!stat.isFile() || stat.size < 1 || stat.size > maxBytes) {
      throw new Error('Mesh delivery file outside bounds.')
    }
    const bytes = Buffer.alloc(stat.size + 1)
    let offset = 0
    while (offset < bytes.length) {
      const { bytesRead } = await handle.read(
        bytes,
        offset,
        bytes.length - offset,
        offset,
      )
      if (!bytesRead) break
      offset += bytesRead
    }
    if (offset !== stat.size) throw new Error('Mesh delivery size changed.')
    return bytes.subarray(0, offset)
  } finally {
    await handle.close()
  }
}

// Only the configured private mount may supply delivery evidence. The caller
// supplies no filesystem path. Do not treat this as visual/catalog approval.
export async function verifyMeshDelivery(
  root: string,
  identity: MeshDeliveryIdentity,
  expectedDigest: string,
) {
  const { receipt, deliveryReceiptSha256, catalogApproved } =
    await readVerifiedMeshDelivery(root, identity, expectedDigest)
  return { receipt, deliveryReceiptSha256, catalogApproved }
}

export async function readVerifiedMeshDelivery(
  root: string,
  identity: MeshDeliveryIdentity,
  expectedDigest: string,
) {
  if (
    !isAbsolute(root) ||
    !meshDigest(expectedDigest) ||
    !Object.values(identity).every(
      (value) => Number.isSafeInteger(value) && value > 0,
    )
  ) {
    throw new Error('Invalid mesh delivery configuration or identity.')
  }
  const base = resolve(root)
  await ordinaryDirectory(base)
  const folder = join(
    base,
    'artjob-' + identity.jobId + '-attempt-' + identity.attempt,
  )
  await ordinaryDirectory(folder)
  const marker = await readBounded(
    join(folder, 'delivery.json'),
    MAX_RECEIPT_BYTES,
  )
  if (digest(marker) !== expectedDigest) {
    throw new Error('Mesh delivery receipt digest mismatch.')
  }
  const receipt = parseMeshDeliveryReceipt(
    JSON.parse(marker.toString('utf8')),
    identity,
  )
  const bytes = await readBounded(
    join(folder, 'model.glb'),
    receipt.artifact.bytes,
  )
  if (
    bytes.length !== receipt.artifact.bytes ||
    digest(bytes) !== receipt.artifact.sha256 ||
    bytes.length < 20 ||
    bytes.toString('ascii', 0, 4) !== 'glTF' ||
    bytes.readUInt32LE(4) !== 2 ||
    bytes.readUInt32LE(8) !== bytes.length
  ) {
    throw new Error('Mesh delivery artifact mismatch.')
  }
  return {
    receipt,
    deliveryReceiptSha256: expectedDigest,
    catalogApproved: false,
    bytes,
  }
}
