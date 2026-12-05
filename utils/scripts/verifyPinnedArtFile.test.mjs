import assert from 'node:assert/strict'
import { fetchPinnedArtFile } from './fetchPinnedArtFile.mjs'

const origin = 'https://kindrobots.org'
const calls = []
const request = async (url, options) => {
  calls.push([url, options])
  return calls.length === 1
    ? new Response(null, {
        status: 302,
        headers: { location: '/images/art/keeper.webp?v=123' },
      })
    : new Response('image', { status: 200 })
}
const result = await fetchPinnedArtFile(origin, 284029, 'fixture', request)
assert.equal(await result.text(), 'image')
assert.equal(calls.length, 2)
assert.equal(calls[0][0], origin + '/api/art/images/284029/file')
assert.equal(calls[1][0], origin + '/images/art/keeper.webp?v=123')
assert.ok(
  calls.every(
    ([, options]) =>
      options.redirect === 'manual' &&
      options.headers.Authorization === 'Bearer fixture',
  ),
)
for (const location of [
  'https://other.example/images/keeper.webp',
  '//other.example/images/keeper.webp',
  '/login',
  'http://kindrobots.org/images/keeper.webp',
]) {
  let requests = 0
  await assert.rejects(
    fetchPinnedArtFile(origin, 284029, 'fixture', async () => {
      requests++
      return new Response(null, { status: 302, headers: { location } })
    }),
    /outside trusted media paths/,
  )
  assert.equal(requests, 1)
}
await assert.rejects(
  fetchPinnedArtFile(origin, 284029, 'fixture', async () => {
    return new Response(null, {
      status: 302,
      headers: { location: '/images/art/loop.webp' },
    })
  }),
  /Too many/,
)
console.log('Pinned original image redirect contract passed')
