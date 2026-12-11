// Painted gameplay art, cabinet group B (conductor kr-arcade/t-192): every painted path the
// code draws for these eight cabinets is exactly one requested in the conductor ledger
// projects/kr-arcade/art/CABINET-PAINTED-B.yaml, and every requested image is used. The
// ledger's names are mirrored below; when a conductor checkout is at CONDUCTOR_DIR (or beside
// this repo as ../conductor) the mirror is checked against the YAML too.
//
//   npx tsx utils/scripts/verifyCabinetPaintedGroupB.test.ts
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'
import { arcadeArt } from '../arcade/paintedArt'

const LEDGER: Record<string, string[]> = {
  'kind-pinball': [
    'playfield',
    'village-dark',
    'village-lit',
    'ami',
    'bumper',
    'net',
  ],
  'seed-burst': [
    'ground-spring',
    'ground-summer',
    'ground-autumn',
    'gardener-1',
    'gardener-2',
    'hedge',
    'seed-pod',
    'slug',
    'mole',
  ],
  'kindness-gauntlet': [
    'floor-vault',
    'floor-tapes',
    'bot-hugs',
    'bot-fix',
    'bot-sage',
    'bot-zip',
    'glitch',
    'generator',
    'key',
  ],
  'rescue-rally': [
    'floor-plaza',
    'floor-factory',
    'hero',
    'drone',
    'stomper',
    'person-1',
    'person-2',
    'person-3',
    'cat',
    'dog',
  ],
  'station-sweep': [
    'space',
    'mop',
    'crew-1',
    'crew-2',
    'sac',
    'roller',
    'crawler',
    'puffer',
  ],
  'glitch-garden': [
    'lawn-kitchen',
    'lawn-orchard',
    'lawn-sunflower',
    'lamp',
    'worm-head',
    'worm-segment',
    'beetle',
    'moth',
    'sprayer',
  ],
  'pixel-hop': [
    'sky-candy',
    'sky-glacier',
    'sky-clockwork',
    'pip',
    'boing',
    'gumball',
    'gremlin',
    'disc',
  ],
  'rain-catcher': [
    'sky-orchard',
    'sky-paddies',
    'sky-oasis',
    'hail',
    'goose',
    'launcher',
    'bed',
    'sprite',
  ],
}

const sorted = (names: Iterable<string>) => [...new Set(names)].sort()
const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, '../..')

// 1. The code: every arcadeArt('<cabinet>', '<name>') literal under utils/arcade.
function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) return sources(path)
    return path.endsWith('.ts') ? [path] : []
  })
}
const used = new Map<string, Set<string>>()
const call = /arcadeArt\(\s*'([a-z0-9-]+)',\s*'([a-z0-9-]+)'\s*\)/g
for (const file of sources(join(repo, 'utils/arcade'))) {
  for (const [, cabinet, name] of readFileSync(file, 'utf8').matchAll(call)) {
    if (!(cabinet! in LEDGER)) continue
    if (!used.has(cabinet!)) used.set(cabinet!, new Set())
    used.get(cabinet!)!.add(name!)
  }
}
for (const [cabinet, names] of Object.entries(LEDGER)) {
  assert.deepEqual(
    sorted(used.get(cabinet) ?? []),
    sorted(names),
    `${cabinet}: painted paths in code match the ledger`,
  )
  for (const name of names)
    assert.equal(
      arcadeArt(cabinet, name),
      `/images/arcade/${cabinet}/${name}.webp`,
    )
}

// 2. The ledger itself, when a conductor checkout is to hand.
const conductor = [process.env.CONDUCTOR_DIR, resolve(repo, '../conductor')]
  .filter((dir): dir is string => !!dir)
  .map((dir) => join(dir, 'projects/kr-arcade/art/CABINET-PAINTED-B.yaml'))
  .find((path) => existsSync(path))
if (conductor) {
  type Row = { id: string; image_path: string; source_url: string }
  const rows = (parse(readFileSync(conductor, 'utf8')) as { requests: Row[] })
    .requests
  const fromYaml = new Map<string, string[]>()
  for (const row of rows) {
    const match = /^\/images\/arcade\/([a-z0-9-]+)\/([a-z0-9-]+)\.webp$/.exec(
      row.source_url,
    )
    assert.ok(match, `${row.id}: source_url is an arcade image path`)
    const [, cabinet, name] = match
    assert.equal(row.image_path, `public${row.source_url}`, row.id)
    assert.equal(row.id, `kr-arcade-painted-${cabinet}-${name}`)
    fromYaml.set(cabinet!, [...(fromYaml.get(cabinet!) ?? []), name!])
  }
  assert.deepEqual(sorted(fromYaml.keys()), sorted(Object.keys(LEDGER)))
  for (const [cabinet, names] of Object.entries(LEDGER))
    assert.deepEqual(
      sorted(fromYaml.get(cabinet) ?? []),
      sorted(names),
      `${cabinet}: ledger mirror matches CABINET-PAINTED-B.yaml`,
    )
  console.log(`checked against ${conductor} (${rows.length} requests)`)
}

console.log(
  `painted art group B: ${Object.values(LEDGER).flat().length} paths across ${Object.keys(LEDGER).length} cabinets match the ledger`,
)
