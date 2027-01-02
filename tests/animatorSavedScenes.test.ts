import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import {
  addSceneInstance,
  defaultSceneTransform,
  emptyAnimatorScene,
  setSceneTransform,
  type AnimatorScene,
} from '../utils/animatorScene'
import { loadModule, serveRoutes } from './helpers/animatorSceneServer'

type Save = {
  userId: number
  gameSlug: string
  payload: string
  revision: number
  updatedAt: Date
}
type Job = { id: number; userId: number; payload: string } & Record<
  string,
  unknown
>
type Where = {
  userId?: number
  id?: number
  revision?: number
  gameSlug?: string | { startsWith: string }
  userId_gameSlug?: { userId: number; gameSlug: string }
}

const OWNER = 7
const OTHER = 8
const accounts: Record<string, unknown> = {
  owner: { kind: 'jwt', isAdmin: true, user: { id: OWNER, showMature: false } },
  other: { kind: 'jwt', isAdmin: true, user: { id: OTHER } },
  member: { kind: 'jwt', isAdmin: false, user: { id: OWNER } },
  key: { kind: 'user-api-key', isAdmin: true, user: { id: OWNER } },
}

const state = {
  saves: [] as Save[],
  jobs: [] as Job[],
  entitled: true,
  accounts,
}

const matches = (row: Save, where: Where) => {
  const at = where.userId_gameSlug ?? where
  const slug = at.gameSlug
  return (
    row.userId === at.userId &&
    (typeof slug === 'string'
      ? row.gameSlug === slug
      : row.gameSlug.startsWith((slug as { startsWith: string }).startsWith)) &&
    (where.revision === undefined || row.revision === where.revision)
  )
}

const prisma = {
  arcadeCabinetSave: {
    findUnique: async ({ where }: { where: Where }) =>
      state.saves.find((row) => matches(row, where)) ?? null,
    findMany: async ({ where }: { where: Where }) =>
      state.saves.filter((row) => matches(row, where)),
    count: async ({ where }: { where: Where }) =>
      state.saves.filter((row) => matches(row, where)).length,
    create: async ({ data }: { data: Save }) => {
      state.saves.push({ ...data, revision: 0, updatedAt: new Date() })
    },
    updateMany: async ({
      where,
      data,
    }: {
      where: Where
      data: { payload: string }
    }) => {
      const rows = state.saves.filter((row) => matches(row, where))
      for (const row of rows) {
        row.payload = data.payload
        row.revision++
      }
      return { count: rows.length }
    },
    deleteMany: async ({ where }: { where: Where }) => {
      const kept = state.saves.filter((row) => !matches(row, where))
      const count = state.saves.length - kept.length
      state.saves = kept
      return { count }
    },
  },
  artJob: {
    findFirst: async ({ where }: { where: Where }) =>
      state.jobs.find(
        (job) =>
          job.id === where.id &&
          (where.userId === undefined || job.userId === where.userId) &&
          !job.payload.includes('"meshDeleted":'),
      ) ?? null,
  },
}

Object.assign(globalThis, { sceneFixture: { state, prisma } })

const stubs = {
  prisma: 'export default globalThis.sceneFixture.prisma',
  authGuard: `
    import { createError, getHeader } from 'h3'
    export async function requireHumanApiUser(event) {
      const who = globalThis.sceneFixture.state.accounts[getHeader(event, 'x-who')]
      if (!who) throw createError({ statusCode: 401, message: 'Invalid or expired token.' })
      return who
    }`,
  chatMeshAvailability: 'export async function requireChatMeshAdmin() {}',
  studioMeshImport: `
    export const STUDIO_IMPORT_SELECT = {}
    export async function inspectStudioImport(row, userId) {
      const { entitled } = globalThis.sceneFixture.state
      return entitled && row.userId === userId ? { item: { id: row.id } } : null
    }`,
  meshImportReceipt: `
    export const MESH_IMPORT_PREFIX = 'meshimport:'
    export const importedMeshStorage = () => ({ root: '/r', ledger: '/l' })`,
}

const API = 'server/api/animator-scenes'
let server: Awaited<ReturnType<typeof serveRoutes>>

before(async () => {
  server = await serveRoutes(
    [
      ['get', '/', `${API}/index.get.ts`],
      ['post', '/', `${API}/index.post.ts`],
      ['get', '/:id', `${API}/[id].get.ts`],
      ['put', '/:id', `${API}/[id].put.ts`],
      ['delete', '/:id', `${API}/[id].delete.ts`],
      ['post', '/:id/restore', `${API}/[id]/restore.post.ts`],
    ],
    stubs,
  )
})
after(() => server.close())
beforeEach(() => {
  state.saves = []
  state.entitled = true
  state.jobs = []
})

