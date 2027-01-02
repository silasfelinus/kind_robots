import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { once } from 'node:events'
import { build } from 'esbuild'
import { createApp, createRouter, toNodeListener } from 'h3'

const require = createRequire(import.meta.url)
const state = (globalThis.studioFixture = {
  auth: { user: { id: 7, isActive: true }, isAdmin: true },
  mature: false,
  optimized: false,
  revoking: false,
  readCount: 0,
  where: null,
  blobs: [],
})
const fixtures = {
  '~/server/utils/chatMeshAvailability': [
    "import { createError } from 'h3'",
    'export async function requireChatMeshAdmin(){const a=globalThis.studioFixture.auth;if(!a)throw createError({statusCode:401});if(!a.isAdmin || !a.user.isActive)throw createError({statusCode:403});return a}',
  ].join('\n'),
  '~/server/utils/authGuard':
    'export async function requireAdminApiUser(){return globalThis.studioFixture.auth}',
  '~/server/utils/contentAccess':
    'export function effectiveShowMature(){return globalThis.studioFixture.mature}',
  '~/server/utils/error':
    'export function errorHandler(e){return {success:false,statusCode:e.statusCode||500}}',
  '~/server/utils/prisma': [
    'const s=globalThis.studioFixture',
    'const rows=[{id:43,owner:8},{id:42,owner:7},{id:41,owner:7,mature:true},{id:40,owner:7,deleted:true}]',
    'export default {artJob:{findMany:async({where})=>{s.where=where; return rows.filter(r=>r.owner===where.userId && (!where.id || r.id<where.id.lt) && (!where.payload || !r.mature))}}}',
  ].join('\n'),
  '~/server/utils/meshShowcase': [
    "import { createError } from 'h3'",
    'const s=globalThis.studioFixture',
    "const make=(r)=>({jobId:r.id,attempt:3,sha256:'original-hash',deliveryReceiptSha256:'delivery',isMature:Boolean(r.mature),profile:'mv-turbo',catalog:null})",
    "export const MESH_NOT_DELETED={NOT:{payload:{contains:'meshDeleted'}}}",
    'export const MESH_SHOWCASE_SELECT={}',
    'export const meshShowcaseItem=(r)=>r.deleted ? null : make(r)',
    'export async function findOwnedMeshShowcaseItem(_,id){s.readCount++; if(id!==42||s.auth?.user.id!==7||!s.auth?.isAdmin||(s.revoking && s.readCount>1))throw createError({statusCode:404});return {item:make({id})}}',
    "export async function findAdminMeshShowcaseItem(){throw new Error('Unexpected non-owner route')}",
    "export async function readShowcaseMeshBytes(item){s.blobs.push(['original',item.jobId]);return Buffer.from('original')}",
  ].join('\n'),
  '~/server/utils/meshRuntime': [
    "import { createError } from 'h3'",
    'const s=globalThis.studioFixture',
    "export async function readMeshRuntimeCandidate(item){s.blobs.push(['optimized',item.jobId,item.attempt,item.sourceSha256]);if(!s.optimized)throw createError({statusCode:404});return {data:Buffer.from('optimized'),sha256:'optimized-hash'}}",
  ].join('\n'),
  '~/utils/mesh3dArtJob': "export const MESH3D_FINGERPRINT_PREFIX='mesh3d:'",
}
const router = createRouter()
for (const [url, file] of [
  ['/list', 'server/api/art/queue/studio-models.get.ts'],
  ['/mesh/:id', 'server/api/art/queue/[id]/mesh.get.ts'],
]) {
  const compiled = await build({
    entryPoints: [file],
    write: false,
    bundle: true,
    format: 'cjs',
    platform: 'node',
    external: ['h3'],
    tsconfigRaw: '{}',
    plugins: [
      {
        name: 'studio-owned-routes-fixture',
        setup(b) {
          b.onResolve({ filter: /^~\// }, ({ path }) => ({
            path,
            namespace: 'fixture',
          }))
          b.onLoad({ filter: /.*/, namespace: 'fixture' }, ({ path }) => ({
            contents: fixtures[path],
          }))
        },
      },
    ],
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', compiled.outputFiles[0].text)(
    require,
    module,
    module.exports,
  )
  router.get(url, module.exports.default)
}
const app = createApp().use(router)
const server = createServer(toNodeListener(app)).listen(0, '127.0.0.1')
await once(server, 'listening')
const base = 'http://127.0.0.1:' + server.address().port
try {
  const list = await fetch(base + '/list')
  assert.equal(list.headers.get('cache-control'), 'private, no-store')
  const items = (await list.json()).data.items
  assert.deepEqual(
    items.map((item) => item.jobId),
    [42],
  )
  assert.equal(state.where.userId, 7)
  assert.equal(state.where.status, 'DONE')
  assert.equal(state.blobs.length, 0)
  assert.equal((await fetch(base + '/list?before=NaN')).status, 400)
  state.mature = true
  assert.deepEqual(
    (await (await fetch(base + '/list')).json()).data.items.map((i) => i.jobId),
    [42, 41],
  )
  assert.deepEqual(
    (await (await fetch(base + '/list?before=42')).json()).data.items.map(
      (i) => i.jobId,
    ),
    [41],
  )
  assert.equal((await fetch(base + '/mesh/43?review=owned')).status, 404)
  assert.equal(
    (await fetch(base + '/mesh/42?review=owned&variant=optimized')).status,
    404,
  )
  state.optimized = true
  const optimized = await fetch(
    base + '/mesh/42?review=owned&variant=optimized',
  )
  assert.equal(optimized.headers.get('cache-control'), 'private, no-store')
  assert.equal(await optimized.text(), 'optimized')
  assert.deepEqual(state.blobs.at(-1), ['optimized', 42, 3, 'original-hash'])
  const original = await fetch(base + '/mesh/42?review=owned')
  assert.equal(await original.text(), 'original')
  state.readCount = 0
  state.revoking = true
  assert.equal((await fetch(base + '/mesh/42?review=owned')).status, 404)
  state.auth = { user: { id: 7, isActive: true }, isAdmin: false }
  assert.equal((await fetch(base + '/list')).status, 403)
  state.auth = null
  assert.equal((await fetch(base + '/list')).status, 401)
  console.log(
    'H3 owner/maturity boundaries, paging, private preview, exact optimized delivery and revocation',
  )
} finally {
  server.close()
}
