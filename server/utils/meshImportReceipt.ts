import { readdir } from 'node:fs/promises'
import { isAbsolute, join, resolve, win32 } from 'node:path'
import {
  meshDigest,
  meshSha256,
  ordinaryDirectory,
  readBounded,
} from './meshDeliveryReceipt'

export const MESH_IMPORT_PREFIX = 'meshimport:'
const MAX_RUNTIME_BYTES = 16 * 1024 * 1024
const MAX_SOURCE_BYTES = 64 * 1024 * 1024
const MAX_RECEIPT_BYTES = 64 * 1024
const MAX_LEDGER_BYTES = 4 * 1024 * 1024

function record(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid import receipt.')
  return value as Record<string, unknown>
}

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

function count(value: unknown, limit: number): value is number {
  return (
    Number.isSafeInteger(value) && Number(value) > 0 && Number(value) <= limit
  )
}

async function receipt(path: string, limit = MAX_RECEIPT_BYTES) {
  const bytes = await readBounded(path, limit)
  return {
    row: record(JSON.parse(bytes.toString('utf8'))),
    sha256: meshSha256(bytes),
  }
}

function pathKey(value: unknown) {
  if (typeof value !== 'string') return null
  if (win32.isAbsolute(value) && /^[A-Za-z]:|^\\\\/.test(value))
    return win32.normalize(value).toLowerCase()
  return isAbsolute(value) ? resolve(value) : null
}

export type ImportedMeshReview = {
  sourceSha256: string
  sourceReceiptSha256: string
  runtimeReceiptSha256: string
  runtimeSha256: string
  bytes: number
  triangles: number
  objectPath: string
}

export type ImportedMeshCatalogEntry = ImportedMeshReview & {
  title: string
  approvedBy: number
  approvedAt: string
}

export function importedMeshFingerprint(sourceSha256: string) {
  return (MESH_IMPORT_PREFIX + sourceSha256).slice(0, 64)
}

export function importedMeshEntry(
  payload: unknown,
): ImportedMeshCatalogEntry | null {
  try {
    const row = record(
      typeof payload === 'string' ? JSON.parse(payload) : payload,
    )
    if (row.media !== 'mesh-import') return null
    const item = record(row.meshImport)
    if (
      !meshDigest(item.sourceSha256) ||
      !meshDigest(item.sourceReceiptSha256) ||
      !meshDigest(item.runtimeReceiptSha256) ||
      !meshDigest(item.runtimeSha256) ||
      !count(item.bytes, MAX_RUNTIME_BYTES) ||
      !count(item.triangles, 10_000) ||
      typeof item.objectPath !== 'string' ||
      !item.objectPath.startsWith('/Game/') ||
      typeof item.title !== 'string' ||
      item.title.length > 80 ||
      !item.title.trim() ||
      !count(item.approvedBy, 2_147_483_647) ||
      typeof item.approvedAt !== 'string' ||
      item.isPublic !== false
    )
      return null
    return {
      sourceSha256: item.sourceSha256,
      sourceReceiptSha256: item.sourceReceiptSha256,
      runtimeReceiptSha256: item.runtimeReceiptSha256,
      runtimeSha256: item.runtimeSha256,
      bytes: item.bytes,
      triangles: item.triangles,
      objectPath: item.objectPath,
      title: item.title,
      approvedBy: item.approvedBy,
      approvedAt: item.approvedAt,
    }
  } catch {
    return null
  }
}

export function sameImportedReview(
  a: ImportedMeshReview,
  b: ImportedMeshReview,
) {
  return (
    a.sourceSha256 === b.sourceSha256 &&
    a.sourceReceiptSha256 === b.sourceReceiptSha256 &&
    a.runtimeReceiptSha256 === b.runtimeReceiptSha256 &&
    a.runtimeSha256 === b.runtimeSha256 &&
    a.bytes === b.bytes &&
    a.triangles === b.triangles &&
    a.objectPath === b.objectPath
  )
}

export type ImportedMeshStorage = { root: string; ledger: string }

export function importedMeshStorage(): ImportedMeshStorage | null {
  const root = process.env.KR_UNREAL_PRIVATE_DELIVERY_ROOT
  const ledger = process.env.KR_UNREAL_ENTITLEMENT_LEDGER
  return root && ledger && isAbsolute(root) && isAbsolute(ledger)
    ? { root, ledger }
    : null
}

async function candidateParent(storage: ImportedMeshStorage) {
  const base = resolve(storage.root)
  await ordinaryDirectory(base)
  const parent = join(base, 'unreal-candidates')
  await ordinaryDirectory(parent)
  return parent
}

async function currentEntitlement(
  storage: ImportedMeshStorage,
  source: Record<string, unknown>,
  request: Record<string, unknown>,
) {
  const ledger = (await receipt(resolve(storage.ledger), MAX_LEDGER_BYTES)).row
  check(
    ledger.schemaVersion === 1 && Array.isArray(ledger.packs),
    'Invalid import entitlement ledger.',
  )
  const key = pathKey(source.source)
  check(key !== null, 'Invalid source provenance.')
  const rows = ledger.packs
    .map((row: unknown) => record(row))
    .filter((row) => pathKey(row.sourcePath) === key)
  check(rows.length === 1, 'Current import entitlement missing.')
  const row = rows[0]!
  const proof = record(row.entitlement)
  const original = record(request.entitlement)
  check(
    ['fab-standard-personal', 'fab-standard-professional'].includes(
      String(row.license),
    ) &&
      row.ueOnly === false &&
      row.privateProjectUse === true &&
      row.registryPilot === true &&
      [
        'fab-library-record',
        'purchase-receipt',
        'owner-reviewed-record',
      ].includes(String(proof.kind)) &&
      typeof proof.reference === 'string' &&
      proof.reference.trim().length >= 12 &&
      proof.reference.length <= 800 &&
      original.license === row.license &&
      original.mount === row.mount &&
      original.kind === proof.kind &&
      original.reference === proof.reference &&
      typeof row.mount === 'string' &&
      /^[A-Za-z0-9_-]+$/.test(row.mount) &&
      typeof request.objectPath === 'string' &&
      request.objectPath.startsWith('/Game/' + row.mount + '/'),
    'Current import entitlement no longer permits private delivery.',
  )
}

