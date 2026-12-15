import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Keys match engine prefixes, directory names and the workflow's step guards.
const cabinets = {
  batteryMaze: 'battery-maze',
  bumperBubbles: 'bumper-bubbles',
  burrowBuddy: 'burrow-buddy',
  butterflyBlaster: 'butterfly-blaster',
  cableCrawler: 'cable-crawler',
  cocoaCounter: 'cocoa-counter',
  gloomInvaders: 'gloom-invaders',
  hedgehogCrossing: 'hedgehog-crossing',
  petalPost: 'petal-post',
  pixelHop: 'pixel-hop',
  quiltQuest: 'quilt-quest',
  rainCatcher: 'rain-catcher',
  rainbow: 'rainbow-bullet-hell-space-princess',
  repairRampage: 'repair-rampage',
  rescueRally: 'rescue-rally',
  ribbonRiders: 'ribbon-riders',
  roverRamble: 'rover-ramble',
  savePlumber: 'save-the-plumber',
  seedBurst: 'seed-burst',
  stationSweep: 'station-sweep',
  superkateSpectrum: 'superkate-spectrum',
}

// Other engines have separate campaigns, showcase starts or viewport cases.
const games = {
  ...cabinets,
  brickBloom: 'brick-bloom',
  butterflyJoust: 'butterfly-joust',
  crateStackShuffle: 'crate-stack-shuffle',
  duneDiggerDash: 'dune-digger-dash',
  glitchGarden: 'glitch-garden',
  kindnessGauntlet: 'kindness-gauntlet',
  kindPinball: 'kind-pinball',
  lampLighterRun: 'lamp-lighter-run',
  lanternSwarm: 'lantern-swarm',
  pipePals: 'pipe-pals',
  prizeShowPanic: 'prize-show-panic',
  seedLander: 'seed-lander',
  sinkSuds: 'sink-suds',
  zuzuGhostTrail: 'zuzu-ghost-trail',
  zuzuPinball: 'zuzu-pinball',
  zuzuShowdown: 'zuzu-showdown',
}

export function showcaseSlugs() {
  return readFileSync(new URL('../arcade/games.ts', import.meta.url), 'utf8')
    .split(/\n {2}\{\n/)
    .filter((block) => /shelf: 'showcase'/.test(block))
    .map((block) => block.match(/slug: '([^']+)'/)?.[1])
    .filter(Boolean)
}

export function includeArcadeGame(slug) {
  const selected = process.env.ARCADE_TEST_SLUGS
  return !selected || selected.split(',').includes(slug)
}

function gameForFile(file) {
  // The art loader is also imported by Plumber, Rainbow and the shared painter.
  if (file === 'utils/arcade/ghostTrail/bake.ts') return 'all'
  if (file.startsWith('utils/arcade/ghostTrail/')) return 'zuzuGhostTrail'
  if (file.startsWith('utils/arcade/prizeShow/')) return 'prizeShowPanic'
  if (file.startsWith('utils/arcade/pinball/')) return 'kindPinball'
  if (file.startsWith('public/audio/arcade/superkate-spectrum/'))
    return 'superkateSpectrum'
  if (
    file.startsWith('components/zuzu-showdown/') ||
    file.startsWith('utils/zuzuShowdown/')
  )
    return 'zuzuShowdown'
  if (
    file.startsWith('components/arcade/plumber-') ||
    file === 'pages/play/save-the-plumber.vue'
  )
    return 'savePlumber'
  if (file === 'components/arcade/rainbow-opening.vue') return 'rainbow'
  if (
    file.startsWith('components/arcade/') ||
    file === 'stores/arcadeStore.ts' ||
    file.startsWith('server/api/arcade/saves/') ||
    file.startsWith('.github/workflows/arcade-') ||
    file.startsWith('utils/scripts/arcadeCiScope') ||
    file === 'utils/scripts/arcadeCabinetFixture.mjs' ||
    file.startsWith('utils/scripts/verifyArcade') ||
    file === 'utils/scripts/checkArcadeColdOpenLive.mjs'
  )
    return 'all'

  const engine = file.match(/^utils\/arcade\/games\/([^/]+)$/)?.[1]
  const directory = file.match(/^utils\/arcade\/([^/]+)\//)?.[1]
  const test = file.match(/^utils\/scripts\/verify(?:Cabinet)?(\w+)\./)?.[1]
  if (test?.startsWith('Spectrum')) return 'superkateSpectrum'
  if (test?.startsWith('Plumber')) return 'savePlumber'
  for (const key of Object.keys(games)) {
    const prefix = key[0].toUpperCase() + key.slice(1)
    if (
      directory === key ||
      engine?.startsWith(key) ||
      test?.startsWith(prefix)
    )
      return key
  }
  // Unclassified arcade code must get full coverage even in a mixed PR.
  if (
    file.startsWith('utils/arcade/') ||
    file.endsWith('Cabinet.browser.test.mjs')
  )
    return 'all'
}

export function arcadeScope(files) {
  const keys = new Set(files.map(gameForFile).filter(Boolean))
  const shared = !keys.size || keys.has('all')
  const selected = (key) => shared || keys.has(key)
  const slugs = shared ? [] : [...keys].map((key) => games[key])
  const viewport = [
    'savePlumber',
    'rainbow',
    'zuzuGhostTrail',
    'brickBloom',
    'rainCatcher',
    'hedgehogCrossing',
    'zuzuShowdown',
  ].some(selected)
  const coldOpen =
    shared || showcaseSlugs().some((slug) => slugs.includes(slug))
  return {
    shared,
    cabinet: Object.keys(cabinets).some(selected),
    viewport,
    coldOpen,
    slugs: slugs.join(','),
    ...Object.fromEntries(
      Object.keys(cabinets).map((key) => [key, selected(key)]),
    ),
  }
}

// Actions checks out the synthetic PR merge. Its first parent is the base
// used for that merge. Depth two covers the full PR, including both sides of
// renames, without pulling history or trusting filenames in shell commands.
function changedFiles() {
  if (process.env.GITHUB_EVENT_NAME !== 'pull_request') return []
  return execFileSync(
    'git',
    ['diff', '--name-only', '--no-renames', '-z', 'HEAD^1', 'HEAD'],
    {
      encoding: 'utf8',
    },
  )
    .split('\0')
    .filter(Boolean)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const scope = arcadeScope(changedFiles())
  console.log('Arcade coverage:', scope.slugs || 'all games')
  for (const [key, value] of Object.entries(scope)) {
    appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`)
  }
}
