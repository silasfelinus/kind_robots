import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import {
  addSceneInstance,
  defaultSceneTransform,
  emptyAnimatorScene,
  setSceneTransform,
  type AnimatorScene,
} from '../utils/animatorScene'
import { defaultCharacter, randomCharacter } from '../utils/characterRecipe'
import { buildGlb } from '../utils/meshGlb'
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

type Share = {
  id: number
  ownerUserId: number
  sceneId: string
  sceneRevision: number
  visibility: string
  name: string
  payload: string
}
type GrantRow = {
  granteeId: number
  subjectType: string
  subjectId: number
  status: string
  expiresAt: Date | null
}

const OWNER = 7
const OTHER = 8
const accounts: Record<string, unknown> = {
  owner: {
    kind: 'jwt',
    isAdmin: true,
    user: { id: OWNER, showMature: true, isActive: true },
  },
  other: { kind: 'jwt', isAdmin: true, user: { id: OTHER, isActive: true } },
  family: {
    kind: 'jwt',
    isAdmin: false,
    user: { id: 9, Role: 'FAMILY', isActive: true },
  },
  member: { kind: 'jwt', isAdmin: false, user: { id: OWNER, isActive: true } },
  key: { kind: 'user-api-key', isAdmin: true, user: { id: OWNER } },
}

