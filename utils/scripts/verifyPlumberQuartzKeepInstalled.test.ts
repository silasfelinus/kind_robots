import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const harness = `
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { BAZAAR_DELIVERY_CANDIDATES, RESERVOIR_DELIVERY_CANDIDATES, LAMPLIGHT_DELIVERY_CANDIDATES, CHIMNEY_CHASE_DELIVERY_CANDIDATES, CLOCK_SPIRE_DELIVERY_CANDIDATES, GEODE_FILTER_DELIVERY_CANDIDATES, LAUNDRY_DELIVERY_CANDIDATES, LONG_DROP_DELIVERY_CANDIDATES, NEON_TILES_DELIVERY_CANDIDATES, QUARTZ_KEEP_DELIVERY_CANDIDATES, TEAHOUSE_DELIVERY_CANDIDATES } from './utils/arcade/games/savePlumberArtDelivery.ts'
const keepers = process.env.PLUMBER_ART_BATCH === 'reservoir' ? RESERVOIR_DELIVERY_CANDIDATES : process.env.PLUMBER_ART_BATCH === 'lamplight' ? LAMPLIGHT_DELIVERY_CANDIDATES : process.env.PLUMBER_ART_BATCH === 'bazaar' ? BAZAAR_DELIVERY_CANDIDATES : process.env.PLUMBER_ART_BATCH === 'laundry' ? LAUNDRY_DELIVERY_CANDIDATES : process.env.PLUMBER_ART_BATCH === 'clock-spire' ? CLOCK_SPIRE_DELIVERY_CANDIDATES : process.env.PLUMBER_ART_BATCH === 'teahouse' ? TEAHOUSE_DELIVERY_CANDIDATES : process.env.PLUMBER_ART_BATCH === 'chimney-chase' ? CHIMNEY_CHASE_DELIVERY_CANDIDATES : process.env.PLUMBER_ART_BATCH === 'geode-filter' ? GEODE_FILTER_DELIVERY_CANDIDATES : process.env.PLUMBER_ART_BATCH === 'neon-tiles' ? NEON_TILES_DELIVERY_CANDIDATES : process.env.PLUMBER_ART_BATCH === 'long-drop' ? LONG_DROP_DELIVERY_CANDIDATES : QUARTZ_KEEP_DELIVERY_CANDIDATES
const scenario = process.env.QUARTZ_TEST_SCENARIO
const bytes = await sharp({
  create: { width: 400, height: 250, channels: 3, background: '#765432' },
}).webp().toBuffer()
const hash = createHash('sha256').update(bytes).digest('hex')
let installed = false
globalThis.fetch = async (url, options) => {
  if (String(url).endsWith('/art-deliver')) {
    const body = JSON.parse(options.body)
    console.log('REQUEST_WRITE=' + body.write)
    assert.deepEqual(body.keys, Object.keys(keepers))
    if (body.write) {
      assert.equal(scenario, 'approved')
      assert.equal(body.curated, true)
      installed = true
    }
    const status = scenario === 'conflict'
      ? 'conflict'
      : body.write ? 'written' : installed ? 'already-delivered' : 'would-write'
    return new Response(JSON.stringify({
      success: true,
      dryRun: !body.write,
      data: { results: Object.entries(keepers).map(
        ([key, keeper]) => ({
          key, artJobId: keeper.job, artImageId: keeper.image,
          url: keeper.path, status, sha256: hash,
          bytes: bytes.length, width: 400, height: 250,
        }),
      ) },
    }))
  }
  assert.equal(installed, true)
  return new Response(bytes)
}
await import('./utils/scripts/verifyPlumberQuartzKeepInstalled.ts')
`

const root = mkdtempSync(path.join(tmpdir(), 'quartz-keep-receipts-'))
try {
  for (const batch of [
    'quartz-keep',
    'long-drop',
    'neon-tiles',
    'geode-filter',
    'chimney-chase',
    'teahouse',
    'laundry',
    'clock-spire',
    'bazaar',
    'lamplight',
    'reservoir',
  ])
    for (const [scenario, mode, approval, expected, writes] of [
      ['missing', 'preflight', '', 0, 0],
      ['missing', 'audit', '', 1, 0],
      ['unapproved', 'deliver', '', 1, 0],
      ['conflict', 'deliver', 'APPROVED_CURATED_ART_DELIVERY', 1, 0],
      ['approved', 'deliver', 'APPROVED_CURATED_ART_DELIVERY', 0, 1],
    ] as const) {
      const result = spawnSync(
        process.execPath,
        ['--import', 'tsx', '--input-type=module', '--eval', harness],
        {
          encoding: 'utf8',
          env: {
            ...process.env,
            KR_API_TOKEN: 'test-only',
            PLUMBER_ART_BATCH: batch,
            PLUMBER_ART_INSTALLED: path.join(root, batch, scenario),
            PLUMBER_ART_MODE: mode,
            DELIVERY_APPROVAL: approval,
            QUARTZ_TEST_SCENARIO: scenario,
            GITHUB_OUTPUT: '',
          },
        },
      )
      assert.equal(result.status, expected, result.stderr || result.stdout)
      assert.equal(
        (result.stdout.match(/REQUEST_WRITE=true/g) ?? []).length,
        writes,
        scenario,
      )
      if (scenario === 'approved')
        assert.equal(
          (result.stdout.match(/installed sha256=/g) ?? []).length,
          batch === 'lamplight'
            ? 3
            : ['laundry', 'clock-spire', 'bazaar', 'reservoir'].includes(batch)
              ? 4
              : 5,
        )
    }
} finally {
  rmSync(root, { recursive: true, force: true })
}
console.log('Quartz Keep receipt audit and approval guards: ok')
