// World 7 Laundry Line Leap, t-079. The new 7-4 node plays its own rooftop
// course without replacing the Gen-1 7-4 spire, which stays at 7-castle.
// This first slice covers the authored layout: tenement roofs on one walking
// row, a one-way laundry line over every gap, the water-tower roof midpoint,
// the drying loft and Rose rails across the gaps. Every replay below plays
// real button inputs from the map.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  LAUNDRY,
  LAUNDRY_DRAGON,
  LAUNDRY_LINE_LEAP,
  LAUNDRY_NODE_ID,
  ROSE_CHAPEL_CODE,
  ROSE_RAIL_NODES,
  SOLID_BLOCK,
  SOLID_LEDGE,
  SOLID_PIPE,
  TILE,
  enclosedPipeRooms,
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
  LAUNDRY_ART,
  laundryArt,
  laundryBackdropArt,
  laundryLineSlots,
} from '../arcade/games/savePlumberArt'
import {
  LAUNDRY_DELIVERY_CANDIDATES,
  PLUMBER_DELIVERY_ART,
  parsePlumberKeeperKeys,
} from '../arcade/games/savePlumberArtDelivery'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import type { ArcadeButton } from '../arcade/types'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

const def = LAUNDRY_LINE_LEAP
const L = LAUNDRY
const modeOf = (run: PlumberRun): string => run.mode

// Wiring: the node plays the new course; the Gen-1 7-4 spire is untouched.
assert.equal(optionalCourseAtNode(LAUNDRY_NODE_ID), def)
assert.equal(optionalCourse(def.code), def)
assert.ok(nodeBuilt(mapNode(LAUNDRY_NODE_ID)))
assert.equal(stageNode(def.code)?.id, LAUNDRY_NODE_ID)
assert.equal(stageNode('7-4')?.id, '7-castle')
assert.equal(
  CAMPAIGN.find((course) => course.code === '7-4')?.name,
  'Market Clock Spire',
)
assert.ok(ROSE_RAIL_NODES.includes(LAUNDRY_NODE_ID))

// Layout: one walking row, open pits under every gap, a one-way line three
// rows up spanning each gap with a two-tile overlap on both roofs.
const stage = parseStage(def)
const solid = (col: number, row: number) => stage.solid[row * stage.cols + col]!
assert.equal(stage.cols, L.width)
assert.equal(stage.start.row + 1, L.row)
assert.equal(stage.spawns.filter((s) => s.kind === 'goal').length, 1)
assert.equal(L.gaps.length, 26)
assert.ok(L.width >= 1000, 'two substantial rooftop districts')
assert.ok(L.loft.right < LAUNDRY_DRAGON.from, 'chase begins beyond loft')
assert.ok(
  L.gaps.filter((gap) => gap.from >= LAUNDRY_DRAGON.from).length >= 10,
  'extended forced-scroll chase',
)
assert.ok(
  L.gaps.some((gap) => gap.to - gap.from + 1 >= 9),
  'wide gaps',
)
assert.ok(
  L.gaps.some((gap) => gap.to - gap.from + 1 <= 5),
  'short hops',
)
for (const [i, gap] of L.gaps.entries()) {
  for (let col = gap.from; col <= gap.to; col++)
    for (let row = L.row; row < stage.rows; row++)
      assert.equal(solid(col, row), 0, `gap ${i} col ${col}: open pit`)
  const line = L.lines[i]!
  assert.equal(line.row, L.row - 3)
  for (let col = line.from; col <= line.to; col++)
    assert.equal(solid(col, line.row), SOLID_LEDGE, `line ${i} col ${col}`)
  assert.ok(solid(line.from, L.row) && solid(line.to, L.row), 'line overlaps')
}
for (let col = L.testLine.from; col <= L.testLine.to; col++)
  assert.equal(solid(col, L.testLine.row), SOLID_LEDGE, 'final Test line')
assert.ok(L.testLine.from > LAUNDRY_DRAGON.to)
assert.ok(L.testLine.to < L.goal)
const rails = def.switchBlocks!.filter((b) => b.chapel === ROSE_CHAPEL_CODE)
assert.deepEqual(
  rails.map(({ row, from, to }) => ({ row, from, to })),
  L.gaps.map(({ from, to }) => ({ row: L.row, from, to })),
  'a Rose rail spans each gap at the walking surface',
)

