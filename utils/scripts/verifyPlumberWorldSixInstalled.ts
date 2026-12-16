// t-073: consolidate every pinned World 6 course keeper and the sky map.
// PRs validate the plan; trusted main proves read-only delivery receipts.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import {
  BLUEBELL_GEN2_ART,
  ECHO_SLUICE_DELIVERY_CANDIDATES,
  GEODE_FILTER_DELIVERY_CANDIDATES,
  GLOWPIPE_DELIVERY_CANDIDATES,
  HALL_OF_HUMS_DELIVERY_CANDIDATES,
  LONG_DROP_DELIVERY_CANDIDATES,
  PLUMBER_DELIVERY_ART,
  QUARTZ_KEEP_DELIVERY_CANDIDATES,
  SILICA_DELIVERY_CANDIDATES,
  UPSTREAM_SKY_DELIVERY_ART,
} from '../arcade/games/savePlumberArtDelivery'

type Keeper = { path: string; job: number; image: number }
const { sky6, vista6 } = BLUEBELL_GEN2_ART
const WORLD_KEEPERS: Record<number, Record<string, Keeper>> = {
  6: {
    sky6,
    vista6,
    ...SILICA_DELIVERY_CANDIDATES,
    ...GLOWPIPE_DELIVERY_CANDIDATES,
    ...HALL_OF_HUMS_DELIVERY_CANDIDATES,
    ...ECHO_SLUICE_DELIVERY_CANDIDATES,
    ...QUARTZ_KEEP_DELIVERY_CANDIDATES,
    ...LONG_DROP_DELIVERY_CANDIDATES,
    ...GEODE_FILTER_DELIVERY_CANDIDATES,
    ...UPSTREAM_SKY_DELIVERY_ART,
  },
}

const paths = new Set<string>()
for (const [world, keepers] of Object.entries(WORLD_KEEPERS)) {
  const entries = Object.entries(keepers)
  assert.ok(entries.length > 0, `World ${world} has keepers`)
  for (const [key, keeper] of entries) {
    assert.equal(
      PLUMBER_DELIVERY_ART[key as keyof typeof PLUMBER_DELIVERY_ART],
      keeper,
      `${key} is a deliverable keeper`,
    )
    assert.ok(!paths.has(keeper.path), `${keeper.path} has one keeper`)
    paths.add(keeper.path)
  }
  console.log(`World ${world}: ${entries.length} pinned keepers`)
}

const origin = 'https://kindrobots.org'
const token = process.env.KR_API_TOKEN
if (process.env.PLUMBER_RECEIPTS_LIVE !== '1') {
  console.log(`Plan only: ${paths.size} World 6 keepers, no requests made`)
} else {
  assert.ok(token, 'The installed-art audit requires a read token')
  const failures: string[] = []
  for (const [world, keepers] of Object.entries(WORLD_KEEPERS)) {
    const entries = Object.entries(keepers)
    const response: Response = await fetch(
      origin + '/api/admin/save-the-plumber/art-deliver',
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          keys: entries.map(([key]) => key),
          write: false,
        }),
        redirect: 'error',
        signal: AbortSignal.timeout(300000),
      },
    )
    assert.equal(response.status, 200, `World ${world} dry-run is readable`)
    const receipt = await response.json()
    assert.equal(receipt.success, true)
    assert.equal(receipt.dryRun, true, 'Audit must never write production')
    assert.ok(Array.isArray(receipt.data?.results))
    assert.equal(receipt.data.results.length, entries.length)
    for (const [key, keeper] of entries) {
      try {
        const matches = receipt.data.results.filter(
          (row: { key: string }) => row.key === key,
        )
        assert.equal(matches.length, 1, 'exactly one delivery receipt')
        const row = matches[0]
        assert.equal(row.artJobId, keeper.job)
        assert.equal(row.artImageId, keeper.image)
        assert.equal(row.url, keeper.path)
        assert.equal(row.status, 'already-delivered', row.reason)
        assert.match(row.sha256, /^[a-f0-9]{64}$/)
        const live = await fetch(origin + keeper.path, {
          redirect: 'error',
          signal: AbortSignal.timeout(30000),
        })
        assert.equal(live.status, 200, 'runtime path is served')
        const bytes = Buffer.from(await live.arrayBuffer())
        assert.equal(bytes.length, row.bytes)
        const sha = createHash('sha256').update(bytes).digest('hex')
        assert.equal(sha, row.sha256, 'served bytes match the receipt')
        const meta = await sharp(bytes).metadata()
        assert.equal(meta.format, 'webp')
        assert.equal(meta.width, row.width)
        assert.equal(meta.height, row.height)
        console.log(
          `World ${world} ${key} ${keeper.job}/${keeper.image}: installed sha256=${sha}`,
        )
      } catch (error) {
        failures.push(key)
        console.error(
          `World ${world} ${key}: ${error instanceof Error ? error.message : 'audit failed'}`,
        )
      }
    }
  }
  assert.deepEqual(failures, [], 'Every World 6 keeper is installed')
  console.log(`All ${paths.size} World 6 keepers installed and served`)
}
