import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { createApp, createRouter, toNodeListener } from 'h3'

const require = createRequire(import.meta.url)
const sha = 'a'.repeat(64)
const row = (id, userId, isMature) => ({
  id,
  userId,
  projectSlug: 'holodeck',
  status: 'DONE',
  attempts: 1,
  artImageId: null,
  attemptFingerprint: 'mesh3d:test',
  updatedAt: new Date(0),
  payload: {
    save: { isMature },
    mesh3d: { profile: 'trellis2', referenceArtImageId: id },
    meshDelivery: {
      deliveryReceiptSha256: sha,
      receipt: {
        jobId: id,
        attempt: 1,
        referenceArtImageId: id,
        artifact: { sha256: sha, bytes: 4 },
      },
    },
    meshRig: { taskId: 'rig-test' },
  },
})
globalThis.studioLegacyFixture = {
  rows: [row(4, 8, false), row(3, 7, true), row(2, 8, true), row(1, 7, false)],
  auth: {},
  revoked: false,
  revokeOn: '',
  reads: 0,
}
const g = globalThis.studioLegacyFixture
for (const id of [7, 8])
  g.auth[id] = {
    kind: 'jwt',
    isAdmin: true,
    user: { id, isActive: true, Role: 'ADMIN', showMature: true },
  }
