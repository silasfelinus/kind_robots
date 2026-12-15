// World 6 The Long Drop, t-071. The new node plays a genuinely descending
// course without replacing the old 6-4 castle. Replays use real button
// inputs. This slice covers the connected descent, its midpoint, brittle
// floors, the windward shelf layout and Rose Chapel shortcuts.
import assert from 'node:assert/strict'
import { longDropArt, longDropArtSlots } from '../arcade/games/savePlumberArt'
import {
  CAMPAIGN,
  GEAR_COURSE_CODES,
  LONG_DROP,
  LONG_DROP_COURSE,
  LONG_DROP_NODE_ID,
  ROSE_CHAPEL_CODE,
  SOLID_BLOCK,
  SOLID_LEDGE,
  TILE,
  WILDWATER_COURSE_CODES,
  optionalCourse,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import {
  mapNode,
  nodeBuilt,
  nodeReachable,
  stageNode,
} from '../arcade/games/savePlumberOverworld'
import {
  LONG_DROP_DELIVERY_CANDIDATES,
  PLUMBER_DELIVERY_ART,
  parsePlumberKeeperKeys,
  plumberKeeperShareRelative,
} from '../arcade/games/savePlumberArtDelivery'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { feetRow, frame } from './savePlumberCanopiesRoute'

const def = LONG_DROP_COURSE
const drop = LONG_DROP
const modeOf = (run: PlumberRun): string => run.mode
assert.equal(optionalCourseAtNode(LONG_DROP_NODE_ID), def)
assert.equal(optionalCourse(def.code), def)
assert.ok(nodeBuilt(mapNode(LONG_DROP_NODE_ID)))
assert.equal(stageNode(def.code)?.id, LONG_DROP_NODE_ID)
assert.ok(GEAR_COURSE_CODES.includes(def.code))
assert.equal(stageNode('6-4')?.id, '6-castle')
assert.notEqual(
  CAMPAIGN.find((course) => course.code === '6-4'),
  def,
)
const stage = parseStage(def)
assert.ok(
  drop.terraces.every((t, i) => !i || t.row > drop.terraces[i - 1]!.row),
)
assert.equal(stage.start.row + 1, drop.terraces[0]!.row)
assert.deepEqual(
  stage.spawns
    .filter((s) => s.kind === 'gear')
    .map(({ col, row }) => ({ col, row })),
  [{ col: drop.cave.gear, row: drop.cave.row - 1 }],
)
for (const span of drop.crystals)
  for (let col = span.from; col <= span.to; col++)
    assert.equal(stage.solid[span.row * stage.cols + col], SOLID_BLOCK)

assert.ok(drop.ribs.length >= 30)
for (const rib of drop.ribs)
  for (let col = rib.from; col <= rib.to; col++)
    for (let row = rib.row - rib.height; row < rib.row; row++)
      assert.equal(stage.solid[row * stage.cols + col], SOLID_BLOCK)

// The upper route is a one-way deck above three real puddle mimics.
assert.deepEqual(
  stage.spawns
    .filter((spawn) => spawn.kind === 'puddle-mimic')
    .map((spawn) => [spawn.col, spawn.row]),
  drop.test.mimics.map((col) => [col, drop.test.floor - 1]),
)
for (let col = drop.test.deck.from; col <= drop.test.deck.to; col++)
  assert.equal(stage.solid[drop.test.deck.row * stage.cols + col], SOLID_LEDGE)
assert.ok(drop.test.floor - drop.test.deck.row >= 8)

function fromMap(powered: boolean, heroine: number) {
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine,
        stage: CAMPAIGN.findIndex((course) => course.code === '6-3'),
        node: LONG_DROP_NODE_ID,
        score: 0,
        lives: 3,
        tokens: 0,
        done: [
          '6-1',
          '6-2',
          '6-h',
          '6-3',
          '6-f',
          ...(powered ? [ROSE_CHAPEL_CODE] : []),
        ],
      },
    ],
  })
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: file,
  })
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && modeOf(run) !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let j = 0; j < 240 && modeOf(run) !== 'play'; j++) frame(run)
  }
  assert.equal(modeOf(run), 'play')
  assert.equal(run.stage.code, def.code)
  assert.equal(run.roseRailsPowered, powered)
  return run
}

