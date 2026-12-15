import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { fetchPinnedArtFile } from './fetchPinnedArtFile.mjs'

const root = process.env.PLUMBER_GEODE_FILTER_ORIGINALS
const token = process.env.KR_API_TOKEN
assert.ok(root && token, 'Original-art audit requires private inputs')
const origin = 'https://kindrobots.org'
const assets = [
  ['geode-filter-backdrop', 83768, 290008],
  ['geode-filter-bed', 83769, 290009],
  ['geode-filter-prism-alcove', 83770, 290010],
  ['geode-filter-prism-bridge', 83771, 290011],
  ['geode-filter-burrow-marker', 83772, 290012],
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
    await sharp(bytes).webp({ lossless: true }).toBuffer(),
    { flag: 'wx' },
  )
  console.log(`Read original ${job}/${image}: ${meta.width}x${meta.height}`)
}
