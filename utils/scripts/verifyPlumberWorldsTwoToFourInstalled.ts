// t-022: one read-only receipt audit for every approved World 2-4 keeper.
// Without credentials it checks the plan only. With them, a write:false
// dry-run must report each pinned ArtJob/ArtImage pair as already delivered,
// and the bytes served at its runtime path must match that receipt.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import {
  BLUEBELL_GEN2_ART,
  BONEYARD_DELIVERY_ART,
  BULWARK_DELIVERY_ART,
  CALLIOPE_DELIVERY_CANDIDATES,
  CLOCKTOP_DELIVERY_CANDIDATES,
  COTTONGEAR_DELIVERY_CANDIDATES,
  DRYDOCK_DELIVERY_ART,
  KELPGLASS_DELIVERY_ART,
  LANTERN_ORCHARD_DELIVERY_CANDIDATES,
  LIGHTHOUSE_DELIVERY_ART,
  MIRROR_HALL_DELIVERY_CANDIDATES,
  MOONPOOL_DELIVERY_ART,
  PARADE_DELIVERY_CANDIDATES,
  PLUMBER_DELIVERY_ART,
  RIGGING_DELIVERY_CANDIDATES,
  STRONGMAN_DELIVERY_CANDIDATES,
  WHARVES_MARKET_ART,
} from '../arcade/games/savePlumberArtDelivery'

type Keeper = { path: string; job: number; image: number }
const { sky2, sky3, sky4, vista2, vista3, vista4 } = BLUEBELL_GEN2_ART
const WORLD_KEEPERS: Record<number, Record<string, Keeper>> = {
  2: {
    sky2,
    vista2,
    ...WHARVES_MARKET_ART,
    ...KELPGLASS_DELIVERY_ART,
    ...BONEYARD_DELIVERY_ART,
    ...BULWARK_DELIVERY_ART,
    ...LIGHTHOUSE_DELIVERY_ART,
    ...MOONPOOL_DELIVERY_ART,
    ...DRYDOCK_DELIVERY_ART,
  },
  3: { sky3, vista3, ...LANTERN_ORCHARD_DELIVERY_CANDIDATES },
  4: {
    sky4,
    vista4,
    ...PARADE_DELIVERY_CANDIDATES,
    ...STRONGMAN_DELIVERY_CANDIDATES,
    ...COTTONGEAR_DELIVERY_CANDIDATES,
    ...MIRROR_HALL_DELIVERY_CANDIDATES,
    ...RIGGING_DELIVERY_CANDIDATES,
    ...CALLIOPE_DELIVERY_CANDIDATES,
    ...CLOCKTOP_DELIVERY_CANDIDATES,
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
  console.log(`Plan only: ${paths.size} World 2-4 keepers, no requests made`)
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
  assert.deepEqual(failures, [], 'Every World 2-4 keeper is installed')
  console.log(`All ${paths.size} World 2-4 keepers installed and served`)
}
