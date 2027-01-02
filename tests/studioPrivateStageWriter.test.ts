import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { createApp, getRequestHeader, toNodeListener } from 'h3'
import { privateStudioStage } from '../server/utils/studioPrivateStage'
import { createStudioPrivateUpload } from '../server/utils/studioPrivateStageUpload'
import {
  PRIVATE_UPLOAD_BYTES,
  stageStudioUpload,
  studioUploadRoot,
} from '../server/utils/studioPrivateStageWriter'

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

test('the private writer validates before storing, separates owners, and cannot renew a revoked grant', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'studio-intake-'))
  t.after(() => rm(root, { recursive: true }))
  const bytes = fixture()
  const read = privateStudioStage(root)
  assert.ok(read)
  assert.equal(studioUploadRoot(root, '0'), null)
  assert.equal(studioUploadRoot('relative', '1'), null)
  assert.equal(studioUploadRoot(root, '1'), root)
  let writes = 0
  const serialized = async <T>(digest: string, write: () => Promise<T>) => {
    assert.match(digest, /^[0-9a-f]{64}$/)
    writes++
    return write()
  }
  const stage = (owner: number, model = bytes) =>
    stageStudioUpload(root, owner, 'owner-original', model, serialized)
  await assert.rejects(stage(8, Buffer.from('not a GLB')), { statusCode: 400 })
  await assert.rejects(stage(8, Buffer.alloc(PRIVATE_UPLOAD_BYTES + 1)), {
    statusCode: 413,
  })
  assert.equal(writes, 0)
  assert.deepEqual(await readdir(root), [])
  const first = await stage(7)
  const duplicate = await stage(7)
  assert.deepEqual(first, duplicate)
  assert.deepEqual(await readdir(join(root, '7')), [first.sourceSha256])
  assert.equal(await read(8, first.sourceSha256), null)
  const second = await stage(8)
  assert.equal(second.sourceSha256, first.sourceSha256)
  const own = await read(7, first.sourceSha256)
  const peer = await read(8, second.sourceSha256)
  assert.ok(own && peer)
  assert.notEqual(own.rightsId, peer.rightsId)
  const grant = {
    producer: own.producer,
    ownerId: own.ownerId,
    sourceDigest: own.sourceDigest,
    rightsId: own.rightsId,
    license: own.license,
    isMature: own.isMature,
  }
  await writeFile(
    join(root, '7', first.sourceSha256, 'grant.json'),
    JSON.stringify({ ...grant, status: 'revoked' }),
  )
  await assert.rejects(stage(7), { statusCode: 409 })
  assert.equal(await read(7, first.sourceSha256), null)
  assert.deepEqual((await read(8, second.sourceSha256))?.bytes, bytes)
})

test('the actual intake handler rejects unauthenticated and unconfirmed requests before staging', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'studio-http-'))
  t.after(() => rm(root, { recursive: true }))
  const app = createApp()
  app.use(
    '/stage',
    createStudioPrivateUpload({
      async authorize(event) {
        const token = getRequestHeader(event, 'authorization')
        const id =
          token === 'Bearer test-owner-A'
            ? 7
            : token === 'Bearer test-owner-B'
              ? 8
              : 0
        return { user: { id }, isAdmin: id > 0, kind: id ? 'jwt' : 'guest' }
      },
      root: () => root,
      async serialize(_root, _owner, _digest, install) {
        return install()
      },
      error(error) {
        return {
          statusCode:
            error && typeof error === 'object' && 'statusCode' in error
              ? Number(error.statusCode)
              : 500,
        }
      },
    }),
  )
  const server = createServer(toNodeListener(app))
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
  t.after(() => {
    server.close()
  })
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const url = `http://127.0.0.1:${address.port}/stage`
  const request = (owner?: 'A' | 'B', confirmed = true) =>
    fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'model/gltf-binary',
        'X-Studio-Private-Rights': 'owner-original',
        ...(owner && { Authorization: 'Bearer test-owner-' + owner }),
        ...(confirmed && { 'X-Studio-General-Audience': 'confirmed' }),
      },
      body: Uint8Array.from(fixture()),
    })
  assert.equal((await request()).status, 403)
  assert.equal((await request('A', false)).status, 400)
  assert.deepEqual(await readdir(root), [])
  const first = await request('A')
  assert.equal(first.status, 200)
  const { data } = (await first.json()) as {
    data: { sourceSha256: string }
  }
  const second = await request('B')
  assert.equal(second.status, 200)
  const own = privateStudioStage(root)!
  assert.equal((await own(7, data.sourceSha256))?.ownerId, 7)
  assert.equal((await own(8, data.sourceSha256))?.ownerId, 8)
})
