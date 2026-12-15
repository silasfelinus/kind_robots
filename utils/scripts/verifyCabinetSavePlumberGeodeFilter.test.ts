import {
  geodeFilterArt,
  geodeFilterAlcoveSlot,
} from '../arcade/games/savePlumberArt'
import {
  GEODE_FILTER_DELIVERY_CANDIDATES,
  PLUMBER_DELIVERY_ART,
  parsePlumberKeeperKeys,
} from '../arcade/games/savePlumberArtDelivery'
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
import { nodeReachable, stageNode } from '../arcade/games/savePlumberOverworld'
import {
  HERO_TALL,
  PlumberRun,
  prismMoleTiming,
} from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import {
  feetRow,
  frame,
  jumpTo,
  pilotUntil,
  walkTo,
} from './savePlumberCanopiesRoute'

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
assert.ok(
  GEODE_FILTER.checkpoint > stage.cols * 0.4 &&
    GEODE_FILTER.checkpoint < stage.cols * 0.6,
  'filter bed stays near the middle of the castle',
)
for (const bank of GEODE_FILTER.banks) {
  for (let col = bank.from; col < bank.from + bank.width; col++)
    assert.ok(stage.solid[21 * stage.cols + col], 'recoverable bank floor')
  const ribs = Array.from(
    { length: bank.width },
    (_, i) => bank.from + i,
  ).filter((col) => stage.solid[20 * stage.cols + col] === SOLID_BLOCK)
  assert.ok(ribs.length >= 80, 'authored inspection obstacles on each bank')
}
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
          done: ['6-1', '6-2', '6-h', '6-3', '6-f', '6-4'],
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
    if (next) walkTo(run, next.plate.col - next.offset + 0.5)
    else walkTo(run, prism.pearl.col + 0.5)
  }
  assert.ok(run.pearls.has(def.code))
  assert.equal(run.wildwaterActive, false)
  assert.equal(run.prismCopies.length, 0)
  for (const bridge of prism.bridges)
    assert.equal(run.solidAt(bridge.from, bridge.row), 0)
  assert.equal(run.deaths, 0)
}

// The connected replay starts at the map and drives ordinary button frames
// throughout. No localized coordinate writes, injected boss HP or clears.
for (const heroine of [0, 3]) {
  const run = fromMap(heroine)
  const start = run.tick
  const mode = () => run.mode as string
  const { alcove, checkpoint } = GEODE_FILTER
  pilotUntil(run, () => run.ground && run.hero.x >= (alcove.door - 5) * TILE)
  assert.equal(mode(), 'play', 'the connected approach reaches the alcove')
  assert.ok(run.checkpoints.some((flag) => flag.reached))
  assert.ok(run.hero.x > checkpoint * TILE)
  assert.ok(!run.gears.has(def.code), 'the main path misses the Gear')

  if (heroine === 3) {
    // The entry pipe's top is row 19, just past a row-18 ledge, and
    // the alcove's exit pipe rises two rows above its floor. She stands on
    // each pipe and presses down.
    assert.ok(jumpTo(run, alcove.door - 2 + 0.5, 18), 'onto the ledge')
    assert.ok(jumpTo(run, alcove.door + 0.5, 19), 'onto the entry pipe')
    frame(run, [], ['down'])
    assert.equal(feetRow(run), alcove.floor - 2, 'out on the alcove pipe')
    walkTo(run, alcove.gear + 0.5)
    assert.equal(feetRow(run), alcove.floor)
    assert.ok(run.gears.has(def.code), 'the alcove contains the Gear')
    walkTo(run, alcove.exit + 2.5)
    assert.ok(jumpTo(run, alcove.exit + 0.5, alcove.floor - 2), 'exit pipe')
    frame(run, [], ['down'])
    assert.equal(feetRow(run), 19)
    assert.ok(Math.abs(run.hero.x - (alcove.door + 0.5) * TILE) <= TILE)
  }

  // Follow the regular route to the castle gate and use the shared
  // predictive button pilot to fight the actual three-phase Prism Mole.
  pilotUntil(run, () => mode() !== 'play', 60 * 360)
  assert.equal(mode(), 'clear', 'Prism Mole beaten by ordinary controls')
  assert.equal(run.boss?.hp, 0)
  assert.equal(run.clearedExit, 'normal')
  const seconds = (run.tick - start) / 60
  assert.ok(
    seconds >= 180 && seconds <= 300,
    `castle expert clear fits 180-300 seconds (${seconds}s)`,
  )
  assert.equal(run.deaths, 0)
  console.log(
    `Geode Filter connected route: heroine ${heroine}, ${seconds.toFixed(2)} s, ${run.deaths} deaths`,
  )
  for (let i = 0; i < 1200 && mode() !== 'map'; i++)
    frame(run, [], mode() === 'victory' && i % 30 === 0 ? ['a'] : [])
  assert.equal(mode(), 'map', 'castle victory returns to the map')
  assert.ok(run.done.has('6-castle'))
  assert.ok(nodeReachable('w7-start', run.progress))
  assert.equal(run.gears.has(def.code), heroine === 3)
  assert.ok(!run.roseRailsPowered, 'no chapel clear required')
}

