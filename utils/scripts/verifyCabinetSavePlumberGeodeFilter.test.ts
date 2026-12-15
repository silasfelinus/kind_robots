// t-072: castle 6-4 remains the castle, with the filter-bed checkpoint,
// prism alcove and the Prism Mole's faster dig/tell cycles and four rays.
// Localized boss-phase setup, then real update frames. Full course
// acceptance and original-art installation follow.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  GEODE_FILTER,
  SOLID_BLOCK,
  SOLID_LEDGE,
  TILE,
  WILDWATER_COURSE_CODES,
  parseStage,
  enclosedPipeRooms,
} from '../arcade/games/savePlumberLevels'
import { stageNode } from '../arcade/games/savePlumberOverworld'
import {
  HERO_TALL,
  PlumberRun,
  prismMoleTiming,
} from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

const index = CAMPAIGN.findIndex((course) => course.code === '6-4')
const def = CAMPAIGN[index]!
const stage = parseStage(def)
assert.equal(stageNode(def.code)?.id, '6-castle')
assert.equal(stage.gate, GEODE_FILTER.insert + GEODE_FILTER.width)
assert.equal(stage.spawns.filter((s) => s.kind === 'boss').length, 1)
assert.deepEqual(
  stage.spawns.filter((s) => s.kind === 'gear').map((s) => [s.col, s.row]),
  [[GEODE_FILTER.alcove.gear, GEODE_FILTER.alcove.floor - 1]],
)
assert.deepEqual(
  stage.spawns.filter((s) => s.kind === 'checkpoint').map((s) => s.col),
  [GEODE_FILTER.checkpoint],
)
assert.equal(stage.doors.length, 2)
assert.equal(enclosedPipeRooms(stage).length, 1)
assert.equal(
  stage.solid[
    GEODE_FILTER.alcove.floor * stage.cols + GEODE_FILTER.alcove.gear
  ],
  SOLID_BLOCK,
)
const phases = [3, 2, 1].map(prismMoleTiming)
assert.ok(phases[0]!.dig > phases[1]!.dig && phases[1]!.dig > phases[2]!.dig)
assert.ok(
  phases[0]!.tell > phases[1]!.tell && phases[1]!.tell > phases[2]!.tell,
)
assert.deepEqual(
  phases.map((phase) => phase.offsets.length),
  [2, 2, 4],
)

function fromMap(heroine = 3) {
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: readPlumberFile({
      v: 3,
      active: 0,
      slots: [
        {
          heroine,
          stage: index,
          node: '6-castle',
          score: 0,
          lives: 3,
          tokens: 0,
        },
      ],
    }),
  })
  const mode = () => run.mode as string
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && mode() !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let j = 0; j < 240 && mode() !== 'play'; j++) frame(run)
  }
  assert.equal(mode(), 'play')
  assert.equal(run.stage.code, '6-4')
  return run
}
for (const hp of [3, 2, 1]) {
  const run = fromMap()
  run.hero.x = (stage.gate! + 5) * TILE
  run.hero.y = 21 * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  const boss = run.boss!
  assert.equal(boss.kind, 'burrow')
  boss.hp = hp
  const phase = prismMoleTiming(hp)
  const state = () => boss.state as string
  for (let i = 0; i < 10 && state() !== 'tell'; i++) frame(run)
  assert.equal(state(), 'tell')
  assert.equal(boss.timer, phase.tell)
  // The fixed warning target does not follow subsequent heroine movement.
  const target = boss.x
  for (let i = 0; i < phase.tell - 1; i++) frame(run, ['right'])
  assert.equal(state(), 'tell')
  assert.equal(boss.x, target)
  frame(run, ['a'], ['a'])
  assert.equal(state(), 'burst')
  assert.equal(run.waves.length, phase.offsets.length)
  assert.deepEqual(
    run.waves.map((wave) => wave.dir),
    phase.offsets.map((x) => (x < 0 ? -1 : 1)),
  )
}
const prism = GEODE_FILTER.prism
assert.ok(WILDWATER_COURSE_CODES.includes(def.code))
assert.equal(def.wildwater?.name, 'Prism Split')
for (const bridge of prism.bridges)
  for (let col = bridge.from; col <= bridge.to; col++)
    assert.equal(stage.solid[bridge.row * stage.cols + col], 0)

for (const heroine of [0, 3]) {
  const run = fromMap(heroine)
  // Localized start at the tap; the entire bridge chain uses normal input.
  run.hero.x = (prism.tap.col + 0.5) * TILE
  run.hero.y = prism.tap.row * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.ok(run.ground)
  frame(run, [], ['x'])
  assert.ok(run.wildwaterActive)
  assert.deepEqual(
    run.prismCopies.map((copy) => copy.x - run.hero.x),
    [-3 * TILE, 0, 3 * TILE],
  )
  for (const [i, bridge] of prism.bridges.entries()) {
    assert.equal(run.solidAt(bridge.from, bridge.row), SOLID_LEDGE)
    const next = prism.bridges[i + 1]
    if (next)
      assert.equal(run.solidAt(next.from, next.row), 0, 'next bridge is dark')
    assert.ok(jumpTo(run, bridge.from + 2.5, bridge.row))
    assert.equal(feetRow(run), bridge.row)
    if (next)
      walkTo(run, next.plate.col - next.offset + 0.5)
    else walkTo(run, prism.pearl.col + 0.5)
  }
  assert.ok(run.pearls.has(def.code))
  assert.equal(run.wildwaterActive, false)
  assert.equal(run.prismCopies.length, 0)
  for (const bridge of prism.bridges)
    assert.equal(run.solidAt(bridge.from, bridge.row), 0)
  assert.equal(run.deaths, 0)
}
console.log('Geode Filter: prism alcove, Prism Mole phases and Prism Split: ok')
