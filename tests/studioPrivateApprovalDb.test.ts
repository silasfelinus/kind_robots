import assert from 'node:assert/strict'
import { lstat, realpath } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { test } from 'node:test'
import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import { createApp, toNodeListener } from 'h3'
import type { PrismaClient } from '~/prisma/generated/prisma/client'
import { meshSha256 } from '../server/utils/meshDeliveryReceipt'
import {
  authorizePrivateStudioImport,
  type ReadPrivateStudioMaterial,
} from '../server/utils/privateStudioMeshReceipt'
import { createStudioMeshApprovalHandler } from '../server/utils/studioMeshApprovalHandler'
import { studioPrivateApprovalDb } from '../server/utils/studioPrivateApprovalDb'

const socket = process.env.KR_STUDIO_APPROVAL_FIXTURE_SOCKET
const fixturePort = process.env.KR_STUDIO_APPROVAL_FIXTURE_PORT

function syntheticGlb() {
  const document = Buffer.from(
    JSON.stringify({
      asset: { version: '2.0' },
      buffers: [{ byteLength: 36 }],
      bufferViews: [{ buffer: 0, byteLength: 36 }],
      accessors: [
        { bufferView: 0, type: 'VEC3', componentType: 5126, count: 3 },
      ],
      meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
      nodes: [{ mesh: 0 }],
    }),
  )
  const length = (document.length + 3) & ~3
  const data = Buffer.alloc(28 + length + 36)
  data.write('glTF')
  data.writeUInt32LE(2, 4)
  data.writeUInt32LE(data.length, 8)
  data.writeUInt32LE(length, 12)
  data.writeUInt32LE(0x4e4f534a, 16)
  data.fill(32, 20, 20 + length)
  document.copy(data, 20)
  data.writeUInt32LE(36, 20 + length)
  data.writeUInt32LE(0x004e4942, 24 + length)
  return data
}