// The checkpoint and crystal floors are on the ordinary route. Two
// heroines use the same moveset, with and without the Rose Chapel clear.
for (const powered of [false, true]) {
  const run = fromMap(powered, powered ? 0 : 3)
  let ticks = 0
  let maxY = run.hero.y
  let glidePicked = false
  let firstView = false
  const jumped = new Set<number>()
  const mimicJumps = new Set<number>()
  let upperDeck = false
  let lowerFloor = false
  let checkpointTicks = 0
  const ribJumps = new Set<number>()
  while (modeOf(run) === 'play' && ticks < 60 * 300) {
    const col = run.hero.x / TILE
    const rail = drop.rails.find(([from]) => col >= from - 2.2 && col < from)
    if (col >= drop.test.from - 3) {
      if (run.ground && col >= drop.test.deck.from) {
        if (feetRow(run) === drop.test.deck.row) upperDeck = true
        if (feetRow(run) === drop.test.floor) lowerFloor = true
      }
      const mimic = drop.test.mimics.find(
        (at) => col >= at - 4.5 && col < at + 1 && !mimicJumps.has(at),
      )
      if (powered) {
        frame(
          run,
          col < drop.test.deck.to ? ['right', 'b', 'a'] : ['right', 'b'],
        )
      } else if (mimic !== undefined && run.ground) {
        mimicJumps.add(mimic)
        frame(run, ['right', 'b', 'a'], ['a'])
      } else if (
        drop.test.mimics.some(
          (at) => mimicJumps.has(at) && col >= at - 4.5 && col < at + 3,
        )
      ) {
        frame(run, ['right', 'b', 'a'])
      } else frame(run, ['right', 'b'])
    } else if (
      run.ground &&
      drop.ribs.some(
        (rib) =>
          col >= rib.from - 3.5 && col < rib.from && !ribJumps.has(rib.from),
      )
    ) {
      const rib = drop.ribs.find(
        (rib) =>
          col >= rib.from - 3.5 && col < rib.from && !ribJumps.has(rib.from),
      )!
      ribJumps.add(rib.from)
      frame(run, ['right', 'a', 'b'], ['a'])
    } else if (
      drop.ribs.some(
        (rib) =>
          ribJumps.has(rib.from) && col >= rib.from - 3.5 && col < rib.to + 2,
      )
    ) {
      frame(run, ['right', 'a', 'b'])
    } else if (!powered && rail && run.ground && !jumped.has(rail[0])) {
      jumped.add(rail[0])
      frame(run, ['right', 'a', 'b'], ['a'])
    } else if (
      !powered &&
      drop.rails.some(
        ([from, to]) => jumped.has(from) && col >= from - 2.2 && col < to + 2,
      )
    )
      frame(run, ['right', 'a', 'b'])
    else frame(run, ['right'])
    if (!checkpointTicks && run.checkpoints.some((flag) => flag.reached))
      checkpointTicks = ticks
    if (run.power === 'bellows') glidePicked = true
    if (run.hero.y + HERO_TALL > 20 * TILE && !run.ground) {
      const screenY = run.hero.y + HERO_TALL / 2 - run.cameraY
      if (screenY < 135 && run.cameraY > 0) firstView = true
    }
    maxY = Math.max(maxY, run.hero.y)
    ticks++
  }
  assert.equal(modeOf(run), 'clear', 'connected descent')
  assert.equal(run.deaths, 0)
  assert.equal(ribJumps.size, drop.ribs.length, 'every inspection rib crossed')
  assert.ok(
    ticks >= 60 * 150 && ticks <= 60 * 240,
    `expert descent fits the 150-240 s band (${ticks / 60}s)`,
  )
  assert.ok(
    checkpointTicks > ticks * 0.35 && checkpointTicks < ticks * 0.6,
    'inspection checkpoint stays mid-course',
  )
  assert.ok(glidePicked, 'Bellows Glider on the entry route')
  assert.ok(firstView, 'descent camera leaves space below')
  assert.ok(run.checkpoints.some((flag) => flag.reached))
  assert.ok(maxY >= (drop.finish.row - 2) * TILE)
  assert.equal(run.crystalFloorBreaks, drop.crystals.length)
  assert.ok(!run.gears.has(def.code), 'the ordinary drop misses the high Gear')
  assert.equal(jumped.size, powered ? 0 : drop.rails.length)
  assert.equal(upperDeck, powered, 'only the glide reaches the upper deck')
  assert.ok(lowerFloor, 'both routes rejoin the lower finish')
  if (!powered) assert.ok(mimicJumps.size > 0, 'lower route jumps mimics')
  for (let i = 0; i < 1200 && modeOf(run) !== 'map'; i++) frame(run)
  assert.equal(modeOf(run), 'map')
  assert.ok(run.done.has(LONG_DROP_NODE_ID))
  assert.ok(nodeReachable('6-castle', run.progress))
  console.log(
    `The Long Drop: ${powered ? 'Rose rails' : 'ordinary jumps'}, ${(ticks / 60).toFixed(2)} s, ${run.deaths} deaths, ${run.crystalFloorBreaks} crystal floors broken`,
  )
}

// Powered rails actually support a walking heroine; the same physical
// crossing without the chapel drops her. The unpowered route above proves
// the rails are optional rather than a campaign prerequisite.
for (const powered of [false, true]) {
  const run = fromMap(powered, 3)
  const [from, to] = drop.rails[0]
  run.hero.x = (from - 1.5) * TILE
  run.hero.y = drop.finish.row * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.equal(feetRow(run), drop.finish.row)
  for (
    let i = 0;
    i < 120 && modeOf(run) === 'play' && run.hero.x < (to + 2.5) * TILE;
    i++
  )
    frame(run, ['right'])
  if (powered) {
    assert.equal(modeOf(run), 'play')
    assert.ok(run.hero.x >= (to + 2.5) * TILE)
    assert.equal(feetRow(run), drop.finish.row)
  } else {
    for (let i = 0; i < 100 && modeOf(run) === 'play'; i++) frame(run)
    assert.equal(modeOf(run), 'dying')
  }
}

