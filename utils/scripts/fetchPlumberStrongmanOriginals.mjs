// Trusted-main only: read the nine pinned private originals, never write
// production or expose the credential to the browser process.
// Candidate originals: this check does not grant a keeper verdict.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { fetchPinnedArtFile } from './fetchPinnedArtFile.mjs'

const root = process.env.PLUMBER_STRONGMAN_ORIGINALS
const token = process.env.KR_API_TOKEN
assert.ok(root && token, 'Original-art audit requires its private inputs')
const origin = 'https://kindrobots.org'
const assets = [
  ['strongman-alley-backdrop', 82863, 289118],
  ['strongman-striker-mast', 83647, 289308],
  ['strongman-seesaw-plank', 82865, 289120],
  ['strongman-seesaw-pivot', 83648, 289309],
  ['strongman-weigh-in-tent', 82867, 289122],
  ['strongman-big-top-gravity', 82868, 289123],
  ['strongman-finale-midway', 82869, 289124],
  ['strongman-funhouse', 82870, 289125],
  ['strongman-sideshow-encore', 82871, 289126],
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
