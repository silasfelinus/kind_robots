import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { appendFile, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import {
  BAZAAR_DELIVERY_CANDIDATES,
  PAGODA_DELIVERY_CANDIDATES,
  PUMP_ARCHIVES_DELIVERY_CANDIDATES,
  CHIMNEY_CHASE_DELIVERY_CANDIDATES,
  CLOCK_SPIRE_DELIVERY_CANDIDATES,
  GEODE_FILTER_DELIVERY_CANDIDATES,
  LAMPLIGHT_KEEPERS,
  RESERVOIR_DELIVERY_CANDIDATES,
  SKY_SIPHON_DELIVERY_CANDIDATES,
  CURATORS_GALLERY_DELIVERY_CANDIDATES,
  SPILLWAY_BASTION_DELIVERY_CANDIDATES,
  SPILLWAY_EWER_DELIVERY_CANDIDATES,
  ORCHARD_UPDRAFT_DELIVERY_CANDIDATES,
  CLOUDWELL_DELIVERY_CANDIDATES,
  PRISM_RAIN_DELIVERY_CANDIDATES,
  LANTERN_COMET_DELIVERY_CANDIDATES,
  HEADWATER_DELIVERY_CANDIDATES,
  VALVEHEART_DELIVERY_CANDIDATES,
  POWER_UP_DELIVERY_CANDIDATES,
  LAUNDRY_DELIVERY_CANDIDATES,
  LONG_DROP_DELIVERY_CANDIDATES,
  NEON_TILES_DELIVERY_CANDIDATES,
  QUARTZ_KEEP_DELIVERY_CANDIDATES,
  TEAHOUSE_DELIVERY_CANDIDATES,
} from '../arcade/games/savePlumberArtDelivery'

const origin = 'https://kindrobots.org'
const destination =
  process.env.PLUMBER_ART_INSTALLED ?? process.env.PLUMBER_QUARTZ_KEEP_INSTALLED
const token = process.env.KR_API_TOKEN
assert.ok(destination && token, 'Installed-art audit requires private inputs')

const batch = process.env.PLUMBER_ART_BATCH ?? 'quartz-keep'
assert.ok(
  [
    'quartz-keep',
    'long-drop',
    'neon-tiles',
    'geode-filter',
    'chimney-chase',
    'teahouse',
    'laundry',
    'clock-spire',
    'bazaar',
    'pagoda',
    'pump-archives',
    'lamplight',
    'reservoir',
    'siphon',
    'curators-gallery',
    'spillway-bastion',
    'spillway-ewer',
    'orchard-updraft',
    'cloudwell',
    'prism-rain',
    'lantern-comet',
    'headwater',
    'valveheart',
    'power-ups',
  ].includes(batch),
  'Pinned course only',
)
const courseKeepers = {
  'curators-gallery': CURATORS_GALLERY_DELIVERY_CANDIDATES,
  'spillway-bastion': SPILLWAY_BASTION_DELIVERY_CANDIDATES,
  'spillway-ewer': SPILLWAY_EWER_DELIVERY_CANDIDATES,
  'orchard-updraft': ORCHARD_UPDRAFT_DELIVERY_CANDIDATES,
  cloudwell: CLOUDWELL_DELIVERY_CANDIDATES,
  'prism-rain': PRISM_RAIN_DELIVERY_CANDIDATES,
  'lantern-comet': LANTERN_COMET_DELIVERY_CANDIDATES,
  headwater: HEADWATER_DELIVERY_CANDIDATES,
  valveheart: VALVEHEART_DELIVERY_CANDIDATES,
  'power-ups': POWER_UP_DELIVERY_CANDIDATES,
}[batch]
const legacyKeepers =
  batch === 'siphon'
    ? SKY_SIPHON_DELIVERY_CANDIDATES
    : batch === 'reservoir'
      ? RESERVOIR_DELIVERY_CANDIDATES
      : batch === 'lamplight'
        ? LAMPLIGHT_KEEPERS
        : batch === 'pump-archives'
          ? PUMP_ARCHIVES_DELIVERY_CANDIDATES
          : batch === 'pagoda'
            ? PAGODA_DELIVERY_CANDIDATES
            : batch === 'bazaar'
              ? BAZAAR_DELIVERY_CANDIDATES
              : batch === 'laundry'
                ? LAUNDRY_DELIVERY_CANDIDATES
                : batch === 'clock-spire'
                  ? CLOCK_SPIRE_DELIVERY_CANDIDATES
                  : batch === 'teahouse'
                    ? TEAHOUSE_DELIVERY_CANDIDATES
                    : batch === 'chimney-chase'
                      ? CHIMNEY_CHASE_DELIVERY_CANDIDATES
                      : batch === 'neon-tiles'
                        ? NEON_TILES_DELIVERY_CANDIDATES
                        : batch === 'long-drop'
                          ? LONG_DROP_DELIVERY_CANDIDATES
                          : batch === 'geode-filter'
                            ? GEODE_FILTER_DELIVERY_CANDIDATES
                            : QUARTZ_KEEP_DELIVERY_CANDIDATES
const keepers = Object.entries(courseKeepers ?? legacyKeepers)
assert.equal(
  keepers.length,
  batch === 'spillway-bastion'
    ? 3
    : batch === 'power-ups'
      ? 1
      : batch === 'spillway-ewer'
        ? 2
        : batch === 'valveheart'
          ? 6
          : batch === 'headwater'
            ? 5
            : courseKeepers
              ? 4
              : batch === 'lamplight'
                ? 3
                : [
                      'laundry',
                      'clock-spire',
                      'bazaar',
                      'pump-archives',
                      'reservoir',
                      'siphon',
                    ].includes(batch)
                  ? 4
                  : 5,
)
const mode =
  process.env.PLUMBER_ART_MODE ??
  process.env.PLUMBER_QUARTZ_KEEP_MODE ??
  'audit'
assert.ok(['preflight', 'audit', 'deliver'].includes(mode))
if (mode === 'deliver') {
  assert.equal(
    process.env.DELIVERY_APPROVAL,
    'APPROVED_CURATED_ART_DELIVERY',
    'Exact curated delivery approval required',
  )
}

async function deliveryReceipt(write: boolean) {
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
        write,
        ...(write ? { curated: true } : {}),
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(120000),
    },
  )
  assert.equal(response.status, 200, 'Delivery receipt is readable')
  const receipt = await response.json()
  assert.equal(receipt.success, true)
  assert.equal(receipt.dryRun, !write)
  assert.ok(Array.isArray(receipt.data?.results))
  assert.equal(receipt.data.results.length, keepers.length)
  return receipt.data.results
}

