// Painted-art manifest for Arcade art group C (conductor kr-arcade t-192): Bumper Bubbles, Cable
// Crawler, Pipe Pals, Seed Lander, Cocoa Counter, Rover Ramble and Repair Rampage. The paths each
// cabinet draws must be exactly the ones its art ledger requested
// (conductor projects/kr-arcade/art/CABINET-PAINTED-C.yaml), so delivery can be audited by URL,
// and every painted constant must be wired into the cabinet's draw code. With the ledger beside
// this checkout (../conductor) or named by KR_ARCADE_PAINTED_C_LEDGER, the test reads it too.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { parse } from 'yaml'
import { BUMPER_BUBBLES_PAINTED } from '../arcade/bumperBubbles/painted'
import { CABLE_CRAWLER_PAINTED } from '../arcade/cableCrawler/painted'
import { COCOA_COUNTER_PAINTED } from '../arcade/cocoaCounter/painted'
import { PIPE_PALS_PAINTED } from '../arcade/pipePals/painted'
import { REPAIR_RAMPAGE_PAINTED } from '../arcade/repairRampage/painted'
import { ROVER_RAMBLE_PAINTED } from '../arcade/roverRamble/painted'
import { SEED_LANDER_PAINTED } from '../arcade/seedLander/painted'

/** The ledger's requests, by cabinet: the names under /images/arcade/<cabinet>/. */
const REQUESTED: Record<string, readonly string[]> = {
  'bumper-bubbles': [
    'backdrop-bottling',
    'backdrop-gardens',
    'backdrop-lagoon',
    'robot',
    'grump-waddler',
    'grump-hopper',
    'grump-dasher',
    'grump-climber',
    'treat-cherry-fizz',
  ],
  'cable-crawler': [
    'board-power-strip',
    'board-ram-rows',
    'board-cooling-fan',
    'plug-head',
    'plug-head-chomp',
    'glitch-static-bug',
    'glitch-sprite-ghost',
    'spark-bolt',
    'golden-byte',
    'socket',
  ],
  'pipe-pals': [
    'backdrop-rooftop',
    'backdrop-greenhouse',
    'backdrop-suds-works',
    'pal-teal',
    'pal-pink',
    'critter-crawler',
    'critter-crab',
    'critter-knight',
    'critter-flea',
    'coin',
  ],
  'seed-lander': [
    'sky-meadow-isle',
    'sky-windmill-downs',
    'sky-waterfall-gorge',
    'pod',
    'crow',
    'scarecrow-boss',
    'cargo-crate',
    'sunflower',
    'golden-acorn',
  ],
  'cocoa-counter': [
    'backdrop-snowdrop-cafe',
    'backdrop-seaside-shack',
    'backdrop-moonbase-milk-bar',
    'mug-bot',
    'patron-robot-blue',
    'patron-robot-pink',
    'mug-cocoa-full',
    'mug-marshmallow',
    'mug-empty',
  ],
  'rover-ramble': [
    'sky-pebble-moon',
    'sky-rime-moon',
    'sky-cinder-moon',
    'rover',
    'saucer',
    'boulder',
    'tank',
    'gem',
  ],
  'repair-rampage': [
    'sky-harbourside',
    'sky-old-brick-town',
    'sky-hilltop-village',
    'bolt-front',
    'bolt-climb',
    'kitten',
    'news-drone',
    'window-lit',
    'window-broken',
  ],
}

/** Each cabinet's manifest, its painted.ts, and the files whose draw code uses it. */
const CABINETS: Record<
  string,
  { paths: readonly string[]; module: string; code: readonly string[] }
