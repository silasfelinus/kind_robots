import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { test, type TestContext } from 'node:test'
import { createApp, createError, getHeader, toNodeListener } from 'h3'
import { meshSha256 } from '../server/utils/meshDeliveryReceipt'
import { createStudioMeshApprovalHandler } from '../server/utils/studioMeshApprovalHandler'
import { inspectStudioImport } from '../server/utils/studioMeshImport'
import type { PrivateStudioMaterial } from '../server/utils/privateStudioMeshReceipt'

const PATH = '/api/art/meshes/import-candidates'
type Deps = Parameters<typeof createStudioMeshApprovalHandler>[0]
type Adapter = NonNullable<Deps['privateApproval']>
type FixtureTransaction = Parameters<
  Parameters<Adapter['withFingerprint']>[2]
>[0]
const minimalGlb = () => {
  const doc = Buffer.from(
    JSON.stringify({
      asset: { version: '2.0' },
      buffers: [{ byteLength: 36 }],
      bufferViews: [{ buffer: 0, byteLength: 36 }],
      accessors: [
        { bufferView: 0, type: 'VEC3', componentType: 5126, count: 3 },
      ],
      meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
      nodes: [{ mesh: 0 }],
      scenes: [{ nodes: [0] }],
      scene: 0,
    }),
  )
  const size = (doc.length + 3) & ~3
  const bytes = Buffer.alloc(28 + size + 36)
  bytes.write('glTF')
  bytes.writeUInt32LE(2, 4)
  bytes.writeUInt32LE(bytes.length, 8)
  bytes.writeUInt32LE(size, 12)
  bytes.writeUInt32LE(0x4e4f534a, 16)
  bytes.fill(32, 20, size + 20)
  doc.copy(bytes, 20)
  bytes.writeUInt32LE(36, size + 20)
  bytes.writeUInt32LE(0x004e4942, size + 24)
  return bytes
}

async function setup(t: TestContext, deps: Partial<Deps> = {}) {
  const app = createApp()
  const calls = { legacy: 0 }
  app.use(
    PATH,
    createStudioMeshApprovalHandler({
      async authorize(event) {
        const kind = getHeader(event, 'authorization')
        if (!kind) throw createError({ statusCode: 403 })
        return {
          kind: kind === 'fixture-key' ? 'api-key' : 'jwt',
          user: { id: kind === 'fixture-owner' ? 1 : 2 },
        }
      },
      async legacy() {
        calls.legacy++
        return { success: true, data: { id: 99 } }
      },
      error(error) {
        const statusCode = (error as { statusCode?: number }).statusCode ?? 500
        return { success: false, statusCode }
      },
      ...deps,
    }),
  )
  const server = createServer(toNodeListener(app))
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(
    () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()))
      }),
  )
  const address = server.address()
  if (!address || typeof address === 'string')
    throw new Error('fixture did not bind')
  const url = 'http://127.0.0.1:' + address.port + PATH
  const send = (data: Record<string, unknown>, authorization?: string) =>
    fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authorization ? { Authorization: authorization } : {}),
      },
      body: JSON.stringify(data),
    })
  return { send, calls }
}

const bytes = minimalGlb()
const digest = meshSha256(bytes)
const request = {
  studio: true,
  producer: 'owner-staged-glb',
  sourceSha256: digest,
  runtimeSha256: digest,
  title: 'Synthetic portable stage',
}

test('same HTTP handler keeps the installed legacy path and denies an unconfigured producer', async (t) => {
  const { send, calls } = await setup(t)
  assert.equal((await send(request)).status, 403)
  assert.equal((await send(request, 'fixture-key')).status, 403)
  assert.equal(
    (await send({ ...request, studio: false }, 'fixture-owner')).status,
    403,
  )
  assert.equal(
    (await send({ ...request, producer: 'spoofed' }, 'fixture-owner')).status,
    400,
  )
  const disabled = await send(request, 'fixture-owner')
  assert.equal(disabled.status, 503)
  assert.equal(disabled.headers.get('cache-control'), 'private, no-store')
  assert.equal(calls.legacy, 0)
  assert.equal(
    (await send({ ...request, producer: undefined }, 'fixture-owner')).status,
    200,
  )
  assert.equal(calls.legacy, 1)
})

test('signed-in owner HTTP approval rechecks rights within the canonical transaction and keeps duplicates private', async (t) => {
  const material: PrivateStudioMaterial = {
    producer: 'owner-staged-glb',
    ownerId: 1,
    rightsId: 'synthetic-owner-proof',
    license: 'owner-original',
    status: 'active',
    isMature: false,
    sourceDigest: digest,
    bytes,
  }
  let creates = 0
  let beforeLock: (() => void) | undefined
  let stored:
    (Parameters<FixtureTransaction['create']>[0] & { id: number }) | undefined
  const read = async () => ({ ...material })
  let tail = Promise.resolve()
  const { send } = await setup(t, {
    privateApproval: {
      read,
      withFingerprint(owner, fingerprint, approve) {
        assert.equal(owner, 1)
        const result = tail.then(async () => {
          beforeLock?.()
          return approve({
            find: async () => stored ?? null,
            create: async (data) => {
              assert.equal(data.attemptFingerprint, fingerprint)
              stored = { ...data, id: ++creates }
              return { id: stored.id }
            },
          })
        })
        tail = result.then(
          () => {},
          () => {},
        )
        return result
      },
    },
  })
  assert.equal(
    (await send({ ...request, runtimeSha256: '0'.repeat(64) }, 'fixture-owner'))
      .status,
    400,
  )
  assert.equal((await send(request, 'fixture-other')).status, 409)
  material.isMature = true
  assert.equal((await send(request, 'fixture-owner')).status, 409)
  material.isMature = false
  beforeLock = () => {
    material.status = 'revoked'
  }
  assert.equal((await send(request, 'fixture-owner')).status, 409)
  assert.equal(creates, 0)
  material.status = 'active'
  beforeLock = undefined
  const replies = await Promise.all([
    send(request, 'fixture-owner'),
    send(request, 'fixture-owner'),
  ])
  assert.deepEqual(replies.map((r) => r.status).sort(), [200, 201])
  for (const reply of replies) assert.equal((await reply.json()).data.id, 1)
  assert.equal(creates, 1)
  assert.ok(stored)
  assert.deepEqual(stored.payload.save, { isPublic: false, isMature: false })
  assert.equal(stored.projectSlug, 'holodeck')
  assert.equal(stored.engine, 'CUSTOM')
  assert.equal(stored.payload.meshImport.approvedBy, 1)
  assert.ok(Number.isFinite(Date.parse(stored.payload.meshImport.approvedAt)))
  const unused = { root: '/unused', ledger: '/unused' }
  assert.deepEqual(
    (
      await inspectStudioImport(stored, 1, unused, {
        readPrivate: read,
        runtime: true,
      })
    )?.data,
    bytes,
  )
  material.status = 'revoked'
  assert.equal(
    await inspectStudioImport(stored, 1, unused, {
      readPrivate: read,
      runtime: true,
    }),
    null,
  )
  assert.equal((await send(request, 'fixture-owner')).status, 409)
  assert.equal(creates, 1)
})
