import assert from 'node:assert/strict'
import {
  PAGODA_APPROACH,
  PAGODA_APPROACH_END,
  PAGODA_CHECKPOINT,
  PAGODA_EAVES,
  PAGODA_TIERS,
} from '../arcade/games/savePlumberPagoda'
import {
  TILE,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'
import { waitForCork } from './savePlumberVentSlalomRoute'

const stage = parseStage(PAGODA_APPROACH)
assert.equal(optionalCourseAtNode('7-f'), undefined)
assert.deepEqual(
  stage.spawns
    .filter((s) => s.kind === 'steam-vent')
    .map((s) => s.col)
    .sort((a, b) => a - b),
  PAGODA_TIERS.map((tier) => tier.vent),
)
assert.equal(
  stage.spawns.find((s) => s.kind === 'checkpoint')?.col,
  PAGODA_CHECKPOINT,
)
assert.equal(
  stage.spawns.find((s) => s.kind === 'gear')?.col,
  PAGODA_EAVES.gear,
)

const run = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  { customLevel: PAGODA_APPROACH },
)
const start = run.tick
const hearts = run.hearts
for (const [index, tier] of PAGODA_TIERS.entries()) {
  if (index > 0) {
    walkTo(run, tier.from - 1.5)
    assert.ok(jumpTo(run, tier.from + 2.5, tier.floor), 'climb the next tier')
  }
  walkTo(run, tier.vent - 3.5)
  assert.equal(feetRow(run), tier.floor)
  waitForCork(run, tier.vent, 90)
  walkTo(run, tier.vent + 3.5)
  assert.equal(run.hearts, hearts, 'pass the kettle during its safe phase')
  assert.equal(run.deaths, 0)
  if (index === 3) {
    walkTo(run, PAGODA_EAVES.lower.from - 1.5)
    assert.ok(
      jumpTo(run, PAGODA_EAVES.lower.from + 1.5, PAGODA_EAVES.lower.row),
    )
    assert.ok(jumpTo(run, PAGODA_EAVES.gear + 0.5, PAGODA_EAVES.upper.row))
    assert.ok(run.gears.has('7-f'), 'take the Gear from the outside eaves')
    walkTo(run, PAGODA_EAVES.upper.to + 2.5)
    for (let i = 0; i < 40; i++) frame(run)
    assert.equal(feetRow(run), tier.floor)
  }
}
assert.ok(
  run.checkpoints.find((cp) => Math.floor(cp.x / TILE) === PAGODA_CHECKPOINT)
    ?.reached,
  'third-tier checkpoint reached',
)
for (let i = 0; i < 600 && run.mode === 'play'; i++) frame(run, ['right'])
assert.equal(run.mode, 'clear')
assert.equal(run.deaths, 0)
assert.ok(run.hero.x >= (PAGODA_APPROACH_END - 1) * TILE)
console.log(
  `Pagoda approach: five steam tiers, checkpoint, eaves Gear, ${((run.tick - start) / 60).toFixed(1)}s`,
)
