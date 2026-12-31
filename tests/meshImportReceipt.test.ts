import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { studioUnrealSource } from '../utils/studioUnrealHandoff'
import { mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import {
  importedMeshEntry,
  importedMeshFingerprint,
  readImportedMesh,
  listImportedMeshIds,
  sameImportedReview,
} from '../server/utils/meshImportReceipt'
import {
  inspectStudioImport,
  studioImportCursor,
  studioRegistrationMatches,
} from '../server/utils/studioMeshImport'

const hash = (value: Buffer | string) =>
  createHash('sha256').update(value).digest('hex')

async function fixture(t: TestContext) {
  const root = await mkdtemp(join(tmpdir(), 'mesh-import-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  // Synthetic binary header; production relies on the shared Blender receipt.
  const data = Buffer.alloc(20)
  data.write('glTF')
  data.writeUInt32LE(2, 4)
  data.writeUInt32LE(data.length, 8)
  const id = hash(data)
  const folder = join(root, 'unreal-candidates', id)
  const runtime = join(folder, 'runtime-v1')
  await mkdir(runtime, { recursive: true })
  const source = 'E:\\Fab\\Sample'
  const proof = {
    kind: 'owner-reviewed-record',
    reference: 'synthetic fixture acquisition',
  }
  const entitlement = {
    sourcePath: source,
    license: 'fab-standard-personal',
    ueOnly: false,
    privateProjectUse: true,
    registryPilot: true,
    mount: 'Sample',
    entitlement: proof,
  }
  const ledger = join(root, 'ledger.json')
  const writeLedger = () =>
    writeFile(
      ledger,
      JSON.stringify({ schemaVersion: 1, packs: [entitlement] }),
    )
  await writeLedger()
  const request = {
    objectPath: '/Game/Sample/Meshes/Chair.Chair',
    approvalMode: 'pack-ledger-private-candidate',
    generativeAI: 'not-authorized',
    inventorySha256: 'a'.repeat(64),
    entitlement: {
      license: entitlement.license,
      mount: entitlement.mount,
      ...proof,
    },
  }
  const provenance = { source, request }
  const sourceReceipt = JSON.stringify({
    schemaVersion: 1,
    status: 'private-candidate-delivered',
    artifact: 'model.glb',
    metrics: { sha256: id },
    provenance,
    validationApproved: false,
    catalogApproved: false,
  })
  const runtimeReceipt = JSON.stringify({
    schemaVersion: 1,
    status: 'runtime-candidate',
    approval: 'not-reviewed',
    sourceSha256: id,
    triangleBudget: 10000,
    metrics: {
      schemaVersion: 1,
      triangles: 1,
      sourceTriangles: 1,
      meshObjects: 1,
      blenderVersion: '5.2.5',
      optimization: 'none',
    },
    artifact: { filename: 'model.glb', bytes: data.length, sha256: id },
  })
  await Promise.all([
    writeFile(join(folder, 'model.glb'), data),
    writeFile(
      join(folder, 'source-' + hash(JSON.stringify(provenance)) + '.json'),
      sourceReceipt,
    ),
    writeFile(join(runtime, 'model.glb'), data),
    writeFile(join(runtime, 'receipt.json'), runtimeReceipt),
    writeFile(
      join(runtime, 'import-review.json'),
      JSON.stringify({
        schemaVersion: 1,
        status: 'ready-for-visual-review',
        catalogApproved: false,
        publicDistribution: false,
        sourceSha256: id,
        sourceReceiptSha256: hash(sourceReceipt),
        runtimeReceiptSha256: hash(runtimeReceipt),
        objectPath: request.objectPath,
      }),
    ),
  ])
  return {
    storage: { root, ledger },
    id,
    folder,
    runtime,
    entitlement,
    writeLedger,
    data,
  }
}

test('prepared import has a private, digest-bound catalog record', async (t) => {
  const f = await fixture(t)
  assert.deepEqual(await listImportedMeshIds(f.storage), [f.id])
  const { review, data } = await readImportedMesh(f.storage, f.id, 'approval')
  assert.deepEqual(data, f.data)
  const entry = importedMeshEntry({
    media: 'mesh-import',
    meshImport: {
      ...review,
      title: 'Chair',
      approvedBy: 1,
      approvedAt: '2026-12-20',
      isPublic: false,
    },
  })
  assert.ok(entry && sameImportedReview(entry, review))
  assert.equal(
    importedMeshEntry({
      media: 'mesh-import',
      meshImport: { ...entry, isPublic: true },
    }),
    null,
  )
})
test('revoked entitlement and altered bytes fail closed', async (t) => {
  const f = await fixture(t)
  f.entitlement.ueOnly = true
  await f.writeLedger()
  await assert.rejects(
    readImportedMesh(f.storage, f.id, 'runtime'),
    /entitlement/,
  )
  f.entitlement.ueOnly = false
  await f.writeLedger()
  await writeFile(join(f.runtime, 'model.glb'), Buffer.alloc(f.data.length))
  await assert.rejects(
    readImportedMesh(f.storage, f.id, 'runtime'),
    /bytes changed/,
  )
  await assert.rejects(
    readImportedMesh(f.storage, '../sibling'),
    /Invalid source/,
  )
})

test('Studio sees only an exact owner-approved import and reads no bytes when listing', async (t) => {
  const f = await fixture(t)
  const { review } = await readImportedMesh(f.storage, f.id)
  const payload = {
    media: 'mesh-import',
    meshImport: {
      ...review,
      approvedBy: 1,
      title: 'A studio chair',
      isPublic: false,
      approvedAt: '2026-12-20',
    },
  }
  const owner = {
    id: 20,
    userId: 1,
    attemptFingerprint: importedMeshFingerprint(f.id),
    payload,
  }
  let unexpectedReads = 0
  const never = async () => {
    unexpectedReads++
    throw new Error('ineligible import reached storage')
  }
  assert.equal(await inspectStudioImport(owner, 2, f.storage, {}, never), null)
  assert.equal(
    await inspectStudioImport({ ...owner, userId: 2 }, 2, f.storage, {}, never),
    null,
  )
  assert.equal(
    await inspectStudioImport(
      { ...owner, payload: {} },
      1,
      f.storage,
      {},
      never,
    ),
    null,
  )
  assert.equal(
    await inspectStudioImport(
      { ...owner, attemptFingerprint: 'unregistered' },
      1,
      f.storage,
      {},
      never,
    ),
    null,
  )
  assert.equal(
    await inspectStudioImport(owner, 1, f.storage, { query: 'desk' }, never),
    null,
  )
  assert.equal(unexpectedReads, 0)
  assert.deepEqual(
    await inspectStudioImport(owner, 1, f.storage, { query: 'chair' }),
    {
      item: {
        id: 20,
        title: 'A studio chair',
        bytes: f.data.length,
        triangles: review.triangles,
      },
      data: undefined,
    },
  )
  assert.equal(studioRegistrationMatches(owner, 1), true)
  assert.equal(studioRegistrationMatches(owner, 2), false)
  assert.equal(studioRegistrationMatches({ ...owner, userId: 2 }, 2), false)
  assert.equal(
    studioRegistrationMatches(
      { ...owner, payload: { ...payload, meshDeleted: true } },
      1,
    ),
    false,
  )
  assert.deepEqual(
    (await inspectStudioImport(owner, 1, f.storage, { runtime: true }))?.data,
    f.data,
  )
  f.entitlement.ueOnly = true
  await f.writeLedger()
  assert.equal(await inspectStudioImport(owner, 1, f.storage), null)
  assert.equal(
    await inspectStudioImport(owner, 1, f.storage, { runtime: true }),
    null,
  )
})

test('Studio imports accept only positive Int IDs and strict cursors', () => {
  for (const value of ['0', '01', '1e2', '-1', '2147483648', ['1'], null])
    assert.equal(studioImportCursor(value), null)
  assert.equal(studioImportCursor('2147483647'), 2147483647)
})

test('Studio handoff accepts only the exact opaque source fragment', () => {
  const digest = 'ab'.repeat(32)
  assert.equal(studioUnrealSource('#unreal-import=' + digest), digest)
  for (const hash of [
    '#unreal-import=' + digest + '&path=other',
    '#unreal-import=' + digest.toUpperCase(),
    '?unreal-import=' + digest,
    '#unreal-import=%2Ftmp%2Fmodel.glb',
    '#unreal-import=' + digest.slice(2),
  ])
    assert.equal(studioUnrealSource(hash), null)
})