const state = {
  saves: [] as Save[],
  jobs: [] as Job[],
  entitled: true,
  accounts,
  shares: [] as Share[],
  grants: [] as GrantRow[],
  pictures: [{ id: 5, isMature: false }],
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

type ShareKey = {
  id?: number
  ownerUserId_sceneId?: { ownerUserId: number; sceneId: string }
}
const findShare = ({ id, ownerUserId_sceneId: at }: ShareKey) =>
  state.shares.find((row) =>
    at
      ? row.ownerUserId === at.ownerUserId && row.sceneId === at.sceneId
      : row.id === id,
  ) ?? null
let nextShare = 100

const prisma = {
  $transaction: (run: (tx: unknown) => Promise<unknown>) => run(prisma),
  animatorSceneShare: {
    findUnique: async ({ where }: { where: ShareKey }) => findShare(where),
    upsert: async (args: {
      where: ShareKey
      create: Omit<Share, 'id'>
      update: Partial<Share>
    }) => {
      const row = findShare(args.where)
      if (row) Object.assign(row, args.update)
      else state.shares.push({ id: nextShare++, ...args.create })
    },
    delete: async ({ where }: { where: ShareKey }) => {
      state.shares = state.shares.filter((row) => row.id !== where.id)
    },
  },
  grant: {
    findFirst: async ({ where }: { where: Partial<GrantRow> }) =>
      state.grants.find(
        (row) =>
          row.granteeId === where.granteeId &&
          row.subjectType === where.subjectType &&
          row.subjectId === where.subjectId &&
          row.status === where.status &&
          (!row.expiresAt || row.expiresAt > new Date()),
      ) ?? null,
    updateMany: async ({
      where,
      data,
    }: {
      where: Partial<GrantRow>
      data: Partial<GrantRow>
    }) => {
      for (const row of state.grants)
        if (
          row.subjectType === where.subjectType &&
          row.subjectId === where.subjectId
        )
          Object.assign(row, data)
    },
  },
  artImage: {
    findUnique: async ({ where }: { where: { id: number } }) =>
      state.pictures.find((row) => row.id === where.id) ?? null,
  },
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
        row.updatedAt = new Date()
      }
      return { count: rows.length }
    },
    upsert: async ({
      where,
      create,
      update,
    }: {
      where: Where
      create: Save
      update: { payload: string }
    }) => {
      const row = state.saves.find((save) => matches(save, where))
      if (row)
        Object.assign(row, {
          payload: update.payload,
          revision: row.revision + 1,
          updatedAt: new Date(),
        })
      else state.saves.push({ ...create, revision: 0, updatedAt: new Date() })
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
    }
    export const getOptionalApiUser = async (event) =>
      globalThis.sceneFixture.state.accounts[getHeader(event, 'x-who')] ?? null`,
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
const CAST = 'server/api/animator-characters'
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
      ['put', '/:id/share', `${API}/[id]/share.put.ts`],
      ['delete', '/:id/share', `${API}/[id]/share.delete.ts`],
      ['get', '/shared/:share', `${API}/shared/[share].get.ts`],
      ['get', '/cast', `${CAST}/index.get.ts`],
      ['post', '/cast', `${CAST}/index.post.ts`],
      ['get', '/cast/:id', `${CAST}/[id].get.ts`],
      ['put', '/cast/:id', `${CAST}/[id].put.ts`],
      ['delete', '/cast/:id', `${CAST}/[id].delete.ts`],
      ['put', '/cast/:id/holodeck', `${CAST}/[id]/holodeck.put.ts`],
      ['delete', '/cast/:id/holodeck', `${CAST}/[id]/holodeck.delete.ts`],
      ['get', '/room/:ref', 'server/api/holodeck/characters/[ref].get.ts'],
    ],
    stubs,
  )
})
after(() => server.close())
beforeEach(() => {
  state.saves = []
  state.entitled = true
  state.jobs = []
  state.shares = []
  state.grants = []
  state.pictures = [{ id: 5, isMature: false }]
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

async function save(scene: AnimatorScene | ReturnType<typeof withAsset>) {
  return (await call('owner', 'POST', '/', { name: 'Show', scene })).data
}
const share = (id: string, visibility: string, expectedRevision = 0) =>
  call('owner', 'PUT', `/${id}/share`, { visibility, expectedRevision })
const open = async (who: string, id: number) =>
  (await call(who, 'GET', `/shared/${id}`)).status
const give = (subjectId: number, granteeId: number, expiresAt?: Date) =>
  state.grants.push({
    granteeId,
    subjectType: 'ANIMATOR_SCENE',
    subjectId,
    status: 'ACTIVE',
    expiresAt: expiresAt ?? null,
  })

test('sharing is refused while anything in the scene is private', async () => {
  state.jobs = [
    mesh(1, OWNER),
    mesh(2, OWNER, { isPublic: true, isMature: true }),
    { ...mesh(3, OWNER), attemptFingerprint: 'meshimport:3' },
    mesh(4, OWNER, { isPublic: true }),
  ]
  for (const [ref, reason] of [
    ['mesh:1', 'private'],
    ['mesh:2', 'mature'],
    ['import:3', 'private'],
  ] as const) {
    const scene = await save(withAsset(ref))
    assert.deepEqual(scene.blockers, [{ ref, reason }])
    for (const visibility of ['SHARED', 'PUBLIC'])
      assert.equal((await share(scene.id, visibility)).status, 409)
  }
  const nested = await save(withAsset('mesh:4'))
  state.pictures[0]!.isMature = true
  assert.equal((await share(nested.id, 'PUBLIC')).status, 409)
  state.pictures = []
  assert.equal((await share(nested.id, 'PUBLIC')).status, 409)
  assert.deepEqual(state.shares, [])
  assert.ok(!state.jobs[0]!.payload.includes('"isPublic":true'))
})

test('only the people picked can open a shared scene, until it is withdrawn', async () => {
  const { id } = await save(duo())
  assert.equal((await share(id, 'EVERYONE')).status, 400)
  assert.equal((await share(id, 'SHARED', 3)).status, 409)
  const shared = (await share(id, 'SHARED')).data.share
  assert.equal(shared.visibility, 'SHARED')
  assert.equal(await open('owner', shared.id), 200)
  for (const who of ['other', 'nobody'])
    assert.equal(await open(who, shared.id), 404)
  give(shared.id, OTHER, new Date(Date.now() - 1000))
  assert.equal(await open('other', shared.id), 404)
  give(shared.id, OTHER)
  assert.equal(await open('other', shared.id), 200)
  assert.equal((await call('other', 'GET', `/${id}`)).status, 404)
  assert.equal((await call('other', 'DELETE', `/${id}/share`)).status, 404)
  assert.equal(await open('other', shared.id), 200)

  const withdrawn = await call('owner', 'DELETE', `/${id}/share`)
  assert.equal(withdrawn.data.share, null)
  assert.equal(await open('other', shared.id), 404)
  const again = (await share(id, 'SHARED')).data.share
  assert.equal(await open('other', again.id), 404)
  assert.equal((await call('owner', 'DELETE', `/${id}`)).status, 200)
  assert.equal(await open('owner', again.id), 404)
})

test('later edits stay private, and a model made private closes the copy', async () => {
  state.jobs = [mesh(4, OWNER, { isPublic: true }), mesh(1, OWNER)]
  const first = withAsset('mesh:4')
  const { id } = await save(first)
  const { share: made } = (await share(id, 'PUBLIC')).data
  const change = {
    name: 'Secret draft',
    scene: withAsset('mesh:1'),
    expectedRevision: 0,
  }
  const edited = (await call('owner', 'PUT', `/${id}`, change)).data
  assert.equal(edited.share.outdated, true)
  assert.equal(edited.share.live, true)
  const seen = (await call('nobody', 'GET', `/shared/${made.id}`)).data
  assert.equal(seen.name, 'Show')
  assert.deepEqual(seen.scene, first)
  assert.equal((await share(id, 'PUBLIC', 1)).status, 409)
  assert.equal(await open('nobody', made.id), 200)

  state.jobs[0] = mesh(4, OWNER)
  assert.equal(await open('nobody', made.id), 404)
  assert.equal(await open('owner', made.id), 404)
  const head = (await call('owner', 'GET', `/${id}`)).data
  assert.equal(head.share.live, false)
  state.jobs[0] = mesh(4, OWNER, { isPublic: true })
  assert.equal(await open('nobody', made.id), 200)
})

test('a built character opens, changes and goes only for its owner', async () => {
  const recipe = randomCharacter(7, 'animal')
  const made = await call('owner', 'POST', '/cast', { name: ' Moss ', recipe })
  assert.equal(made.status, 200)
  const path = `/cast/${made.data.id}`
  const opened = await call('owner', 'GET', path)
  assert.deepEqual(opened.data, {
    id: made.data.id,
    name: 'Moss',
    revision: 0,
    recipe,
  })
  assert.equal(opened.cache, 'private, no-store')

  const change = {
    name: 'Moss two',
    recipe: defaultCharacter(),
    expectedRevision: 0,
  }
  for (const who of ['other', 'member', 'key', 'nobody']) {
    assert.ok((await call(who, 'GET', path)).status >= 401)
    assert.ok((await call(who, 'PUT', path, change)).status >= 401)
    assert.ok((await call(who, 'DELETE', path)).status >= 401)
  }
  assert.deepEqual((await call('other', 'GET', '/cast')).data, [])

  assert.equal((await call('owner', 'PUT', path, change)).data.revision, 1)
  assert.equal((await call('owner', 'PUT', path, change)).status, 409)
  assert.deepEqual((await call('owner', 'GET', '/cast')).data, [
    { id: made.data.id, name: 'Moss two', readable: true, holodeck: 'out' },
  ])
  assert.deepEqual((await call('owner', 'GET', '/')).data, [])
  assert.equal((await call('owner', 'DELETE', path)).status, 200)
  assert.equal((await call('owner', 'GET', path)).status, 404)
})

test('only a whole, known recipe is stored', async () => {
  const recipe = defaultCharacter()
  for (const body of [
    { name: '', recipe },
    { name: 'x'.repeat(61), recipe },
    { name: 'Odd', recipe: { ...recipe, script: 'x' } },
    {
      name: 'Odd',
      recipe: { ...recipe, parts: { ...recipe.parts, hair: '../../x' } },
    },
    { name: 'Odd', recipe: { ...recipe, colors: { skin: 'url(x)' } } },
  ])
    assert.equal((await call('owner', 'POST', '/cast', body)).status, 400)
  assert.equal(state.saves.length, 0)
})

test('a scene casts its owner’s characters and is never shared with them', async () => {
  const { id } = (
    await call('owner', 'POST', '/cast', {
      name: 'Dot',
      recipe: defaultCharacter(),
    })
  ).data
  const scene = withAsset(`built:${id}`)
  assert.equal(
    (await call('other', 'POST', '/', { name: 'Not mine', scene })).status,
    403,
  )
  const saved = await call('owner', 'POST', '/', { name: 'Cast', scene })
  assert.equal(saved.status, 200)
  assert.deepEqual(saved.data.blockers, [
    { ref: `built:${id}`, reason: 'private' },
  ])
  const share = await call('owner', 'PUT', `/${saved.data.id}/share`, {
    visibility: 'SHARED',
    expectedRevision: 0,
  })
  assert.ok(share.status >= 400)
  assert.equal(state.shares.length, 0)

  await call('owner', 'DELETE', `/cast/${id}`)
  const opened = await call('owner', 'GET', `/${saved.data.id}`)
  assert.deepEqual(opened.data.withheld, [
    { ref: `built:${id}`, reason: 'unavailable' },
  ])
})

function lightFigure(change: object = {}) {
  const doc = {
    asset: { version: '2.0' },
    buffers: [{ byteLength: 4 }],
    accessors: [{ count: 3 }],
    meshes: [{ primitives: [{ indices: 0 }] }],
    skins: [{}],
    animations: ['idle', 'walk', 'wave', 'dance'].map((name) => ({ name })),
    ...change,
  }
  return buildGlb(doc as never, new Uint8Array(4))
}

test('a character reaches Holodeck only when its owner sends it, and leaves with it', async () => {
  const { id } = (
    await call('owner', 'POST', '/cast', {
      name: 'Dot',
      recipe: defaultCharacter(),
    })
  ).data
  const put = (who: string, body: Uint8Array, revision = 0) =>
    fetch(`${server.base}/cast/${id}/holodeck?revision=${revision}`, {
      method: 'PUT',
      headers: { 'x-who': who, 'content-type': 'model/gltf-binary' },
      body: body as Uint8Array<ArrayBuffer>,
    }).then(({ status }) => status)
  const see = (who: string, ref = `${OWNER}-${id}`) =>
    fetch(`${server.base}/room/${ref}`, { headers: { 'x-who': who } })
  const standing = async () =>
    (await call('owner', 'GET', '/cast')).data[0].holodeck

  assert.equal((await see('owner')).status, 404)
  assert.ok((await put('other', lightFigure())) >= 401)
  assert.equal(await put('owner', lightFigure(), 3), 409)
  for (const odd of [
    lightFigure({ skins: [] }),
    lightFigure({ animations: [] }),
    lightFigure({ accessors: [{ count: 90_000 }] }),
    lightFigure({ extensionsUsed: ['KHR_lights_punctual'] }),
    new Uint8Array(40),
  ])
    assert.equal(await put('owner', odd), 400)
  assert.equal(await standing(), 'out')

  const figure = lightFigure()
  assert.equal(await put('owner', figure), 200)
  assert.equal(await standing(), 'in')
  for (const who of ['owner', 'family']) {
    const seen = await see(who)
    assert.equal(seen.status, 200)
    assert.match(seen.headers.get('etag')!, /^"[a-f0-9]{64}"$/)
    assert.deepEqual(new Uint8Array(await seen.arrayBuffer()), figure)
  }
  for (const who of ['member', 'key', 'nobody'])
    assert.ok((await see(who)).status >= 401)
  assert.equal((await see('owner', `8-${id}`)).status, 404)

  await new Promise((later) => setTimeout(later, 5))
  await call('owner', 'PUT', `/cast/${id}`, {
    name: 'Dot',
    recipe: randomCharacter(2, 'robot'),
    expectedRevision: 0,
  })
  assert.equal(await standing(), 'behind')
  assert.equal(await put('owner', figure, 1), 200)
  assert.equal(await standing(), 'in')

  await call('owner', 'DELETE', `/cast/${id}`)
  assert.equal((await see('owner')).status, 404)
  assert.equal(state.saves.length, 0)
})
