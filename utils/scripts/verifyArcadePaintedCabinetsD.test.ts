// Painted gameplay art manifest for eight code-drawn cabinets (kr-arcade t-192, art group D).
// Every painted path a cabinet draws must be one the Conductor ledger requested
// (projects/kr-arcade/art/CABINET-PAINTED-D.yaml, request id kr-arcade-painted-<cabinet>-<name>),
// and every requested file must be drawn somewhere, so delivery can be audited both ways.
// The list is pinned here; when a Conductor checkout sits beside this one, the ledger is read too.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'
import { arcadeArt } from '../arcade/paintedArt'
import { BATTERY_MAZE_PAINTED } from '../arcade/games/batteryMaze'
import { BRICK_BLOOM_PAINTED } from '../arcade/games/brickBloom'
import { BURROW_BUDDY_PAINTED } from '../arcade/games/burrowBuddy'
import { GLOOM_INVADERS_PAINTED } from '../arcade/games/gloomInvaders'
import { HEDGEHOG_CROSSING_PAINTED } from '../arcade/games/hedgehogCrossing'
import { LANTERN_SWARM_PAINTED } from '../arcade/lanternSwarm/painted'
import { RIBBON_RIDERS_PAINTED } from '../arcade/games/ribbonRiders'
import { PETAL_POST_PAINTED } from '../arcade/games/petalPost'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

type Cabinet = {
  slug: string
  manifest: Record<string, string>
  /** Source files (relative to utils/arcade) that draw this cabinet. */
  sources: string[]
  names: string[]
}

const CABINETS: Cabinet[] = [
  {
    slug: 'battery-maze',
    manifest: BATTERY_MAZE_PAINTED,
    sources: ['games/batteryMaze.ts', 'batteryMaze'],
    names: [
      'floor-workshop',
      'floor-greenhouse',
      'floor-cold-storage',
      'robot',
      'gremlin-chaser',
      'gremlin-ambusher',
      'gremlin-flanker',
      'gremlin-wanderer',
      'battery-cell',
    ],
  },
  {
    slug: 'brick-bloom',
    manifest: BRICK_BLOOM_PAINTED,
    sources: ['games/brickBloom.ts', 'brickBloom'],
    names: [
      'backdrop-glasshouse-day',
      'backdrop-glasshouse-night',
      'backdrop-cactus-dome',
      'paddle',
      'pollen-ball',
      'snail',
      'bumblebee',
      'golden-seed',
    ],
  },
  {
    slug: 'burrow-buddy',
    manifest: BURROW_BUDDY_PAINTED,
    sources: ['games/burrowBuddy.ts', 'burrowBuddy'],
    names: [
      'soil-spring',
      'soil-autumn',
      'soil-winter',
      'buddy',
      'grub',
      'beetle',
      'turnip',
    ],
  },
  {
    slug: 'gloom-invaders',
    manifest: GLOOM_INVADERS_PAINTED,
    sources: ['games/gloomInvaders.ts', 'gloomInvaders'],
    names: [
      'sky-spring',
      'sky-autumn',
      'sky-winter',
      'sunny',
      'cloud-storm',
      'cloud-rain',
      'cloud-dark',
      'cloud-happy',
    ],
  },
  {
    slug: 'hedgehog-crossing',
    manifest: HEDGEHOG_CROSSING_PAINTED,
    sources: ['games/hedgehogCrossing.ts', 'hedgehogCrossing'],
    names: [
      'creek',
      'road',
      'hedgehog',
      'hoglet',
      'car',
      'log',
      'turtle',
      'fox',
    ],
  },
  {
    slug: 'lantern-swarm',
    manifest: LANTERN_SWARM_PAINTED,
    sources: ['games/lanternSwarm.ts', 'lanternSwarm'],
    names: [
      'sky-rooftop',
      'sky-orchard',
      'sky-river',
      'lantern',
      'moth',
      'escort',
      'queen',
    ],
  },
  {
    slug: 'ribbon-riders',
    manifest: RIBBON_RIDERS_PAINTED,
    sources: ['games/ribbonRiders.ts', 'ribbonRiders'],
    names: [
      'floor-boardwalk',
      'floor-frost',
      'floor-bazaar',
      'bike',
      'glowbug',
      'present',
      'golden-bow',
    ],
  },
  {
    slug: 'petal-post',
    manifest: PETAL_POST_PAINTED,
    sources: ['games/petalPost.ts', 'games/petalPostSunday.ts'],
    names: ['bot', 'cat', 'bin', 'car', 'puppy', 'bundle', 'mailbox'],
  },
]