function validateRows(rows: Awaited<ReturnType<typeof deliveryReceipt>>) {
  for (const [key, keeper] of keepers) {
    const matches = rows.filter((row: { key: string }) => row.key === key)
    assert.equal(matches.length, 1, 'exactly one delivery receipt')
    const row = matches[0]
    assert.equal(row.artJobId, keeper.job)
    assert.equal(row.artImageId, keeper.image)
    assert.equal(row.url, keeper.path)
    assert.ok(
      ['would-write', 'already-delivered'].includes(row.status),
      key + ': ' + row.status,
    )
    assert.match(row.sha256, /^[a-f0-9]{64}$/)
    assert.ok(row.bytes > 0 && row.width >= 400 && row.height >= 250)
    console.log(`${key} ${keeper.job}/${keeper.image}: ${row.status}`)
  }
}

let rows = await deliveryReceipt(false)
validateRows(rows)
const missing = rows.some(
  (row: { status: string }) => row.status === 'would-write',
)
if (mode === 'deliver' && missing) {
  // Every exact original was checked before any non-overwriting write.
  const written = await deliveryReceipt(true)
  assert.ok(
    written.every((row: { status: string }) =>
      ['written', 'already-delivered'].includes(row.status),
    ),
    'Every approved asset must be written or already installed',
  )
  rows = await deliveryReceipt(false)
  validateRows(rows)
}
const installed = rows.every(
  (row: { status: string }) => row.status === 'already-delivered',
)
if (!installed && mode === 'preflight') {
  console.log('PREFLIGHT ONLY: approved originals are not all installed')
  if (process.env.GITHUB_OUTPUT)
    await appendFile(process.env.GITHUB_OUTPUT, 'installed=false\n')
  process.exit(0)
}
assert.ok(installed, 'Every approved keeper must be installed')

await mkdir(destination, { recursive: true })
const failures: string[] = []
for (const [key, keeper] of keepers) {
  try {
    const matches = rows.filter((row: { key: string }) => row.key === key)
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

if (process.env.GITHUB_OUTPUT)
  await appendFile(process.env.GITHUB_OUTPUT, 'installed=true\n')
