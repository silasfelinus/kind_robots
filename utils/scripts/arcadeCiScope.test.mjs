import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { matchesGlob } from 'node:path'
import test from 'node:test'
import { parse } from 'yaml'
import { arcadeScope, showcaseSlugs } from './arcadeCiScope.mjs'

function workflow(name) {
  const url = new URL(`../../.github/workflows/${name}.yml`, import.meta.url)
  return parse(readFileSync(url, 'utf8'))
}

const cabinet = workflow('arcade-cabinet-contracts')
const viewport = workflow('arcade-viewport')
const rainbow = workflow('rainbow-cabinet-contract')
const brick = workflow('brick-bloom-campaign-contract')
const garden = workflow('glitch-garden-campaign-contract')

function triggers(doc, file) {
  return doc.on.pull_request.paths.some((glob) => matchesGlob(file, glob))
}

test('Long Drop art and level PRs only run Plumber browser cases', () => {
  for (const name of ['savePlumberArtDelivery', 'savePlumberLevels']) {
    const engine = `utils/arcade/games/${name}.ts`
    const replay = 'utils/scripts/verifyCabinetSavePlumberLongDrop.test.ts'
    assert.ok(triggers(cabinet, engine) && triggers(viewport, engine))
    for (const doc of [rainbow, brick, garden]) {
      assert.ok(!triggers(doc, engine) && !triggers(doc, replay), doc.name)
    }
    const scope = arcadeScope([engine, replay])
    assert.equal(scope.slugs, 'save-the-plumber')
    assert.ok(scope.savePlumber && scope.cabinet && scope.viewport)
    assert.ok(!scope.shared && !scope.rainbow && !scope.coldOpen)
  }
})

test('multiple games select their union, including nested sources and showcase starts', () => {
  const scope = arcadeScope([
    'utils/arcade/batteryMaze/boards.ts',
    'utils/arcade/games/rainbowShotLooks.ts',
    'utils/scripts/verifyCabinetSpectrumSaveRace.test.ts',
    'README.md',
  ])
  assert.ok(scope.batteryMaze && scope.rainbow && scope.superkateSpectrum)
  assert.ok(scope.viewport && scope.coldOpen && !scope.savePlumber)
  assert.deepEqual(
    showcaseSlugs().filter((slug) => scope.slugs.split(',').includes(slug)),
    ['battery-maze'],
  )
  const ghost = arcadeScope(['utils/arcade/ghostTrail/acts/stage1.ts'])
  assert.ok(ghost.viewport && !ghost.coldOpen && !ghost.cabinet)
})

test('manual runs, shared files and unknown engines retain the full suite', () => {
  const all = arcadeScope([])
  assert.ok(all.shared && all.cabinet && all.viewport && all.coldOpen)
  assert.equal(all.slugs, '')
  for (const file of [
    'utils/arcade/ghostTrail/bake.ts',
    'utils/arcade/input.ts',
    'utils/arcade/games/futureGame.ts',
    'utils/scripts/arcadeCabinetFixture.mjs',
    'components/arcade/arcade-cabinet.vue',
    'stores/arcadeStore.ts',
    'server/api/arcade/saves/index.post.ts',
  ]) {
    assert.deepEqual(
      arcadeScope([file, 'utils/arcade/games/savePlumberArt.ts']),
      all,
      file,
    )
  }
  for (const doc of [cabinet, viewport, rainbow, brick, garden]) {
    assert.ok(triggers(doc, 'utils/arcade/input.ts'), doc.name)
  }
})

test('editing a cabinet verifier triggers its own guarded step', () => {
  for (const step of cabinet.jobs['cabinet-contracts'].steps) {
    for (const [file] of step.run?.matchAll(
      /utils\/scripts\/verify\w+\.[\w.]+/g,
    ) ?? []) {
      const key = step.if.match(/steps\.scope\.outputs\.(\w+) == 'true'/)?.[1]
      assert.ok(triggers(cabinet, file), file)
      assert.equal(arcadeScope([file])[key], true, file)
    }
  }
  for (const [doc, file] of [
    [brick, 'utils/scripts/verifyCabinetBrickBloom.test.ts'],
    [garden, 'utils/arcade/games/glitchGardenSave.ts'],
    [rainbow, 'utils/arcade/games/rainbowPrincessPreview.ts'],
  ]) {
    assert.ok(triggers(doc, file), file)
    assert.ok(!triggers(doc, 'utils/scripts/verifySharePreview.test.ts'))
  }
})

test('browser sweeps are available on demand without a schedule', () => {
  for (const doc of [
    cabinet,
    viewport,
    rainbow,
    workflow('arcade-share-live-check'),
    workflow('responsive-layout-audit'),
    workflow('space-couch-art-delivery'),
  ]) {
    assert.ok('workflow_dispatch' in doc.on, doc.name)
    assert.ok(!('schedule' in doc.on), doc.name)
  }
})