// Mid: the water-tower roof carries the checkpoint, halfway along.
const checkpoints = stage.spawns.filter((s) => s.kind === 'checkpoint')
assert.deepEqual(
  checkpoints.map(({ col, row }) => ({ col, row })),
  [{ col: L.checkpoint, row: L.tower.top - 1 }],
)
for (let col = L.tower.from; col <= L.tower.to; col++)
  assert.equal(solid(col, L.tower.top), SOLID_BLOCK)
assert.ok(L.checkpoint > L.width * 0.4 && L.checkpoint < L.width * 0.6)

// Sub: the loft pipe stands on a one-way chimney ledge above head height,
// so the walking route stays clear, and leads into a sealed room.
const ledge = L.loft.ledge
assert.ok(L.row - ledge.row >= Math.ceil(HERO_TALL / TILE) + 1)
assert.equal(solid(L.loft.pipeCol, ledge.row - 1), SOLID_PIPE)
assert.equal(stage.doors.length, 2)
const rooms = enclosedPipeRooms(stage)
assert.equal(rooms.length, 1)
assert.deepEqual(rooms[0], {
  left: L.loft.left * TILE,
  top: L.loft.top * TILE,
  right: (L.loft.right + 1) * TILE,
  bottom: (L.loft.bottom + 1) * TILE,
})
const loftTokens = stage.spawns.filter(
  (s) =>
    s.kind === 'token' &&
    s.col > L.loft.left &&
    s.col < L.loft.right &&
    s.row < L.loft.bottom,
)
assert.ok(loftTokens.length >= 12, `${loftTokens.length} loft tokens`)

