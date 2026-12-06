// Trusted-main only: read the three pinned private originals, never write
// production or expose the credential to the browser process.
// The hull is a KEEP; the two replacement renders are candidates only.
// A successful rendering check does not grant a keeper or delivery verdict.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { fetchPinnedArtFile } from './fetchPinnedArtFile.mjs'

const root = process.env.PLUMBER_BONEYARD_ORIGINALS
const token = process.env.KR_API_TOKEN
assert.ok(root && token, 'Original-art audit requires its private inputs')
const origin = 'https://kindrobots.org'
const assets = [
  ['boneyard-hull-planks', 80990, 285736],
  ['boneyard-nest-wicker', 81362, 286618],
  ['boneyard-ghost-hull', 81363, 286619],
]
await mkdir(root, { recursive: true })
for (const [name, job, image] of assets) {
  const response = await fetch(origin + '/api/art/queue/' + job, {
    headers: { Authorization: 'Bearer ' + token },
    redirect: 'error',
    signal: AbortSignal.timeout(60000),
  })
  assert.equal(response.status, 200, 'Pinned job is readable')
  const payload = await response.json()
  const record = payload.data?.job ?? payload.data
  assert.equal(record?.id, job)
  assert.equal(record?.status, 'DONE')
  assert.equal(record?.artImageId, image)
  const source = await fetchPinnedArtFile(origin, image, token)
  assert.equal(source.status, 200, 'Pinned original is readable')
  const bytes = Buffer.from(await source.arrayBuffer())
  assert.ok(bytes.length > 0 && bytes.length < 20 * 1024 * 1024)
  const meta = await sharp(bytes).metadata()
  assert.ok(meta.width >= 400 && meta.height >= 250)
  assert.ok((meta.pages ?? 1) === 1)
  await writeFile(
    path.join(root, name + '.webp'),
    await sharp(bytes).webp({ quality: 82, effort: 5 }).toBuffer(),
    { flag: 'wx' },
  )
  console.log(`Read original ${job}/${image}: ${meta.width}x${meta.height}`)
}
