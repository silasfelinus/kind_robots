// Trusted-main only, read-only: the Rose Chapel crystal nave served at its
// stage path must be the pinned, reviewed original byte for byte. Never
// writes production media or sends the credential anywhere but kindrobots.org.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { ROSE_CHAPEL_ART } from '../arcade/games/savePlumberArt'
import { fetchPinnedArtFile } from './fetchPinnedArtFile.mjs'

const origin = 'https://kindrobots.org'
const token = process.env.KR_API_TOKEN
assert.ok(token, 'Installed-art audit requires its private input')

const response = await fetch(origin + '/api/art/queue/' + ROSE_CHAPEL_ART.job, {
  headers: { Authorization: 'Bearer ' + token },
  redirect: 'error',
  signal: AbortSignal.timeout(60000),
})
assert.equal(response.status, 200, 'Pinned job is readable')
const payload = await response.json()
const record = payload.data?.job ?? payload.data
assert.equal(record?.id, ROSE_CHAPEL_ART.job)
assert.equal(record?.status, 'DONE')
assert.equal(record?.artImageId, ROSE_CHAPEL_ART.image)

const source = await fetchPinnedArtFile(origin, ROSE_CHAPEL_ART.image, token)
assert.equal(source.status, 200, 'Pinned original is readable')
const original = Buffer.from(await source.arrayBuffer())

const live = await fetch(origin + ROSE_CHAPEL_ART.plate, {
  redirect: 'error',
  signal: AbortSignal.timeout(20000),
})
assert.equal(live.status, 200, 'the stage path is served without sign-in')
const served = Buffer.from(await live.arrayBuffer())
const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex')
assert.equal(sha(served), sha(original), 'served bytes are the pinned original')
const meta = await sharp(served).metadata()
assert.equal(meta.format, 'webp')
assert.ok((meta.width ?? 0) >= 1024 && (meta.height ?? 0) >= 576)
console.log(
  `Rose Chapel nave ${ROSE_CHAPEL_ART.job}/${ROSE_CHAPEL_ART.image}: installed ${meta.width}x${meta.height} sha256=${sha(served)}`,
)