export async function readImportedMesh(
  storage: ImportedMeshStorage,
  sourceSha256: string,
  mode: 'metadata' | 'runtime' | 'approval' = 'metadata',
): Promise<{ review: ImportedMeshReview; data?: Buffer }> {
  check(meshDigest(sourceSha256), 'Invalid source digest.')
  const parent = await candidateParent(storage)
  const folder = join(parent, sourceSha256)
  const runtime = join(folder, 'runtime-v1')
  await ordinaryDirectory(folder)
  await ordinaryDirectory(runtime)
  const link = (await receipt(join(runtime, 'import-review.json'))).row
  check(
    link.schemaVersion === 1 &&
      link.status === 'ready-for-visual-review' &&
      link.catalogApproved === false &&
      link.publicDistribution === false &&
      link.sourceSha256 === sourceSha256 &&
      meshDigest(link.sourceReceiptSha256) &&
      meshDigest(link.runtimeReceiptSha256),
    'Invalid import review receipt.',
  )
  const sourceFiles = (await readdir(folder)).filter((name) =>
    /^source-[a-f0-9]{64}\.json$/.test(name),
  )
  check(
    sourceFiles.length > 0 && sourceFiles.length <= 1000,
    'Invalid source receipt count.',
  )
  let found = false
  for (const name of sourceFiles) {
    const marker = await receipt(join(folder, name))
    if (marker.sha256 !== link.sourceReceiptSha256) continue
    const source = record(marker.row.provenance)
    const request = record(source.request)
    const metrics = record(marker.row.metrics)
    check(
      marker.row.schemaVersion === 1 &&
        marker.row.status === 'private-candidate-delivered' &&
        marker.row.artifact === 'model.glb' &&
        marker.row.validationApproved === false &&
        marker.row.catalogApproved === false &&
        metrics.sha256 === sourceSha256 &&
        meshSha256(Buffer.from(JSON.stringify(source))) === name.slice(7, -5) &&
        request.approvalMode === 'pack-ledger-private-candidate' &&
        request.generativeAI === 'not-authorized' &&
        meshDigest(request.inventorySha256) &&
        request.objectPath === link.objectPath,
      'Source provenance mismatch.',
    )
    await currentEntitlement(storage, source, request)
    found = true
    break
  }
  check(found, 'Source receipt unavailable.')
  const verified = await receipt(join(runtime, 'receipt.json'))
  const row = verified.row
  const metrics = record(row.metrics)
  const artifact = record(row.artifact)
  check(
    verified.sha256 === link.runtimeReceiptSha256 &&
      row.schemaVersion === 1 &&
      row.status === 'runtime-candidate' &&
      row.approval === 'not-reviewed' &&
      row.sourceSha256 === sourceSha256 &&
      row.triangleBudget === 10_000 &&
      metrics.schemaVersion === 1 &&
      count(metrics.triangles, 10_000) &&
      count(metrics.sourceTriangles, 2_000_000) &&
      metrics.sourceTriangles >= metrics.triangles &&
      count(metrics.meshObjects, 128) &&
      typeof metrics.blenderVersion === 'string' &&
      /^[0-9.]{1,30}$/.test(metrics.blenderVersion) &&
      (metrics.optimization === 'none'
        ? metrics.sourceTriangles === metrics.triangles &&
          artifact.sha256 === sourceSha256
        : metrics.optimization === 'blender-decimate-collapse' &&
          metrics.sourceTriangles > 10_000 &&
          artifact.sha256 !== sourceSha256) &&
      artifact.filename === 'model.glb' &&
      meshDigest(artifact.sha256) &&
      count(artifact.bytes, MAX_RUNTIME_BYTES) &&
      typeof link.objectPath === 'string',
    'Invalid headset runtime receipt.',
  )
  const review: ImportedMeshReview = {
    sourceSha256,
    sourceReceiptSha256: link.sourceReceiptSha256,
    runtimeReceiptSha256: link.runtimeReceiptSha256,
    runtimeSha256: artifact.sha256,
    bytes: artifact.bytes,
    triangles: metrics.triangles,
    objectPath: link.objectPath,
  }
  if (mode === 'metadata') return { review }
  if (mode === 'approval') {
    const original = await readBounded(
      join(folder, 'model.glb'),
      MAX_SOURCE_BYTES,
    )
    check(
      meshSha256(original) === sourceSha256,
      'Original import bytes changed.',
    )
  }
  const data = await readBounded(join(runtime, 'model.glb'), review.bytes)
  check(
    data.length === review.bytes &&
      meshSha256(data) === review.runtimeSha256 &&
      data.length >= 20 &&
      data.toString('ascii', 0, 4) === 'glTF' &&
      data.readUInt32LE(4) === 2 &&
      data.readUInt32LE(8) === data.length,
    'Runtime import bytes changed.',
  )
  return { review, data }
}

export async function listImportedMeshIds(storage: ImportedMeshStorage) {
  const parent = await candidateParent(storage)
  return (await readdir(parent, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && meshDigest(entry.name))
    .map((entry) => entry.name)
    .sort()
}