g.auth.guest = {
  kind: 'jwt',
  isAdmin: false,
  user: { id: 13, isActive: true, Role: 'FAMILY', showMature: true },
}
g.auth.server = { ...g.auth[7], kind: 'beta-admin-token' }
const source = {
  client: 'export const GrantLevel = {}',
  authGuard: `
    import { createError, getHeader } from 'h3'
    export async function requireAdminApiUser(event) {
      const s=globalThis.studioLegacyFixture, auth=s.auth[getHeader(event,'authorization')]
      if (!auth?.isAdmin) throw createError({statusCode: auth ? 403 : 401})
      return {...auth,user:{...auth.user,showMature: auth.user.showMature && !s.revoked}}
    }
  `,
  chatMeshAvailability:
    "export { requireAdminApiUser as requireChatMeshAdmin } from './authGuard'",
  prisma: `
    const g=globalThis.studioLegacyFixture
    export default {artJob:{
      findUnique:async({where})=>g.rows.find(row=>row.id===where.id&&(!where.userId||where.userId===row.userId)),
      findMany:async({where})=>g.rows.filter(row=>where.userId ? row.userId===where.userId && row.payload.save.isMature === true : where.OR
        ? !row.payload.save.isMature || row.userId===where.OR[1].userId
        : !row.payload.save.isMature)
    }}
  `,
  artJobPayload: 'export const parseArtJobPayload = value => value',
  error:
    'export const errorHandler = e => ({success:false,statusCode:e.statusCode||500})',
  mesh3dArtJob:
    "export const MESH3D_FINGERPRINT_PREFIX='mesh3d:'; export const isMesh3dRequest = value => !!value?.mesh3d",
  meshDeliveryReceipt: `
    export const meshDigest = v => typeof v === 'string' && v.length===64
    export async function readVerifiedMeshDelivery(_,item) {
      const s=globalThis.studioLegacyFixture; s.reads++
      if(s.revokeOn==='bytes') s.revoked=true
      return {receipt:{artifact:{sha256:'a'.repeat(64)}},bytes:Buffer.from('glTF')}
    }`,
  meshRuntime: `
    export const meshRuntimeEntry=()=>null
    export async function readMeshRuntimeCandidate(input) {
      const s=globalThis.studioLegacyFixture
      if(s.revokeOn==='runtime') s.revoked=true
      return {sha256:input.sourceSha256,bytes:4,data:Buffer.from('glTF')}
    }`,
  meshyRig: `
    export const assertRiggableMesh=()=>{}
    export const meshRigEntry = v=>v || null
    export async function readMeshyRig() {
      const s=globalThis.studioLegacyFixture
      if(s.revokeOn==='rig') s.revoked=true
      return {status:'SUCCEEDED',progress:100,message:null,url:null}
    }`,
  meshRig: 'export const MESH_RIG_MAX_BYTES = 1024',
}
const router = createRouter()
for (const [url, file] of [
  ['/api/art/queue/mesh-showcase', 'mesh-showcase.get.ts'],
  [
    '/api/art/queue/studio-restricted-models',
    'studio-restricted-models.get.ts',
  ],
  ['/api/art/queue/:id/mesh', '[id]/mesh.get.ts'],
  ['/api/art/queue/:id/mesh-runtime', '[id]/mesh-runtime.get.ts'],
  ['/api/art/queue/:id/rig', '[id]/rig.get.ts'],
]) {
  const built = await build({
    entryPoints: [resolve('server/api/art/queue', file)],
    write: false,
    bundle: true,
    format: 'cjs',
    platform: 'node',
    external: ['h3'],
    tsconfigRaw: '{}',
    plugins: [
      {
        name: 'synthetic-studio-routes',
        setup(b) {
          b.onResolve({ filter: /^\.[\/]authGuard$/ }, () => ({
            path: 'authGuard',
            namespace: 'fixture',
          }))
          b.onResolve({ filter: /^(~\/|\.\/)/ }, ({ path, resolveDir }) => {
            const key = path.split('/').at(-1)
            if (Object.hasOwn(source, key))
              return { path: key, namespace: 'fixture' }
            if (path.startsWith('~/'))
              return { path: resolve(path.slice(2) + '.ts') }
            return undefined
          })
          b.onLoad({ filter: /.*/, namespace: 'fixture' }, ({ path }) => ({
            contents: source[path],
          }))
        },
      },
    ],
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', built.outputFiles[0].text)(
    require,
    module,
    module.exports,
  )
  router.get(url, module.exports.default)
}

const server = createServer(toNodeListener(createApp().use(router))).listen(
  0,
  '127.0.0.1',
)
await once(server, 'listening')
const base = 'http://127.0.0.1:' + server.address().port + '/api/art/queue/'
const get = (path, principal) =>
  fetch(base + path, {
    headers: principal ? { authorization: String(principal) } : {},
  })
const previous = process.env.KR_MESH_PRIVATE_DELIVERY_ROOT
process.env.KR_MESH_PRIVATE_DELIVERY_ROOT = '/synthetic-fixture'
try {
  async function list(principal) {
    const response = await get('mesh-showcase', principal)
    assert.equal(response.headers.get('cache-control'), 'private, no-store')
    return (await response.json()).data.map((row) => row.jobId)
  }
  async function privateShelf(principal) {
    const response = await get('studio-restricted-models', principal)
    assert.equal(response.headers.get('cache-control'), 'private, no-store')
    assert.equal(response.status, 200)
    return (await response.json()).data
  }
  assert.deepEqual(
    (await privateShelf(7)).items.map((row) => row.jobId),
    [3],
  )
  assert.deepEqual(
    (await privateShelf(8)).items.map((row) => row.jobId),
    [2],
  )
  assert.equal((await get('studio-restricted-models', 'guest')).status, 403)
  assert.equal((await get('studio-restricted-models', 'server')).status, 404)
  g.auth[7].user.showMature = false
  const off = await get('studio-restricted-models', 7)
  assert.equal(off.status, 404)
  assert.equal((await off.json()).data, undefined)
  g.auth[7].user.showMature = true
  assert.deepEqual(await list(7), [4, 3, 1])
  assert.deepEqual(await list(8), [4, 2, 1])
  assert.deepEqual(await list('server'), [4, 1])
  assert.equal((await get('mesh-showcase', 'guest')).status, 403)
  g.auth[7].user.showMature = false
  assert.deepEqual(await list(7), [4, 1])
  g.auth[7].user.showMature = true
  g.auth[7].user.UserRoles = [{ role: 'CHILD' }]
  assert.deepEqual(await list(7), [4, 1])
  delete g.auth[7].user.UserRoles
  for (const variant of ['mesh', 'mesh-runtime?receipt=1', 'rig']) {
    for (const principal of [8, 'server', 'guest', null]) {
      const result = await get('3/' + variant, principal)
      assert.ok([401, 403, 404].includes(result.status))
      assert.equal(result.headers.get('cache-control'), 'private, no-store')
    }
    assert.equal((await get('4/' + variant, 7)).status, 200)
    assert.equal((await get('3/' + variant, 7)).status, 200)
    g.auth[7].user.isActive = false
    assert.equal((await get('3/' + variant, 7)).status, 404)
    g.auth[7].user.isActive = true
  }
  for (const [variant, step] of [
    ['mesh', 'bytes'],
    ['mesh-runtime?receipt=1', 'runtime'],
    ['rig', 'rig'],
  ]) {
    g.revoked = false
    g.revokeOn = step
    const result = await get('3/' + variant, 7)
    assert.equal(result.status, 404)
    assert.equal(result.headers.get('cache-control'), 'private, no-store')
  }
  console.log(
    'Legacy Studio model, runtime and rig routes isolate owner assets and reject mid-read revocation.',
  )
} finally {
  if (previous === undefined) delete process.env.KR_MESH_PRIVATE_DELIVERY_ROOT
  else process.env.KR_MESH_PRIVATE_DELIVERY_ROOT = previous
  server.close()
}
