import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reactive, proxyRefs } from 'vue'
import { makeStudioUnrealHandoff } from '../stores/helpers/studioUnrealHandoff'

test('signed-in Studio handoff is read-only until explicitly confirmed and clears on account change', async (t) => {
  const user = reactive({
    isAdmin: true,
    user: { id: 1 },
    token: 'synthetic-session',
  })
  const store = proxyRefs(makeStudioUnrealHandoff(user))
  const source = 'aa'.repeat(32)
  const runtime = 'bb'.repeat(32)
  const calls: Array<[string, RequestInit | undefined]> = []
  t.mock.method(
    globalThis,
    'fetch',
    async (path: string, options?: RequestInit) => {
      calls.push([path, options])
      if (options?.method === 'POST')
        return Response.json({ success: true, data: { id: 4 } })
      if (path.endsWith('?view=preview'))
        return new Response(new Uint8Array(4), {
          headers: {
            etag: '"' + runtime + '"',
            'content-type': 'model/gltf-binary',
          },
        })
      return Response.json({
        success: true,
        data: {
          title: 'Fixture chair',
          runtimeSha256: runtime,
          bytes: 4,
          triangles: 1,
          catalogId: null,
        },
      })
    },
  )
  await store.open('#unreal-import=' + source)
  assert.equal(store.previewUrl.startsWith('blob:'), true)
  assert.equal(calls.length, 2)
  assert.equal(
    calls[0]?.[0],
    '/api/art/meshes/studio-imports/' + source + '/review',
  )
  assert.equal(await store.add(), false)
  assert.equal(calls.length, 2)
  store.loaded()
  assert.equal(await store.add(), true)
  assert.deepEqual(JSON.parse(String(calls[2]?.[1]?.body)), {
    studio: true,
    sourceSha256: source,
    runtimeSha256: runtime,
    title: 'Fixture chair',
  })
  assert.equal(store.review?.catalogId, 4)
  assert.equal(await store.add(), false)
  user.user = { id: 2 }
  assert.equal(store.previewUrl, '')
  assert.equal(store.review, null)
  assert.equal(store.active, false)
})