// Lose a life in the real boss arena, not through a direct die() call.
// The reached filter-bed checkpoint must survive the restart and the
// same ordinary controls must be sufficient to finish the castle.
{
  const run = fromMap()
  const mode = () => run.mode as string
  pilotUntil(run, () => run.locked)
  assert.equal(mode(), 'play')
  assert.ok(run.locked, 'entered the Prism Mole arena')
  assert.ok(run.checkpoints[0]?.reached)
  const flag = run.checkpoints[0]!
  const lives = run.lives
  const deaths = run.deaths
  for (let i = 0; i < 60 * 90 && mode() === 'play'; i++) frame(run)
  assert.equal(mode(), 'dying', 'unattended boss fight costs a life')
  for (let i = 0; i < 240 && mode() !== 'play'; i++) frame(run)
  assert.equal(mode(), 'play')
  assert.equal(run.lives, lives - 1)
  assert.equal(run.deaths, deaths + 1)
  assert.ok(run.checkpoints[0]?.reached)
  assert.ok(Math.abs(run.hero.x - flag.x) < TILE, 'filter-bed respawn')
  assert.ok(Math.abs(run.hero.y + HERO_TALL - flag.y) < TILE)
  assert.equal(run.locked, false, 'arena resets on respawn')
  assert.equal(run.boss?.hp, 3)
  pilotUntil(run, () => mode() !== 'play', 60 * 360)
  assert.equal(mode(), 'clear', 'castle is still beatable after respawn')
  assert.equal(run.boss?.hp, 0)
  for (let i = 0; i < 1200 && mode() !== 'map'; i++)
    frame(run, [], mode() === 'victory' && i % 30 === 0 ? ['a'] : [])
  assert.equal(mode(), 'map')
  assert.ok(run.done.has('6-castle'))
  assert.ok(nodeReachable('w7-start', run.progress))
}

console.log('Geode Filter: prism alcove, Prism Mole phases and Prism Split: ok')

assert.equal(geodeFilterArt('6-drop'), null)
assert.equal(
  geodeFilterArt('6-4')?.backdrop,
  GEODE_FILTER_DELIVERY_CANDIDATES.geodeFilterBackdrop.path,
)
assert.deepEqual(
  Object.values(GEODE_FILTER_DELIVERY_CANDIDATES).map((keeper) => [
    keeper.job,
    keeper.image,
  ]),
  [
    [83768, 290008],
    [83769, 290009],
    [83770, 290010],
    [83771, 290011],
    [83772, 290012],
  ],
)
for (const [key, keeper] of Object.entries(GEODE_FILTER_DELIVERY_CANDIDATES)) {
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    PLUMBER_DELIVERY_ART[key as keyof typeof GEODE_FILTER_DELIVERY_CANDIDATES],
    keeper,
  )
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
}
const alcoveSlot = geodeFilterAlcoveSlot()
assert.equal(alcoveSlot.y + alcoveSlot.h, GEODE_FILTER.alcove.floor * TILE)