function sourceFiles(entry: string): string[] {
  const path = join(ROOT, 'utils/arcade', entry)
  if (entry.endsWith('.ts')) return [path]
  return readdirSync(path)
    .filter((f) => f.endsWith('.ts'))
    .map((f) => join(path, f))
}

for (const cabinet of CABINETS) {
  const expected = cabinet.names.map((n) => arcadeArt(cabinet.slug, n)).sort()
  const used = Object.values(cabinet.manifest).sort()
  assert.deepEqual(used, expected, `${cabinet.slug}: painted manifest`)
  assert.equal(new Set(used).size, used.length, `${cabinet.slug}: no repeats`)
  // No painted path outside the manifest: arcadeArt is only called to build it.
  let calls = 0
  for (const entry of cabinet.sources)
    for (const file of sourceFiles(entry)) {
      const text = readFileSync(file, 'utf8')
      for (const m of text.matchAll(
        /arcadeArt\(\s*'([^']+)',\s*'([^']+)'\s*\)/g,
      )) {
        calls++
        assert.equal(
          m[1],
          cabinet.slug,
          `${file}: painted art of another cabinet`,
        )
        assert.ok(
          cabinet.names.includes(m[2]!),
          `${file}: ${m[2]} is not in the ledger`,
        )
      }
      assert.ok(
        !text.includes(`/images/arcade/${cabinet.slug}/`),
        `${file}: painted paths go through arcadeArt`,
      )
    }
  assert.equal(
    calls,
    cabinet.names.length,
    `${cabinet.slug}: one arcadeArt per asset`,
  )
}

const ledgerPaths = [
  process.env.CONDUCTOR_DIR &&
    join(
      process.env.CONDUCTOR_DIR,
      'projects/kr-arcade/art/CABINET-PAINTED-D.yaml',
    ),
  join(ROOT, '../conductor/projects/kr-arcade/art/CABINET-PAINTED-D.yaml'),
  join(ROOT, '../cond-art-d/projects/kr-arcade/art/CABINET-PAINTED-D.yaml'),
].filter((p): p is string => typeof p === 'string')
const ledgerPath = ledgerPaths.find((p) => existsSync(p))
if (ledgerPath) {
  const ledger = parse(readFileSync(ledgerPath, 'utf8')) as {
    requests: { id: string; source_url: string; image_path: string }[]
  }
  for (const cabinet of CABINETS) {
    const prefix = `kr-arcade-painted-${cabinet.slug}-`
    const rows = ledger.requests.filter((r) => r.id.startsWith(prefix))
    const requested = rows.map((r) => r.source_url).sort()
    assert.deepEqual(
      requested,
      Object.values(cabinet.manifest).sort(),
      `${cabinet.slug}: ledger requests match the painted manifest`,
    )
    for (const r of rows) {
      assert.equal(r.image_path, `public${r.source_url}`)
      assert.equal(
        r.id,
        prefix + r.source_url.split('/').pop()!.replace('.webp', ''),
      )
    }
  }
  console.log(`  ledger checked: ${ledgerPath}`)
}

console.log(
  `arcade painted cabinets D: ${CABINETS.length} cabinet manifest(s) ok`,
)
