import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { QUARTZ_KEEP_DELIVERY_CANDIDATES } from '../arcade/games/savePlumberArtDelivery'

const origin = 'https://kindrobots.org'
const destination = process.env.PLUMBER_QUARTZ_KEEP_INSTALLED
const token = process.env.KR_API_TOKEN
assert.ok(destination && token, 'Installed-art audit requires private inputs')

const keepers = Object.entries(QUARTZ_KEEP_DELIVERY_CANDIDATES)
assert.equal(keepers.length, 5, 'all five Quartz Keep assets are pinned')
const response = await fetch(
  origin + '/api/admin/save-the-plumber/art-deliver',
  {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      keys: keepers.map(([key]) => key),
      write: false,
    }),
    redirect: 'error',
    signal: AbortSignal.timeout(120000),
  },
)
assert.equal(response.status, 200, 'Delivery dry-run is readable')
const receipt = await response.json()
assert.equal(receipt.success, true)
assert.equal(receipt.dryRun, true, 'Audit must never write production media')
assert.ok(Array.isArray(receipt.data?.results))
assert.equal(receipt.data.results.length, keepers.length)

await mkdir(destination, { recursive: true })
const failures: string[] = []
for (const [key, keeper] of keepers) {
  try {
    const matches = receipt.data.results.filter(
      (row: { key: string }) => row.key === key,
    )
    assert.equal(matches.length, 1, 'exactly one delivery receipt')
    const row = matches[0]
    assert.equal(row.artJobId, keeper.job)
    assert.equal(row.artImageId, keeper.image)
    assert.equal(row.url, keeper.path)
    assert.equal(row.status, 'already-delivered')
    assert.match(row.sha256, /^[a-f0-9]{64}$/)

    const live = await fetch(origin + keeper.path, {
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
    })
    assert.equal(live.status, 200, 'runtime path is served')
    const bytes = Buffer.from(await live.arrayBuffer())
    assert.equal(bytes.length, row.bytes)
    const sha = createHash('sha256').update(bytes).digest('hex')
    assert.equal(sha, row.sha256, 'served bytes match pinned original receipt')
    const meta = await sharp(bytes).metadata()
    assert.equal(meta.format, 'webp')
    assert.equal(meta.width, row.width)
    assert.equal(meta.height, row.height)
    await writeFile(path.join(destination, path.basename(keeper.path)), bytes, {
      flag: 'wx',
    })
    console.log(`${key} ${keeper.job}/${keeper.image}: installed sha256=${sha}`)
  } catch (error) {
    failures.push(key)
    console.error(
      `${key}: ${error instanceof Error ? error.message : 'audit failed'}`,
    )
  }
}
assert.deepEqual(
  failures,
  [],
  'Every approved keeper must be installed and served',
)