> = {
  'bumper-bubbles': {
    paths: BUMPER_BUBBLES_PAINTED,
    module: 'utils/arcade/bumperBubbles/painted.ts',
    code: ['utils/arcade/games/bumperBubbles.ts'],
  },
  'cable-crawler': {
    paths: CABLE_CRAWLER_PAINTED,
    module: 'utils/arcade/cableCrawler/painted.ts',
    code: ['utils/arcade/games/cableCrawler.ts'],
  },
  'pipe-pals': {
    paths: PIPE_PALS_PAINTED,
    module: 'utils/arcade/pipePals/painted.ts',
    code: ['utils/arcade/games/pipePals.ts'],
  },
  'seed-lander': {
    paths: SEED_LANDER_PAINTED,
    module: 'utils/arcade/seedLander/painted.ts',
    code: [
      'utils/arcade/seedLander/art.ts',
      'utils/arcade/seedLander/islandArt.ts',
      'utils/arcade/seedLander/bossArt.ts',
    ],
  },
  'cocoa-counter': {
    paths: COCOA_COUNTER_PAINTED,
    module: 'utils/arcade/cocoaCounter/painted.ts',
    code: ['utils/arcade/games/cocoaCounter.ts'],
  },
  'rover-ramble': {
    paths: ROVER_RAMBLE_PAINTED,
    module: 'utils/arcade/roverRamble/painted.ts',
    code: ['utils/arcade/games/roverRamble.ts'],
  },
  'repair-rampage': {
    paths: REPAIR_RAMPAGE_PAINTED,
    module: 'utils/arcade/repairRampage/painted.ts',
    code: ['utils/arcade/games/repairRampage.ts'],
  },
}

const root = process.cwd()
const served = (cabinet: string, name: string) =>
  `/images/arcade/${cabinet}/${name}.webp`

for (const [cabinet, c] of Object.entries(CABINETS)) {
  const expected = REQUESTED[cabinet]!.map((n) => served(cabinet, n))
  assert.equal(
    new Set(c.paths).size,
    c.paths.length,
    `${cabinet}: a painted path is listed twice`,
  )
  assert.deepEqual(
    [...c.paths].sort(),
    [...expected].sort(),
    `${cabinet}: painted paths in code differ from the requested art`,
  )
  // Every painted constant the module exports (but the aggregate list) is drawn somewhere.
  const source = readFileSync(path.join(root, c.module), 'utf8')
  const names = [...source.matchAll(/export const (PAINTED_\w+)/g)].map(
    (m) => m[1]!,
  )
  assert.ok(names.length > 0, `${cabinet}: no painted constants`)
  const code = c.code.map((f) => readFileSync(path.join(root, f), 'utf8'))
  for (const name of names)
    assert.ok(
      code.some((text) => new RegExp(`\\b${name}\\b`).test(text)),
      `${cabinet}: ${name} is never drawn`,
    )
}

// The ledger itself, when it is reachable from here.
const candidates = [
  process.env.KR_ARCADE_PAINTED_C_LEDGER,
  path.join(
    root,
    '..',
    'conductor',
    'projects/kr-arcade/art/CABINET-PAINTED-C.yaml',
  ),
].filter((p): p is string => !!p)
const ledgerPath = candidates.find((p) => existsSync(p))
if (ledgerPath) {
  const ledger = parse(readFileSync(ledgerPath, 'utf8')) as {
    requests?: { image_path?: string; source_url?: string }[]
  }
  const requested = (ledger.requests ?? []).map((r) => r.source_url ?? '')
  const inCode = Object.values(CABINETS).flatMap((c) => c.paths)
  assert.deepEqual(
    [...inCode].sort(),
    [...requested].sort(),
    `painted paths in code differ from ${ledgerPath}`,
  )
  for (const r of ledger.requests ?? [])
    assert.equal(r.image_path, `public${r.source_url}`)
  console.log(`  checked against ${ledgerPath} (${requested.length} requests)`)
} else console.log('  ledger not beside this checkout; snapshot checked')

console.log(
  `arcade painted art group C: ${Object.values(REQUESTED).flat().length} paths across ${Object.keys(CABINETS).length} cabinets ok`,
)