test(
  'private Studio approval holds owner exclusivity through actual Prisma/MariaDB commit and rollback',
  {
    skip: !socket && !fixturePort,
    timeout: 20_000,
  },
  async (t) => {
    let connection:
      | { socketPath: string; user: string }
      | {
          host: string
          port: number
          user: string
          password: string
        }
    if (socket) {
      assert.ok(
        socket.startsWith('/tmp/') && socket.endsWith('/studio-mariadb.sock'),
      )
      assert.equal(await realpath(socket), socket)
      assert.ok((await lstat(socket)).isSocket())
      const directory = await lstat(dirname(socket))
      assert.equal(directory.uid, process.getuid?.())
      assert.equal(
        directory.mode & 0o077,
        0,
        'fixture socket must be owner-only',
      )
      connection = { socketPath: socket, user: 'root' }
    } else {
      const port = Number(fixturePort)
      const password = process.env.KR_STUDIO_APPROVAL_FIXTURE_PASSWORD
      assert.ok(Number.isInteger(port) && port >= 20_000 && port <= 65_535)
      assert.ok(
        password && /^[a-f0-9]{64}$/.test(password),
        'a fresh synthetic login is required',
      )
      connection = { host: '127.0.0.1', port, user: 'studio_fixture', password }
    }
    const generated = pathToFileURL(
      resolve('prisma/generated/studio-private-fixture/client.ts'),
    ).href
    const fixture = await import(generated)
    const db: PrismaClient = new fixture.PrismaClient({
      adapter: new PrismaMariaDb({
        ...connection,
        database: 'kr_studio_private_approval_fixture',
        connectionLimit: 4,
      }),
    })
    t.after(() => db.$disconnect())
    const marker = await db.$queryRaw<
      Array<{ id: number }>
    >`SELECT id FROM StudioApprovalProofMarker`
    assert.deepEqual(
      marker,
      [{ id: 252225 }],
      'a synthetic schema marker is mandatory before mutation',
    )
    assert.equal(await db.artJob.count(), 0, 'fixture must start empty')

    const bytes = syntheticGlb()
    const digest = meshSha256(bytes)
    const read: ReadPrivateStudioMaterial = async (owner, sourceDigest) =>
      ![1, 2].includes(owner) || sourceDigest !== digest
        ? null
        : {
            ownerId: owner,
            sourceDigest,
            bytes,
            producer: 'owner-staged-glb',
            rightsId: 'fixture-owner-' + owner,
            license: 'owner-original',
            status: 'active',
            isMature: false,
          }
    const adapter = studioPrivateApprovalDb(db, read)
    const held = Promise.withResolvers<void>()
    const unlock = Promise.withResolvers<void>()
    let calls = 0
    const app = createApp()
    const route = '/api/art/meshes/import-candidates'
    app.use(
      route,
      createStudioMeshApprovalHandler({
        authorize: async () => ({ kind: 'jwt', user: { id: 1 } }),
        legacy: async () => {
          throw new Error('unexpected legacy call')
        },
        error: (error) => ({
          statusCode: (error as { statusCode?: number }).statusCode ?? 500,
        }),
        privateApproval: {
          read,
          withFingerprint(owner, key, approve) {
            const first = ++calls === 1
            return adapter.withFingerprint(owner, key, async (tx) => {
              const result = await approve(tx)
              if (first) {
                held.resolve()
                await unlock.promise
              }
              return result
            })
          },
        },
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
    assert.ok(address && typeof address !== 'string')
    const submit = () =>
      fetch('http://127.0.0.1:' + address.port + route, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studio: true,
          producer: 'owner-staged-glb',
          sourceSha256: digest,
          runtimeSha256: digest,
          title: 'Fixture stage',
        }),
      })
    const first = submit()
    await Promise.race([
      held.promise,
      first.then((r) => {
        throw new Error('early approval: ' + r.status)
      }),
    ])
    let duplicateResolved = false
    const duplicate = submit().then((response) => {
      duplicateResolved = true
      return response
    })
    try {
      for (let i = 0; calls < 2 && i < 50; i++) await delay(20)
      assert.equal(calls, 2)
      await delay(100)
      assert.equal(duplicateResolved, false)
      assert.equal(
        await db.artJob.count(),
        0,
        'first synthetic insert is not visible before commit',
      )
    } finally {
      unlock.resolve()
    }
    const [created, reused] = await Promise.all([first, duplicate])
    assert.equal(created.status, 201)
    assert.equal(reused.status, 200)
    assert.equal((await created.json()).data.id, (await reused.json()).data.id)
    assert.equal(await db.artJob.count({ where: { userId: 1 } }), 1)

    const material = (await read(2, digest))!
    const authorized = authorizePrivateStudioImport(
      2,
      digest,
      'Rollback fixture',
      material,
    )!
    const draft = {
      userId: 2,
      projectSlug: 'holodeck' as const,
      engine: 'CUSTOM' as const,
      status: 'DONE' as const,
      attemptFingerprint: authorized.attemptFingerprint,
      payload: {
        ...authorized.payload,
        meshImport: {
          ...authorized.payload.meshImport,
          approvedAt: new Date().toISOString(),
        },
      },
    }
    const staged = Promise.withResolvers<void>()
    const rollback = Promise.withResolvers<void>()
    const falling = assert.rejects(
      adapter.withFingerprint(2, draft.attemptFingerprint, async (tx) => {
        await tx.create(draft)
        staged.resolve()
        await rollback.promise
        throw new Error('fixture requires rollback')
      }),
      /fixture requires rollback/,
    )
    await Promise.race([
      staged.promise,
      falling.then(() => {
        throw new Error('rollback did not stage')
      }),
    ])
    const retry = adapter.withFingerprint(
      2,
      draft.attemptFingerprint,
      async (tx) => {
        assert.equal(
          await tx.find(),
          null,
          'failed approval must leave no candidate behind',
        )
        return tx.create(draft)
      },
    )
    try {
      assert.equal(await db.artJob.count({ where: { userId: 2 } }), 0)
    } finally {
      rollback.resolve()
    }
    await Promise.all([falling, retry])
    assert.equal(await db.artJob.count({ where: { userId: 2 } }), 1)
    await assert.rejects(
      adapter.withFingerprint(2, draft.attemptFingerprint, (tx) =>
        tx.create({ ...draft, userId: 1 }),
      ),
    )
    await assert.rejects(
      adapter.withFingerprint(77, draft.attemptFingerprint, async () =>
        assert.fail('missing owner cannot enter'),
      ),
    )
  },
)
