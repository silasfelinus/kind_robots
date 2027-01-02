import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, type TestContext } from 'node:test'
import {
  createApp,
  createError,
  createRouter,
  getRequestHeader,
  toNodeListener,
} from 'h3'
import { createModelInstallRoutes } from '../server/utils/modelInstallRoutes'
import {
  modelFileName,
  recordedModelBytes,
} from '../server/utils/modelInstalls'

const bytes = Buffer.from('a finished model, as far as this site can tell')
const sha256 = createHash('sha256').update(bytes).digest('hex')

async function site(t: TestContext, open = true) {
  const root = await mkdtemp(join(tmpdir(), 'model-installs-'))
  const folder = join(root, 'model-installs')
  const routes = createModelInstallRoutes({
    open,
    root: async () => folder,
    recordedBytes: async (hash) => {
      if (hash === sha256) return bytes.length
      throw createError({ statusCode: 403, message: 'No record.' })
    },
    authorizeMachine: async (event) => {
      const caller = getRequestHeader(event, 'authorization')
      if (!caller) throw createError({ statusCode: 401, message: 'No.' })
      return { isAdmin: caller === 'Bearer home', isServerKey: false }
    },
    error: (error) => {
      const { statusCode = 500, message } = error as {
        statusCode?: number
        message: string
      }
      return { success: false, message, statusCode }
    },
  })
  const router = createRouter()
    .get('/installs', routes.waiting)
    .get('/installs/:sha256', routes.status)
    .put('/installs/:sha256', routes.upload)
    .get('/installs/:sha256/file', routes.file)
    .post('/installs/:sha256/result', routes.result)
  const server = createServer(toNodeListener(createApp().use(router)))
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  t.after(async () => {
    server.closeAllConnections()
    server.close()
    await rm(root, { recursive: true })
  })
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  const ask = (path: string, init: RequestInit = {}) =>
    fetch(base + '/installs' + path, init)
  const send = (hash: string, body: Buffer, name = 'Midnight%20Cat.glb') =>
    ask('/' + hash, {
      method: 'PUT',
      body: new Uint8Array(body),
      headers: { 'x-model-name': name },
    })
  const home = { authorization: 'Bearer home' }
  const waiting = async () =>
    (await (await ask('', { headers: home })).json()).data.models
  return { folder, ask, send, home, waiting }
}

test('a recorded model waits privately, goes home once, and leaves no copy', async (t) => {
  const { folder, ask, send, home, waiting } = await site(t)
  assert.equal((await send(sha256, bytes)).status, 200)
  assert.equal((await send(sha256, bytes)).status, 200)
  assert.deepEqual(await waiting(), [
    { sha256, name: 'Midnight Cat.glb', bytes: bytes.length },
  ])
  const seen = await (await ask('/' + sha256)).json()
  assert.deepEqual(seen.data, { status: 'waiting' })

  for (const [path, method] of [
    ['', 'GET'],
    [`/${sha256}/file`, 'GET'],
    [`/${sha256}/result`, 'POST'],
  ] as const) {
    assert.equal((await ask(path, { method })).status, 401)
    const stranger = { authorization: 'Bearer stranger' }
    assert.equal((await ask(path, { method, headers: stranger })).status, 403)
  }

  const file = await ask(`/${sha256}/file`, { headers: home })
  assert.deepEqual(Buffer.from(await file.arrayBuffer()), bytes)
  const told = await ask(`/${sha256}/result`, {
    method: 'POST',
    headers: { ...home, 'content-type': 'application/json' },
    body: JSON.stringify({ status: 'installed' }),
  })
  assert.deepEqual((await told.json()).data, { status: 'installed' })
  assert.deepEqual(await waiting(), [])
  assert.deepEqual(await readdir(join(folder, sha256)), ['entry.json'])
  const again = await send(sha256, bytes)
  assert.equal((await again.json()).data.status, 'installed')
  assert.deepEqual(await waiting(), [])
})

test('only the recorded bytes are kept, and a closed door takes nothing', async (t) => {
  const { folder, send, waiting } = await site(t)
  const altered = Buffer.from(bytes)
  altered[0]! ^= 1
  assert.equal((await send(sha256, altered)).status, 400)
  assert.equal((await send(sha256, bytes.subarray(1))).status, 400)
  assert.equal((await send('0'.repeat(64), bytes)).status, 403)
  assert.equal((await send('..%2Fx', bytes)).status, 400)
  assert.equal((await send(sha256, bytes, '..%2Fcat.glb')).status, 400)
  assert.deepEqual(await waiting(), [])
  assert.deepEqual(await readdir(folder).catch(() => []), [])

  const closed = await site(t, false)
  assert.equal((await closed.send(sha256, bytes)).status, 503)
})

test('a model keeps a plain name and its .glb ending', () => {
  assert.equal(modelFileName('Midnight%20Cat.glb'), 'Midnight Cat.glb')
  assert.equal(modelFileName('Caf%C3%A9 (2).GLB'), 'Café (2).glb')
  for (const name of [
    'Midnight Cat.bin',
    'a/b.glb',
    'a\\b.glb',
    '.hidden.glb',
    'con.glb',
    'cat .glb',
    'cat:x.glb',
    '%.glb',
    undefined,
  ])
    assert.throws(() => modelFileName(name), { statusCode: 400 })
})

test('the record has to name the same bytes', async () => {
  const answer = (body: unknown, status = 200) =>
    (async () => Response.json(body, { status })) as unknown as typeof fetch
  assert.equal(
    await recordedModelBytes(sha256, answer({ sha256, bytes: 99 })),
    99,
  )
  for (const ask of [
    answer({}, 404),
    answer({ sha256: '0'.repeat(64), bytes: 99 }),
    answer({ sha256, bytes: 65 * 1024 * 1024 }),
  ])
    await assert.rejects(recordedModelBytes(sha256, ask), { statusCode: 403 })
  await assert.rejects(recordedModelBytes(sha256, answer({}, 500)), {
    statusCode: 502,
  })
})
