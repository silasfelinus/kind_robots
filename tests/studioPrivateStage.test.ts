import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { meshSha256 } from '../server/utils/meshDeliveryReceipt'
import { privateStudioStage } from '../server/utils/studioPrivateStage'
import { authorizePrivateStudioImport } from '../server/utils/privateStudioMeshReceipt'
import { inspectStudioImport } from '../server/utils/studioMeshImport'

function fixture() {
  const doc = {
    asset: { version: '2.0' },
    buffers: [{ byteLength: 36 }],
    bufferViews: [{ buffer: 0, byteLength: 36 }],
    accessors: [{ bufferView: 0, type: 'VEC3', componentType: 5126, count: 3 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    nodes: [{ mesh: 0 }],
  }
  const json = Buffer.from(JSON.stringify(doc))
  const size = (json.length + 3) & ~3
  const model = Buffer.alloc(28 + size + 36)
  model.write('glTF')
  model.writeUInt32LE(2, 4)
  model.writeUInt32LE(model.length, 8)
  model.writeUInt32LE(size, 12)
  model.writeUInt32LE(0x4e4f534a, 16)
  model.fill(32, 20, 20 + size)
  json.copy(model, 20)
  model.writeUInt32LE(36, 20 + size)
  model.writeUInt32LE(0x004e4942, 24 + size)
  return model
}

test('private staging is owner-scoped and revocation removes approved catalog and model access', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'studio-stage-'))
  t.after(() => rm(root, { recursive: true }))
  const bytes = fixture()
  const digest = meshSha256(bytes)
  const stage = privateStudioStage(root)
  assert.ok(stage)
  assert.equal(privateStudioStage('relative'), undefined)
  assert.equal(await stage(8, digest), null)
  assert.equal(await stage(7, '../outside'), null)
  const grant = {
    producer: 'owner-staged-glb',
    ownerId: 7,
    rightsId: 'synthetic-owner-grant',
    status: 'active',
    isMature: false,
    license: 'owner-original',
    sourceDigest: digest,
  }
  const ownerPath = join(root, '7', digest)
  await mkdir(ownerPath, { recursive: true })
  await writeFile(join(ownerPath, 'model.glb'), bytes)
  const grantFile = join(ownerPath, 'grant.json')
  const save = (overrides: Record<string, unknown> = {}) =>
    writeFile(grantFile, JSON.stringify({ ...grant, ...overrides }))
  await save()
  const material = await stage(7, digest)
  assert.ok(material)
  const approval = authorizePrivateStudioImport(
    7,
    digest,
    'Private prop',
    material,
  )
  assert.ok(approval)
  const row = {
    id: 1,
    userId: 7,
    attemptFingerprint: approval.attemptFingerprint,
    payload: approval.payload,
  }
  const readPrivate = stage
  const fromLegacy = async () => {
    assert.fail('private staging must not depend on Fab')
  }
  assert.equal(
    (await inspectStudioImport(row, 7, null, { readPrivate }, fromLegacy))?.item
      .title,
    'Private prop',
  )
  assert.deepEqual(
    (
      await inspectStudioImport(
        row,
        7,
        null,
        { runtime: true, readPrivate },
        fromLegacy,
      )
    )?.data,
    bytes,
  )
  assert.equal(await inspectStudioImport(row, 8, null, { readPrivate }), null)
  await symlink(join(root, '7'), join(root, '9'))
  assert.equal(await stage(9, digest), null)
  const secondPath = join(root, '8', digest)
  await mkdir(secondPath, { recursive: true })
  await writeFile(join(secondPath, 'model.glb'), bytes)
  await writeFile(
    join(secondPath, 'grant.json'),
    JSON.stringify({ ...grant, ownerId: 8, rightsId: 'second-owner-grant' }),
  )
  const secondMaterial = await stage(8, digest)
  assert.ok(secondMaterial)
  const secondApproval = authorizePrivateStudioImport(
    8,
    digest,
    'Other private prop',
    secondMaterial,
  )
  assert.ok(secondApproval)
  assert.notEqual(secondApproval.attemptFingerprint, row.attemptFingerprint)
  assert.equal(await inspectStudioImport(row, 8, null, { readPrivate }), null)
  for (const override of [
    { ownerId: 8 },
    { status: 'revoked' },
    { isMature: true },
    { license: 'unknown' },
  ]) {
    await save(override)
    assert.equal(await stage(7, digest), null)
    assert.equal(
      await inspectStudioImport(row, 7, null, {
        runtime: true,
        readPrivate,
      }),
      null,
    )
  }
  await save()
  await writeFile(join(ownerPath, 'model.glb'), Buffer.from('wrong bytes'))
  assert.equal(await stage(7, digest), null)
  assert.deepEqual((await stage(8, digest))?.bytes, bytes)
})