function mesh(
  id: number,
  userId: number,
  { isPublic = false, isMature = false } = {},
): Job {
  const sha256 = 'a'.repeat(64)
  return {
    id,
    userId,
    status: 'DONE',
    attempts: 1,
    artImageId: null,
    attemptFingerprint: `mesh3d:${id}`,
    updatedAt: new Date(),
    payload: JSON.stringify({
      media: 'mesh-3d',
      mesh3d: {
        schemaVersion: 1,
        profile: 'mv-turbo',
        referenceArtImageId: 5,
        seed: 1,
      },
      save: { isMature },
      meshDelivery: {
        deliveryReceiptSha256: 'b'.repeat(64),
        receipt: {
          jobId: id,
          attempt: 1,
          referenceArtImageId: 5,
          artifact: { sha256, bytes: 10 },
        },
      },
      meshCatalog: {
        schemaVersion: 1,
        status: 'approved',
        title: 'Model',
        isPublic,
        sha256,
        approvedBy: userId,
        approvedAt: '2027-01-01',
      },
    }),
  }
}

async function call(who: string, method: string, path = '/', body?: unknown) {
  const response = await fetch(server.base + path, {
    method,
    headers: { 'x-who': who, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return {
    status: response.status,
    cache: response.headers.get('cache-control'),
    data: (await response.json()).data,
  }
}

function duo(): AnimatorScene {
  let scene = addSceneInstance(emptyAnimatorScene(), 'male-base', 'lead')
  scene = addSceneInstance(scene, 'female-base', 'follow')
  scene = addSceneInstance(scene, 'top-hat', 'prop')
  return setSceneTransform(scene, 'follow', {
    ...defaultSceneTransform(),
    position: [1.5, 0, -2],
  })
}

function withAsset(ref: string) {
  const scene = duo()
  return {
    ...scene,
    instances: [
      ...scene.instances,
      { ...scene.instances[0]!, id: 'extra', assetId: ref },
    ],
  }
}

test('a saved scene reopens exactly, and every save keeps the one before', async () => {
  const scene = duo()
  const created = await call('owner', 'POST', '/', {
    name: ' Duet  one ',
    scene,
  })
  assert.equal(created.status, 200)
  assert.equal(created.cache, 'private, no-store')
  const path = `/${created.data.id}`
  const opened = (await call('owner', 'GET', path)).data
  assert.deepEqual(opened.scene, scene)
  assert.equal(opened.name, 'Duet one')
  assert.equal(opened.hasPrevious, false)

  const next = addSceneInstance(scene, 'top-hat', 'second-hat')
  const change = { name: 'Duet two', scene: next, expectedRevision: 0 }
  assert.equal((await call('owner', 'PUT', path, change)).data.revision, 1)
  assert.equal((await call('owner', 'PUT', path, change)).status, 409)

  const restore = { expectedRevision: 1 }
  const back = await call('owner', 'POST', `${path}/restore`, restore)
  assert.deepEqual(back.data.scene, scene)
  assert.equal(back.data.name, 'Duet one')
  assert.equal(
    (await call('owner', 'POST', `${path}/restore`, restore)).status,
    409,
  )
  assert.equal((await call('owner', 'GET', path)).data.name, 'Duet one')
})

test('another account, a member and an API key never reach a saved scene', async () => {
  const { id } = (
    await call('owner', 'POST', '/', { name: 'Mine', scene: duo() })
  ).data
  const change = { name: 'Taken', scene: duo(), expectedRevision: 0 }
  for (const [who, status] of [
    ['other', 404],
    ['member', 403],
    ['key', 403],
    ['nobody', 401],
  ] as const) {
    assert.equal((await call(who, 'GET', `/${id}`)).status, status)
    assert.equal((await call(who, 'PUT', `/${id}`, change)).status, status)
    assert.equal((await call(who, 'DELETE', `/${id}`)).status, status)
    assert.equal(
      (await call(who, 'POST', `/${id}/restore`, { expectedRevision: 0 }))
        .status,
      status,
    )
  }
  assert.deepEqual((await call('other', 'GET')).data, [])
  const mine = (await call('owner', 'GET')).data
  assert.equal(mine.length, 1)
  assert.equal(mine[0].objects, 3)
  assert.equal((await call('owner', 'GET', `/${id}`)).data.name, 'Mine')
  assert.equal((await call('owner', 'DELETE', `/${id}`)).status, 200)
  assert.equal((await call('owner', 'GET', `/${id}`)).status, 404)
})

test('malformed, raw-path and over-limit saves are refused', async () => {
  for (const body of [
    null,
    { name: '', scene: duo() },
    { name: 'x'.repeat(81), scene: duo() },
    { name: 'Bad', scene: { ...duo(), version: 99 } },
    { name: 'Bad', scene: withAsset('/private/secret.glb') },
    { name: 'Bad', scene: withAsset('https://example.test/a.glb') },
  ])
    assert.equal((await call('owner', 'POST', '/', body)).status, 400)
  assert.equal((await call('owner', 'GET', '/..%2f1')).status, 404)
  for (let i = 0; i < 50; i++)
    await call('owner', 'POST', '/', { name: `Scene ${i}`, scene: duo() })
  const extra = { name: 'One more', scene: duo() }
  assert.equal((await call('owner', 'POST', '/', extra)).status, 409)
  assert.equal((await call('other', 'POST', '/', extra)).status, 200)
})

test('each model reference is rechecked for owner, deletion, maturity and licence', async () => {
  const { blockedSceneRefs } = await loadModule<
    typeof import('../server/utils/animatorSceneAccess')
  >('server/utils/animatorSceneAccess.ts', stubs)
  const reasons = async (ref: string, userId = OWNER, showMature = false) =>
    (await blockedSceneRefs([ref], { userId, showMature }))[0]?.reason
  state.jobs = [
    mesh(1, OWNER),
    mesh(2, OWNER, { isPublic: true }),
    mesh(3, OWNER, { isPublic: true, isMature: true }),
    { ...mesh(4, OWNER), payload: '{"meshDeleted":true}' },
    { ...mesh(5, OWNER), status: 'FAILED' },
    { ...mesh(6, OWNER), attemptFingerprint: 'meshimport:6' },
  ]
  assert.equal(await reasons('male-base', OTHER), undefined)
  assert.equal(await reasons('mesh:1'), undefined)
  assert.equal(await reasons('mesh:1', OTHER), 'unavailable')
  assert.equal(await reasons('mesh:2', OTHER), undefined)
  assert.equal(await reasons('mesh:3'), 'mature')
  assert.equal(await reasons('mesh:3', OWNER, true), undefined)
  assert.equal(await reasons('mesh:3', OTHER, true), 'unavailable')
  assert.equal(await reasons('import:6'), undefined)
  assert.equal(await reasons('import:6', OTHER), 'unavailable')
  state.entitled = false
  assert.equal(await reasons('import:6'), 'unavailable')
  for (const ref of [
    'mesh:4',
    'mesh:5',
    'mesh:99',
    'mesh:0',
    'mesh:99999999999',
    'mesh:1 ',
    'constructor',
    '/holodeck/sets/adult-studio/male-base.glb',
  ])
    assert.equal(await reasons(ref), 'unavailable', ref)
  state.jobs[0] = { ...mesh(1, OWNER), payload: '{"meshDeleted":true}' }
  assert.equal(await reasons('mesh:1'), 'unavailable')
})

test('a withdrawn model is left out on opening but never lost from the save', async () => {
  state.jobs = [mesh(1, OWNER)]
  const scene = withAsset('mesh:1')
  const { id } = (await call('owner', 'POST', '/', { name: 'Mine', scene }))
    .data
  assert.deepEqual((await call('owner', 'GET', `/${id}`)).data.scene, scene)
  assert.equal(
    (await call('other', 'POST', '/', { name: 'Theirs', scene })).status,
    403,
  )

  const kept = state.jobs[0]!.payload
  state.jobs[0]!.payload = '{"meshDeleted":true}'
  const partial = (await call('owner', 'GET', `/${id}`)).data
  assert.deepEqual(partial.withheld, [{ ref: 'mesh:1', reason: 'unavailable' }])
  assert.equal(partial.scene.instances.length, 3)
  const change = { name: 'Mine', scene, expectedRevision: 0 }
  assert.equal((await call('owner', 'PUT', `/${id}`, change)).status, 403)

  state.jobs[0]!.payload = kept
  assert.deepEqual((await call('owner', 'GET', `/${id}`)).data.scene, scene)
})