// The windward shelf is well beyond ordinary jump height from below. A
// sustained glide from the opening terrace reaches it before falling too far.
for (const glide of [false, true]) {
  const run = fromMap(false, 3)
  const target = (drop.cave.gear + 0.5) * TILE
  for (
    let i = 0;
    i < 1600 && modeOf(run) === 'play' && run.hero.x < target + 12;
    i++
  ) {
    const overLip = run.hero.x >= (drop.terraces[0]!.to - 2) * TILE
    frame(run, glide && overLip ? ['right', 'b', 'a'] : ['right', 'b'])
  }
  assert.equal(modeOf(run), 'play')
  assert.equal(
    run.gears.has(def.code),
    glide,
    'only the glide reaches the raised shelf',
  )
  if (glide) {
    assert.ok(run.gear?.taken)
    assert.ok(run.hero.y + HERO_TALL <= (drop.cave.row + 1) * TILE)
  }
}

// Falling Up is a genuine gravity reversal with a ceiling route. Enter it
// from the lower bank, rise to the crystal roof, walk upside down to the
// Pearl and return to the floor under ordinary gravity.
assert.ok(WILDWATER_COURSE_CODES.includes(def.code))
assert.equal(def.wildwater?.name, 'Falling Up')
{
  const run = fromMap(false, 0)
  const { tap, roof, pearl } = drop.fallingUp
  run.hero.x = (tap.col + 0.5) * TILE
  run.hero.y = tap.row * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.ok(run.ground)
  frame(run, [], ['x'])
  assert.ok(run.wildwaterActive)
  for (let i = 0; i < 160 && !run.ground; i++) frame(run)
  assert.ok(run.ground)
  assert.ok(Math.abs(run.hero.y - (roof + 1) * TILE) <= 2)
  for (let i = 0; i < 240 && !run.pearls.has(def.code); i++)
    frame(run, ['right'])
  assert.ok(run.pearls.has(def.code), 'ceiling walk reaches Falling Up Pearl')
  assert.ok(!run.wildwaterActive)
  assert.ok(run.hero.x >= (pearl.col - 1) * TILE)
  for (let i = 0; i < 160 && !run.ground; i++) frame(run)
  assert.ok(run.ground)
  assert.equal(feetRow(run), tap.row)
}

// Reviewed Long Drop keepers are opt-in delivery candidates; the rejected
// shaft backdrop (ArtImage 289877) is not listed.
const keeperDefaults: readonly string[] = parsePlumberKeeperKeys(undefined)
for (const [key, slug, job, image] of [
  ['longDropShaft', 'shaft', 83776, 290053],
  ['longDropSideCave', 'side-cave', 83742, 289878],
  ['longDropCrystalFloor', 'crystal-floor', 83743, 289879],
  ['longDropWindVent', 'wind-vent', 83744, 289880],
  ['longDropMidLedge', 'mid-ledge', 83745, 289881],
] as const) {
  const relative = 'arcade/save-the-plumber/props/long-drop-' + slug + '.webp'
  const keeper = LONG_DROP_DELIVERY_CANDIDATES[key]
  assert.deepEqual(keeper, { path: '/images/' + relative, job, image })
  assert.equal(PLUMBER_DELIVERY_ART[key], keeper)
  assert.equal(plumberKeeperShareRelative(keeper), relative)
  assert.ok(!keeperDefaults.includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
}
assert.ok(
  Object.values(PLUMBER_DELIVERY_ART).every(
    (k) => (k.image as number) !== 289877,
  ),
)

assert.deepEqual(longDropArt(def.code), {
  shaft: LONG_DROP_DELIVERY_CANDIDATES.longDropShaft.path,
  cave: LONG_DROP_DELIVERY_CANDIDATES.longDropSideCave.path,
  floor: LONG_DROP_DELIVERY_CANDIDATES.longDropCrystalFloor.path,
  vent: LONG_DROP_DELIVERY_CANDIDATES.longDropWindVent.path,
  ledge: LONG_DROP_DELIVERY_CANDIDATES.longDropMidLedge.path,
})
assert.equal(longDropArt('6-4'), null, 'castle has its own art')
const slots = longDropArtSlots()
assert.equal(slots.cave.y + slots.cave.h, drop.cave.row * TILE)
assert.equal(slots.ledge.y, drop.checkpoint.row * TILE)
for (
  let col = slots.ledge.x / TILE;
  col < (slots.ledge.x + slots.ledge.w) / TILE;
  col++
)
  assert.ok(stage.solid[drop.checkpoint.row * stage.cols + col])

console.log(
  'Save the Plumber Long Drop descent, windward Gear, Falling Up and mimic Test: ok',
)