function fromMap(powered: boolean, heroine: number) {
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine,
        stage: CAMPAIGN.findIndex((course) => course.code === '7-3'),
        node: LAUNDRY_NODE_ID,
        score: 0,
        lives: 3,
        tokens: 0,
        done: [
          '7-1',
          '7-2',
          '7-3',
          '7-h',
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

function dodgeFinalLine(run: PlumberRun) {
  const line = L.testLine
  const hearts = run.hearts
  for (let count = 0; count < 3; count++) {
    for (let i = 0; i < 180 && !run.laundryDive; i++) frame(run)
    assert.ok(run.laundryDive, 'wait for the final canopy tell')
    const target = run.laundryDive!.x / TILE
    const middle = (line.from + line.to + 1) / 2
    walkTo(run, target < middle ? target + 4 : target - 4)
    for (let i = 0; i < 100 && run.laundryDive; i++) frame(run)
    assert.equal(run.laundryTestDodges, count + 1, 'one more line dodge')
    assert.equal(feetRow(run), line.row)
    assert.equal(run.hearts, hearts)
  }
}

// Connected clear from the map with ordinary inputs. Unpowered, she hops
// onto each laundry line and walks it across the gap; powered, she walks
// the Rose rails and only jumps for the water tower.
for (const powered of [false, true]) {
  const run = fromMap(powered, powered ? 0 : 3)
  const jumpAt = [
    ...(powered ? [] : L.gaps.map((gap) => gap.from - 3)),
    L.tower.step.from - 2,
    L.tower.from - 2,
  ].sort((a, b) => a - b)
  const used = new Set<number>()
  const onLine = new Set<number>()
  let ticks = 0
  let towerTop = false
  let checkpointTicks = 0
  while (
    modeOf(run) === 'play' &&
    run.hero.x < (L.testLine.from - 1.5) * TILE &&
    ticks < 60 * 200
  ) {
    const col = run.hero.x / TILE
    const due = jumpAt.find((at) => col >= at && col < at + 2 && !used.has(at))
    const held: ArcadeButton[] = ['right']
    if (due !== undefined && run.ground) {
      used.add(due)
      frame(run, [...held, 'a'], ['a'])
    } else if (jumpAt.some((at) => used.has(at) && col >= at && col < at + 3))
      frame(run, [...held, 'a'])
    else frame(run, held)
    if (run.ground) {
      const feet = feetRow(run)
      const gap = L.gaps.findIndex((g) => col >= g.from && col <= g.to + 1)
      if (gap >= 0 && feet === L.lines[gap]!.row) onLine.add(gap)
      if (feet === L.tower.top && col >= L.tower.from) towerTop = true
    }
    if (!checkpointTicks && run.checkpoints.some((flag) => flag.reached))
      checkpointTicks = ticks
    ticks++
  }
  assert.equal(modeOf(run), 'play', 'reach the final line')
  const testStart = run.tick
  walkTo(run, L.testLine.from - 1.5)
  assert.ok(jumpTo(run, L.testLine.from + 2.5, L.testLine.row))
  dodgeFinalLine(run)
  for (let i = 0; i < 600 && modeOf(run) === 'play'; i++) frame(run, ['right'])
  ticks += run.tick - testStart
  assert.equal(modeOf(run), 'clear', `connected clear (${powered})`)
  assert.equal(run.laundryTestDodges, 3)
  assert.equal(run.deaths, 0)
  assert.ok(ticks / 60 >= 90, 'clean route is at least a short expert course')
  assert.ok(towerTop, 'climbed the water-tower roof')
  assert.ok(checkpointTicks > 0, 'water-tower checkpoint')
  assert.ok(run.laundryDives >= 6, 'the dragon pursues the extended route')
  assert.ok(run.laundryDodges > 0, 'at least one telegraphed dive avoided')
  assert.equal(
    onLine.size,
    powered ? 0 : L.gaps.length,
    'unpowered, every gap is crossed on its laundry line',
  )
  for (let i = 0; i < 1200 && modeOf(run) !== 'map'; i++) frame(run)
  assert.equal(modeOf(run), 'map')
  assert.ok(run.done.has(LAUNDRY_NODE_ID))
  assert.ok(nodeReachable('7-castle', run.progress))
  console.log(
    `Laundry Line Leap: ${powered ? 'Rose rails' : 'laundry lines'}, ${(ticks / 60).toFixed(2)} s, ${run.deaths} deaths, Gear line ${run.laundryLineCut ? 'cut' : 'intact'}, Gear ${run.gears.has(def.code) ? 'found' : 'missed'}`,
  )
}

// The rails carry her across the widest gap only after Rose Chapel: the
// same walk at the roof row drops her without it.
const widest = L.gaps.reduce((a, b) => (b.to - b.from > a.to - a.from ? b : a))
for (const powered of [false, true]) {
  const run = fromMap(powered, 3)
  run.hero.x = (widest.from - 1.5) * TILE
  run.hero.y = L.row * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.equal(feetRow(run), L.row)
  for (
    let i = 0;
    i < 200 && modeOf(run) === 'play' && run.hero.x < (widest.to + 2.5) * TILE;
    i++
  )
    frame(run, ['right'])
  if (powered) {
    assert.equal(modeOf(run), 'play')
    assert.equal(feetRow(run), L.row)
  } else {
    for (let i = 0; i < 100 && modeOf(run) === 'play'; i++) frame(run)
    assert.equal(modeOf(run), 'dying')
  }
}

// The drying loft: down on the chimney-ledge pipe, collect the washing,
// and back out through the return pipe onto the ledge.
{
  const run = fromMap(false, 3)
  run.hero.x = (L.loft.pipeCol + 0.5) * TILE - 0
  run.hero.y = (ledge.row - 2) * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 12; i++) frame(run)
  assert.equal(feetRow(run), ledge.row - 2, 'on the loft pipe')
  frame(run, [], ['down'])
  for (let i = 0; i < 60; i++) frame(run)
  assert.ok(run.hero.y < L.loft.bottom * TILE, 'inside the drying loft')
  assert.equal(feetRow(run), L.loft.bottom - 2, 'on the return pipe')
  assert.ok(Math.abs(run.hero.x - (L.loft.exitCol + 0.5) * TILE) < TILE)
  const before = run.tokens
  for (let i = 0; i < 240; i++) frame(run, ['right'])
  assert.equal(feetRow(run), L.loft.bottom, 'down on the loft floor')
  assert.ok(run.tokens >= before + 8, 'collected the washing-line tokens')
  walkTo(run, L.loft.exitCol + 3)
  assert.ok(jumpTo(run, L.loft.exitCol + 0.5, L.loft.bottom - 2))
  frame(run, [], ['down'])
  for (let i = 0; i < 60; i++) frame(run)
  assert.ok(run.hero.y > L.loft.bottom * TILE, 'back out on the roof side')
  assert.equal(feetRow(run), ledge.row - 2, 'standing on the loft pipe')
}

console.log(
  'Save the Plumber Laundry Line Leap layout, rails, tower and loft: ok',
)

// Isolated rooftop witnesses: the same fixed target can be escaped by
// ordinary directional input, or will catch a heroine who stands still.
for (const dodge of [false, true]) {
  const run = fromMap(false, 3)
  run.hero.x = (LAUNDRY_DRAGON.from + 1.5) * TILE
  run.hero.y = L.row * TILE - HERO_TALL
  run.hero.vx = run.hero.vy = 0
  frame(run)
  assert.ok(run.laundryDive)
  assert.ok(run.scrollRail !== null)
  const target = run.laundryDive!.x
  // Entry immunity is allowed to elapse before the second dive.
  for (let i = 0; i < LAUNDRY_DRAGON.tell + LAUNDRY_DRAGON.dive + 2; i++)
    frame(run, dodge && i < 18 ? ['right'] : [])
  assert.equal(run.laundryDives, 1)
  assert.equal(run.laundryDodges, dodge ? 1 : 0)
  assert.ok(run.gear?.hanging, 'a dive away from the Gear line leaves it')
  assert.equal(run.laundryLineCut, false)
  assert.ok(
    dodge ? Math.abs(run.hero.x - target) >= LAUNDRY_DRAGON.radius : true,
  )
}
console.log(
  'Laundry dragon: closing canopy, fixed dive target and real-input dodge',
)

// Secret: the Gear hangs from a lone washing line high over the last roof.
// It is out of reach of an ordinary jump; a dragon dive struck under the
// line cuts it, and the Gear drops onto the roof ahead of her.
const gearLine = L.gearLine
const lastRoof = L.roofs[L.roofs.length - 1]!
const gearSpawns = stage.spawns.filter((s) => s.kind === 'gear')
assert.deepEqual(
  gearSpawns.map(({ col, row }) => ({ col, row })),
  [{ col: gearLine.gearCol, row: gearLine.row + 1 }],
)
assert.ok(gearLine.from >= lastRoof.from && gearLine.to < L.goal)
assert.ok(
  gearLine.from >= LAUNDRY_DRAGON.from && gearLine.to < LAUNDRY_DRAGON.to,
)
for (let col = gearLine.from; col <= gearLine.to; col++)
  assert.equal(solid(col, gearLine.row), 0, 'the Gear line is not a ledge')
// The line is long enough that a heroine held at the scroll edge stays under
// it for a whole dive cycle.
const cycle = LAUNDRY_DRAGON.tell + LAUNDRY_DRAGON.dive + LAUNDRY_DRAGON.rest
assert.ok(((gearLine.to - gearLine.from) * TILE) / LAUNDRY_DRAGON.speed > cycle)
{
  // Unreachable: a full jump under the hanging Gear does not take it.
  const run = fromMap(false, 3)
  run.hero.x = (gearLine.gearCol + 0.5) * TILE
  run.hero.y = L.row * TILE - HERO_TALL
  run.hero.vx = run.hero.vy = 0
  frame(run)
  frame(run, ['a'], ['a'])
  let top = run.hero.y
  for (let i = 0; i < 40; i++) {
    frame(run, ['a'])
    top = Math.min(top, run.hero.y)
  }
  assert.ok(top < L.row * TILE - HERO_TALL - TILE * 2, 'she jumped')
  assert.ok(run.gear?.hanging, 'still hanging after the jump')
  assert.ok(!run.gears.has(def.code), 'the jump cannot reach the Gear')
}
{
  // Real-input lure: she stands under the line's near end as the canopy
  // closes, runs on with ordinary input, the dive cuts the line behind her
  // and she collects the falling Gear on the last roof.
  const run = fromMap(false, 3)
  run.hero.x = (gearLine.from + 1.5) * TILE
  run.hero.y = L.row * TILE - HERO_TALL
  run.hero.vx = run.hero.vy = 0
  frame(run)
  assert.ok(run.laundryDive, 'the canopy closes over her')
  const target = run.laundryDive!.x
  assert.ok(target >= gearLine.from * TILE && target < (gearLine.to + 1) * TILE)
  let cutAt = -1
  for (let i = 0; i < 240 && modeOf(run) === 'play'; i++) {
    frame(run, ['right'])
    if (cutAt < 0 && run.laundryLineCut) cutAt = i
    if (run.gears.has(def.code)) break
  }
  assert.ok(cutAt >= 0, 'the dive cut the Gear line')
  assert.equal(run.laundryDodges, 1, 'she outran the dive')
  assert.equal(run.deaths, 0)
  assert.ok(run.gears.has(def.code), 'Gear collected after the cut')
  assert.ok(run.gear?.taken)
  assert.ok(run.hero.x < L.goal * TILE, 'collected before the goal')
  console.log(
    `Laundry Gear: line cut ${cutAt} ticks after the tell, collected at col ${(run.hero.x / TILE).toFixed(1)}`,
  )
}
console.log('Laundry dragon: dive-cut Gear line secret')

// Set her down on the walking row at `col` and let her settle.
function onRoof(run: PlumberRun, col: number) {
  run.hero.x = (col + 0.5) * TILE
  run.hero.y = L.row * TILE - HERO_TALL
  run.hero.vx = run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.equal(feetRow(run), L.row)
}

// Wildwater, Washday Wind: the Wild Tap on roof 1 inflates the washing into
// a chain of floating sails. Bouncing sail to sail with ordinary inputs
// carries her over the next wide gaps to a Pearl no roof jump reaches.
{
  const wild = def.wildwater!
  const W = L.washday
  assert.equal(wild.name, 'Washday Wind')
  assert.deepEqual(wild.tap, W.tap)
  assert.deepEqual(wild.pearl, W.pearl)
  assert.deepEqual(wild.washdayWind?.sails, W.sails)
  const tapRoof = L.roofs[1]!
  assert.ok(W.tap.col > tapRoof.from && W.tap.col < tapRoof.to)
  assert.equal(W.tap.row, L.row, 'the tap stands on the walking row')
  assert.ok(W.sails.length >= 5, `${W.sails.length} sails`)
  assert.ok(
    W.sails[0]!.col > L.gaps[1]!.from && W.sails[0]!.col < L.gaps[1]!.to,
  )
  assert.ok(
    W.sails.some((s) => s.col >= L.gaps[3]!.from && s.col <= L.gaps[3]!.to),
    'the chain reaches the third wide gap',
  )
  assert.ok(W.pearl.col < LAUNDRY_DRAGON.from, 'well before the dragon')

  const run = fromMap(false, 3)
  assert.equal(run.springs.filter((s) => s.sail).length, 0, 'no sails yet')
  onRoof(run, tapRoof.from + 2)
  walkTo(run, W.tap.col + 0.5)
  frame(run, [], ['x'])
  assert.ok(run.wildwaterActive, 'turn the rooftop Wild Tap')
  const sails = run.springs.filter((spring) => spring.sail)
  assert.equal(sails.length, W.sails.length, 'the washing inflates')
  // A run-up to the roof edge, then one jump onto the first sail.
  walkTo(run, tapRoof.to - 1)
  assert.equal(feetRow(run), L.row)
  let peakFeet = Infinity
  for (const [index, sail] of sails.entries()) {
    let bounced = false
    for (let tick = 0; tick < 160 && run.mode === 'play'; tick++) {
      const error = sail.x - run.hero.x - run.hero.vx * 5
      const held: ArcadeButton[] = ['a']
      if (error > 3) held.push('right')
      if (error < -3) held.push('left')
      frame(run, held, index === 0 && tick === 0 ? ['a'] : [])
      peakFeet = Math.min(peakFeet, run.hero.y + HERO_TALL)
      if (sail.squash === 12 && run.hero.vy < 0) {
        bounced = true
        break
      }
    }
    assert.ok(bounced, 'bounced off sail ' + index)
  }
  const pearlX = (W.pearl.col + 0.5) * TILE
  for (let i = 0; i < 120 && run.mode === 'play' && run.wildwaterActive; i++) {
    const error = pearlX - run.hero.x - run.hero.vx * 5
    frame(run, error > 3 ? ['right'] : error < -3 ? ['left'] : [])
  }
  assert.ok(run.pearls.has(def.code), 'Washday Wind Pearl collected')
  assert.equal(run.wildwaterActive, false)
  assert.ok(!run.springs.some((spring) => spring.sail), 'the sails fold')
  for (let i = 0; i < 200 && run.mode === 'play' && !run.ground; i++) frame(run)
  assert.equal(run.mode, 'play')
  assert.equal(run.deaths, 0)
  console.log(
    `Washday Wind: ${sails.length} sails bounced, Pearl at col ${W.pearl.col}, she landed on row ${feetRow(run)}`,
  )
}
{
  // Out of reach without the sails: a full roof jump under the Pearl peaks
  // below it, so the Wildwater is the only way up.
  const run = fromMap(false, 3)
  const W = L.washday
  const roof = L.roofs.find((r) => W.pearl.col >= r.from && W.pearl.col <= r.to)
  const standCol = roof ? W.pearl.col + 0.5 : L.gaps[3]!.to + 2.5
  run.hero.x = standCol * TILE
  run.hero.y = L.row * TILE - HERO_TALL
  run.hero.vx = run.hero.vy = 0
  frame(run)
  frame(run, ['a'], ['a'])
  let top = run.hero.y
  for (let i = 0; i < 40; i++) {
    frame(run, ['a'])
    top = Math.min(top, run.hero.y)
  }
  const pearlY = W.pearl.row * TILE - 10
  assert.ok(top + HERO_TALL / 2 - pearlY > 18 + TILE, 'jump peaks below it')
}
{
  // A fall ends the Wildwater: the sails fold back onto the lines.
  const run = fromMap(false, 3)
  onRoof(run, L.roofs[1]!.from + 2)
  walkTo(run, L.washday.tap.col + 0.5)
  frame(run, [], ['x'])
  assert.ok(run.springs.some((spring) => spring.sail))
  run.hero.x = (L.gaps[1]!.from + 4.5) * TILE
  run.hero.y = (L.row + 1) * TILE
  run.hero.vx = run.hero.vy = 0
  for (let i = 0; i < 200 && run.mode === 'play'; i++) frame(run)
  assert.notEqual(run.mode, 'play')
  for (let i = 0; i < 400 && run.mode !== 'play'; i++) frame(run)
  assert.equal(run.wildwaterActive, false)
  assert.ok(!run.springs.some((spring) => spring.sail), 'folded on a death')
}
console.log('Laundry Wildwater: Washday Wind sails and Pearl')

// Neither reaching the goal below the line nor an ordinary chase dodge
// substitutes for three successful consecutive dodges on the final line.
{
  const run = fromMap(true, 3)
  onRoof(run, L.goal)
  for (let i = 0; i < 120; i++) frame(run)
  assert.equal(modeOf(run), 'play', 'goal remains locked without the Test')
  assert.equal(run.laundryTestDodges, 0)
  walkTo(run, L.testLine.to + 2.5)
  assert.ok(jumpTo(run, L.testLine.to - 2.5, L.testLine.row))
  for (let i = 0; i < 180 && !run.laundryDive; i++) frame(run)
  assert.ok(run.laundryDive)
  const target = run.laundryDive!.x / TILE
  walkTo(run, target - 4)
  for (let i = 0; i < 100 && run.laundryDive; i++) frame(run)
  assert.equal(run.laundryTestDodges, 1)
  // Stepping off the line forfeits the incomplete Test.
  walkTo(run, L.testLine.to + 2.5)
  for (let i = 0; i < 60; i++) frame(run)
  assert.equal(run.laundryTestDodges, 0)
  assert.equal(modeOf(run), 'play')
}
console.log('Laundry final Test: three line dodges required, no roof bypass')

// Exact keeper provenance and display geometry are independent of physics.
{
  const expected = {
    laundryRooftops: [84058, 290348, 'laundry-line-rooftops'],
    laundryDryingLoft: [84059, 290349, 'laundry-drying-loft'],
    laundryWashingLine: [84060, 290350, 'laundry-washing-line'],
    laundryFloatingSail: [84061, 290351, 'laundry-floating-sail'],
  } as const
  assert.deepEqual(
    Object.keys(LAUNDRY_DELIVERY_CANDIDATES),
    Object.keys(expected),
  )
  for (const [name, [job, image, slug]] of Object.entries(expected)) {
    const key = name as keyof typeof expected
    const keeper = LAUNDRY_DELIVERY_CANDIDATES[key]
    assert.deepEqual(keeper, {
      job,
      image,
      path: `/images/arcade/save-the-plumber/props/${slug}.webp`,
    })
    assert.equal(PLUMBER_DELIVERY_ART[key], keeper)
    assert.ok(!parsePlumberKeeperKeys(undefined).includes(key))
  }
  assert.equal(laundryArt('7-4'), null, 'castle is not laundry')
  assert.equal(laundryArt(def.code), LAUNDRY_ART)
  assert.equal(laundryBackdropArt(def.code, false), LAUNDRY_ART.roofs)
  assert.equal(laundryBackdropArt(def.code, true), LAUNDRY_ART.loft)
  assert.equal(laundryBackdropArt('7-4', true), null)
  for (const inLoft of [false, true]) {
    const lines = inLoft ? L.loft.lines : [...L.lines, L.testLine]
    assert.deepEqual(
      laundryLineSlots(inLoft),
      lines.map(({ from, to, row }) => ({
        x: from * TILE,
        y: row * TILE + 2,
        w: (to - from + 1) * TILE,
        h: TILE,
      })),
    )
  }
  console.log('Laundry Line Leap reviewed art keepers: OK')
}
