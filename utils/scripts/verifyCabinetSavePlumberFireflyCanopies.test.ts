// Save the Plumber 3-3 Firefly Canopies (conductor save-the-plumber t-043,
// GEN2-WORLDS 3-3): the dark Gen-1 spine extended into a five-minute
// expedition. Swarms of exactly three fireflies light the true path and a
// swarm of four marks a pit. Its beats: the treehouse village linked by
// ziplines (sub), the lantern bridge (mid checkpoint), the dark canopy drop
// whose moss lantern is the Golden Gear's tell, Lights On waking the sleeping
// spring hares, the false-swarm crossing (Test) and the blue firefly that
// leads up through the leaf roof to the treetop Bypass Valve (secret, to
// sky-2). Every beat is driven by real button frames from the 3-3 map node:
// no teleport, fixture or injected clear.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  CANOPY_DROP,
  CANOPY_EXPEDITION,
  CANOPY_LENGTH,
  CANOPY_START,
  CANOPY_TREEHOUSES,
  CANOPY_TREETOP,
  CANOPY_VILLAGE,
  CANOPY_ZIPLINES,
  FALSE_SWARM_CROSSING,
  LANTERN_BRIDGE,
  LIGHTS_ON_HARES,
  SOLID_LEDGE,
  TILE,
  canopyCol,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import type { PlumberRun } from '../arcade/games/savePlumberPreview'
import { createSavePlumberPreview } from '../arcade/games/savePlumberPreview'
import {
  OVERWORLD,
  SECRET_EXITS_READY,
  mapNode,
  nodeBuilt,
  nodeReachable,
  stageNode,
  stepFrom,
  worldCompletion,
} from '../arcade/games/savePlumberOverworld'
import { emptyInput, type InputFrame } from '../arcade/types'
import {
  dropForCanopyGear,
  feetRow,
  followBlueFirefly,
  followSwarms,
  climbLightsOn,
  frame,
  pilotUntil,
  walkTo,
} from './savePlumberCanopiesRoute'

const index = CAMPAIGN.findIndex((course) => course.code === '3-3')
const def = CAMPAIGN[index]!
const stage = parseStage(def)
const flat = def.rows.join('')
const cell = (col: number, row: number) => def.rows[row]![col]!
const open = (col: number, from: number) => {
  for (let row = from; row < 24; row++) if (cell(col, row) !== '.') return false
  return true
}

// Authored spine: the Gen-1 course with the expedition spliced in before its
// last clearing; one start, one goal, one Gear, checkpoints at the old
// clearing, the lantern bridge (mid) and the false-swarm crossing.
assert.equal(def.name, 'Firefly Canopies')
assert.equal(def.dark, true)
assert.equal(stage.cols, 372 + CANOPY_LENGTH)
assert.ok(def.rows.every((line) => line.length === stage.cols))
assert.equal(flat.split('@').length - 1, 1, 'one start')
assert.equal(flat.split('G').length - 1, 1, 'one goal')
assert.equal(flat.split('*').length - 1, 1, 'one Golden Gear')
assert.equal(cell(canopyCol(367), 20), 'G', 'the goal moved past the splice')
for (let row = 0; row < 24; row++)
  assert.equal(
    def.rows[row]!.slice(CANOPY_START, CANOPY_START + CANOPY_LENGTH),
    CANOPY_EXPEDITION.rows[row],
  )
const checkpoints = stage.spawns.filter((spawn) => spawn.kind === 'checkpoint')
assert.deepEqual(
  checkpoints.map((flag) => flag.col).sort((a, b) => a - b),
  [115, LANTERN_BRIDGE.checkpoint.col, FALSE_SWARM_CROSSING.checkpoint.col],
)
const middle = stage.cols / 2
assert.ok(
  Math.abs(LANTERN_BRIDGE.checkpoint.col - middle) < stage.cols * 0.15,
  'the lantern bridge is the mid checkpoint',
)

// Fireflies: every swarm of three in the expedition hovers over footing a few
// rows below it; every swarm of four hovers over a pit with nothing under it.
const swarms = def.fireflies!
const expedition = swarms.filter(
  (swarm) =>
    swarm.col >= CANOPY_START && swarm.col < CANOPY_START + CANOPY_LENGTH,
)
const threes = expedition.filter((swarm) => swarm.count === 3)
const fours = expedition.filter((swarm) => swarm.count === 4)
assert.ok(threes.length >= 50, `${threes.length} guiding swarms of three`)
assert.ok(fours.length >= 10, `${fours.length} false swarms of four`)
for (const swarm of threes) {
  let footing = false
  for (let row = swarm.row + 1; row <= swarm.row + 4; row++)
    if (cell(swarm.col, row) !== '.' && cell(swarm.col, row) !== 'o')
      footing = true
  assert.ok(
    footing,
    `a swarm of three at ${swarm.col},${swarm.row} lights footing`,
  )
}
for (const swarm of fours)
  assert.ok(
    open(swarm.col, swarm.row),
    `a swarm of four at ${swarm.col} marks a pit`,
  )

// The false-swarm crossing: stepping stones over an open chasm, each under a
// swarm of three; at three forks a swarm of four hovers straight ahead where
// the rhythm promises a stone, and there is none.
const crossing = FALSE_SWARM_CROSSING
for (let col = crossing.from; col <= crossing.to; col++)
  for (let row = 19; row < 24; row++)
    assert.equal(cell(col, row), '.', 'the crossing chasm is open')
for (const stone of crossing.stones) {
  assert.equal(cell(stone.col, stone.row), 'B')
  assert.ok(
    swarms.some(
      (s) => s.count === 3 && s.col === stone.col && s.row === stone.row - 3,
    ),
  )
}
for (const lure of crossing.lures) {
  assert.ok(
    swarms.some(
      (s) => s.count === 4 && s.col === lure.col && s.row === lure.row - 2,
    ),
  )
  assert.ok(open(lure.col, lure.row - 1), 'nothing under the false swarm')
}

// The treehouse village: six houses on trunks over an open ravine, each
// with a landing deck, a branch and a top deck, linked by downhill ziplines
// from each top deck's handle to the next landing (the last to the far bank).
for (
  let col = CANOPY_VILLAGE.ravine.from;
  col <= CANOPY_VILLAGE.ravine.to;
  col++
)
  assert.notEqual(cell(col, 21), '#', 'the village ravine has no floor')
assert.deepEqual(def.ziplines, CANOPY_ZIPLINES)
assert.equal(CANOPY_ZIPLINES.length, 6)
CANOPY_TREEHOUSES.forEach((house, i) => {
  const line = CANOPY_ZIPLINES[i]!
  assert.equal(cell(house.landing.from, house.landing.row), '=')
  assert.equal(cell(house.top.to, house.top.row), '=')
  assert.equal(cell(house.trunk.from, 23), 'B', 'a trunk stands in the ravine')
  assert.deepEqual(line.from, { col: house.top.to, row: house.top.row - 2 })
  assert.ok(line.to.row > line.from.row, 'every zipline runs downhill')
  assert.ok(line.to.col > line.from.col + 12, 'and spans the ravine')
  const end = Math.min(line.to.col - 1, CANOPY_VILLAGE.ravine.to + 1)
  for (let col = line.from.col + 2; col < end; col++)
    assert.ok(open(col, 21), 'nothing but ravine under the cable')
})

// The dark canopy drop: a leaf deck spans a ravine, holed twice. Under the
// first hole, off to the right, a ledge holds a resting moss lantern (the
// tell) and the Golden Gear, well out of reach of either bank; a springstep
// at its end bounces her back up through the second hole.
const drop = CANOPY_DROP
for (let col = drop.ravine.from; col <= drop.ravine.to; col++)
  assert.ok(
    col >= drop.ledge.from && col <= drop.ledge.to ? true : open(col, 16),
  )
assert.equal(cell(drop.hole.from, drop.deck.row), '.')
assert.equal(cell(drop.hole.from - 1, drop.deck.row), 'B')
assert.equal(cell(drop.lantern.col, drop.lantern.row), '{')
assert.equal(cell(drop.gear.col, drop.gear.row), '*')
assert.equal(cell(drop.spring.col, drop.spring.row), 's')
assert.ok(drop.ledge.from - drop.ravine.from > 12, 'far from the near bank')
assert.ok(drop.ravine.to - drop.ledge.to > 12, 'far from the far bank')
assert.ok(drop.ledge.from > drop.hole.to, 'a straight drop misses the ledge')

// The treetop: a leaf roof with one gap over two hidden branches, and the
// Bypass Valve on the crown above it.
const top = CANOPY_TREETOP
assert.deepEqual(def.secretExit, top.valve)
for (let col = top.roof.from; col <= top.roof.to; col++)
  assert.equal(
    cell(col, top.roof.row),
    col >= top.roof.gap.from && col <= top.roof.gap.to ? '.' : 'B',
  )
for (const branch of top.branches)
  for (let col = branch.from; col <= branch.to; col++)
    assert.equal(cell(col, branch.row), '=')
assert.equal(cell(top.valve.col, top.crown.row), '=')
const blue = swarms.filter((swarm) => swarm.blue)
assert.equal(blue.length, 1, 'one blue firefly')
assert.equal(blue[0]!.count, 1)
assert.deepEqual(blue[0]!.trail!.at(-1)!.col, top.valve.col)

// Lights On wakes the sleeping hares on the hidden treehouse steps.
assert.deepEqual(def.wildwater!.hares, LIGHTS_ON_HARES)

// The sky-2 spout is wired like 2-h's lighthouse spout to sky-1.
const paths = OVERWORLD.flatMap((world) => world.paths)
const spout = paths.find((p) => p.from === '3-3' && p.to === 'sky-2')!
const lamp = paths.find((p) => p.from === '2-h' && p.to === 'sky-1')!
assert.deepEqual(spout.unlock, { node: '3-3', exit: 'secret' })
assert.deepEqual(lamp.unlock, { node: '2-h', exit: 'secret' })
assert.equal(spout.warp, 'up')
assert.equal(spout.warp, lamp.warp)
assert.equal(stageNode('3-3')?.id, '3-3')
assert.ok(mapNode('3-3')?.secretExit)
assert.ok(SECRET_EXITS_READY.has('3-3'))
assert.ok(!nodeBuilt(mapNode('sky-2')), 'sky-2 itself is not built yet')

const options = (resume?: unknown) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  ...(resume ? { resume } : {}),
})
function press(run: PlumberRun, button: 'a' | 'start' | 'up' | 'down') {
  const input = emptyInput()
  input.pressed[button] = true
  run.update(input)
}
const prior = [
  ...['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle'],
  ...['2-1', '2-3', '2-2', '2-h', '2-4', '2-f', '2-castle'],
  ...['3-1', '3-2', '3-h'],
]
/** A save standing on the 3-3 node; Start, A and A, A play the course. */
function enterFromNode() {
  const run = createSavePlumberPreview(
    options({
      v: 3,
      active: 0,
      slots: [
        {
          heroine: 3,
          stage: index,
          node: '3-3',
          done: prior,
          score: 0,
          lives: 5,
          tokens: 0,
        },
        null,
        null,
      ],
    }),
  )
  press(run, 'start')
  press(run, 'a')
  assert.equal(run.mode, 'map')
  assert.equal(run.mapNodeId, '3-3')
  assert.ok(!nodeReachable('sky-2', run.progress), 'sky-2 starts locked')
  press(run, 'a')
  press(run, 'a')
  assert.equal(run.mode, 'play')
  assert.equal(run.stage.code, '3-3')
  assert.ok(run.darknessActive)
  return run
}
function toMap(run: PlumberRun) {
  for (let i = 0; i < 2000 && String(run.mode) !== 'map'; i++) {
    if (String(run.mode) === 'victory' && run.modeTimer < 400) press(run, 'a')
    else run.update(emptyInput())
  }
  for (let i = 0; i < 200 && (run.mapWalk || run.mapRevealTimer); i++)
    run.update(emptyInput())
  assert.equal(run.mode, 'map')
}
const pilot = (run: PlumberRun) =>
  (run as unknown as { pilotInput(): InputFrame }).pilotInput()

// 1. The expert main route: the pilot's button frames walk the groves, climb
// the treehouses and ride every zipline, cross the lantern bridge past its
// checkpoint, and the firefly reader takes the false-swarm crossing by its
// swarms of three, then on to the goal.
{
  const run = enterFromNode()
  const start = run.tick
  const rode = new Set<number>()
  let zipTicks = 0
  let crossing = null as ReturnType<typeof followSwarms> | null
  let bridgeFlag = false
  for (let i = 0; i < 40000; i++) {
    if (run.mode === 'clear' || run.mode === 'over') break
    if (run.mode !== 'play') {
      run.update(emptyInput())
      continue
    }
    if (run.zip) {
      rode.add(run.zip.line)
      zipTicks++
    }
    if (
      !crossing &&
      run.ground &&
      run.hero.x > (FALSE_SWARM_CROSSING.from - 1) * TILE &&
      run.hero.x < FALSE_SWARM_CROSSING.from * TILE
    ) {
      crossing = followSwarms(run, 3)
      continue
    }
    run.update(pilot(run))
    if (run.checkpoint.x === LANTERN_BRIDGE.checkpoint.col * TILE + TILE / 2)
      bridgeFlag = true
  }
  assert.equal(
    run.mode,
    'clear',
    'cleared at column ' + Math.round(run.hero.x / TILE),
  )
  assert.equal(run.clearedExit, 'normal')
  const seconds = (run.tick - start) / 60
  assert.deepEqual(
    [...rode].sort(),
    CANOPY_ZIPLINES.map((_, i) => i),
    'rode every zipline',
  )
  assert.ok(zipTicks > 120)
  assert.ok(bridgeFlag, 'the lantern bridge checkpoint caught her')
  assert.ok(crossing && !crossing.fell, 'crossed by the swarms of three')
  assert.ok(crossing!.hops.every((hop) => hop.count === 3))
  assert.ok(crossing!.hops.length >= FALSE_SWARM_CROSSING.stones.length - 1)
  assert.equal(run.deaths, 0, 'no deaths on the expert route')
  assert.ok(seconds >= 255 && seconds <= 305, `expert route ${seconds}s`)
  toMap(run)
  assert.ok(run.done.has('3-3'))
  assert.ok(!run.secrets.has('3-3'))
  assert.ok(nodeReachable('3-f', run.progress))
  assert.ok(
    !nodeReachable('sky-2', run.progress),
    'the goal does not open sky-2',
  )
  console.log(
    'Firefly Canopies 3-3 real-input expert clear:',
    JSON.stringify({
      seconds: Math.round(seconds * 10) / 10,
      deaths: run.deaths,
      ziplines: rode.size,
      zipTicks,
      crossingHops: crossing!.hops.length,
      tokens: run.tokens,
    }),
  )
}

// 2. The Test: following the swarm of four at the first fork drops her into
// the chasm; she respawns at the crossing checkpoint and the swarms of three
// carry her over.
{
  const run = enterFromNode()
  pilotUntil(
    run,
    () =>
      run.ground &&
      run.hero.x > (FALSE_SWARM_CROSSING.from - 1) * TILE &&
      run.hero.x < FALSE_SWARM_CROSSING.from * TILE,
  )
  assert.equal(run.mode, 'play')
  assert.equal(
    run.checkpoint.x,
    FALSE_SWARM_CROSSING.checkpoint.col * TILE + TILE / 2,
    'the crossing checkpoint is reached on the near bank',
  )
  const deaths = run.deaths
  const lured = followSwarms(run, 4)
  assert.ok(lured.fell, 'the swarm of four leads into the pit')
  const lure = lured.hops.at(-1)!
  assert.equal(lure.count, 4)
  assert.equal(lure.col, FALSE_SWARM_CROSSING.lures[0]!.col)
  assert.ok(lured.hops.slice(0, -1).every((hop) => hop.count === 3))
  for (let i = 0; i < 200 && run.mode !== 'play'; i++) run.update(emptyInput())
  assert.equal(run.deaths, deaths + 1)
  assert.equal(run.mode, 'play')
  assert.ok(
    Math.abs(
      run.hero.x - (FALSE_SWARM_CROSSING.checkpoint.col * TILE + TILE / 2),
    ) < 2,
    'respawned at the crossing checkpoint',
  )
  pilotUntil(run, () => run.ground, 60)
  walkTo(run, FALSE_SWARM_CROSSING.from - 1)
  const safe = followSwarms(run, 3)
  assert.ok(!safe.fell, 'the swarms of three are safe')
  assert.ok(run.hero.x > FALSE_SWARM_CROSSING.farBank * TILE)
  console.log(
    'Firefly Canopies false-swarm crossing:',
    JSON.stringify({ lured: lured.hops.length, safe: safe.hops.length }),
  )
}

// 3. The Gear: the moss lantern's glow under the first hole is the tell.
// Stepping off without steering falls past it into the ravine; stepping off
// toward the glow lands on the ledge with the Gear, and the springstep
// bounces her back onto the deck. The course still clears with the Gear kept.
{
  const blind = enterFromNode()
  const before = blind.deaths
  const straight = dropForCanopyGear(blind, false)
  assert.equal(straight.landed, null, 'a blind drop misses the ledge')
  for (let i = 0; i < 200 && blind.mode !== 'play'; i++)
    blind.update(emptyInput())
  assert.equal(blind.deaths, before + 1)

  const run = enterFromNode()
  const lit = (
    run as unknown as {
      lanternGlows(): { x: number; y: number; r: number }[]
    }
  ).lanternGlows()
  assert.ok(
    lit.some(
      (glow) =>
        Math.abs(glow.x - (drop.lantern.col * TILE + TILE / 2)) < 2 &&
        glow.r > 2 * TILE,
    ),
    'the resting moss lantern glows under the deck',
  )
  const dropped = dropForCanopyGear(run)
  assert.equal(dropped.landed, drop.ledge.row, 'the ledge caught her')
  assert.ok(run.gears.has('3-3'), 'Golden Gear')
  assert.ok(dropped.bounced, 'the springstep bounced her')
  assert.equal(dropped.back, drop.deck.row, 'back up on the leaf deck')
  assert.ok(run.hero.x > (drop.exit.to + 1) * TILE)
  pilotUntil(run, () => run.mode !== 'play', 40000)
  assert.equal(run.mode, 'clear')
  assert.equal(run.deaths, 0)
  toMap(run)
  assert.ok(run.gears.has('3-3'))
  const reload = createSavePlumberPreview(options(run.save))
  assert.ok(reload.gears.has('3-3'), 'the Gear is kept on the file')
  console.log('Firefly Canopies canopy-drop Gear: OK')
}

// 4. Lights On: in the sealed treehouse the tap lights the whole course,
// raises the hidden steps and wakes the sleeping spring hares, which were
// nowhere before. A hare's back springs her up to the Pearl; the Pearl puts
// the lights out and the hares back to sleep.
{
  const run = enterFromNode()
  const lights = def.wildwater!
  walkTo(run, 8.5)
  frame(run, [], ['down'])
  assert.ok(run.activePipeRoom)
  walkTo(run, lights.tap.col + 0.5)
  const hares = () =>
    run.foes.filter((foe) => foe.kind === 'spring-hare' && foe.state !== 'gone')
  const before = hares().length
  frame(run, [], ['x'])
  assert.ok(run.wildwaterActive)
  assert.equal(run.darknessActive, false, 'every firefly ignites: no darkness')
  for (const step of lights.steps)
    assert.equal(run.solidAt(step.from, step.row), SOLID_LEDGE)
  const woken = hares().slice(before)
  assert.equal(woken.length, LIGHTS_ON_HARES.length, 'the hares wake')
  woken.forEach((hare, i) => {
    assert.equal(hare.x, (LIGHTS_ON_HARES[i]!.col + 0.5) * TILE)
    assert.equal(hare.y, (LIGHTS_ON_HARES[i]!.row + 1) * TILE)
  })
  const sleptAt = woken.map((hare) => ({ x: hare.x, y: hare.y }))
  let roused = false
  const watchHares = () => {
    if (woken.some((hare, i) => hare.y < sleptAt[i]!.y - TILE)) roused = true
  }
  for (let i = 0; i < 40; i++) {
    frame(run)
    watchHares()
  }
  assert.ok(roused, 'the woken hares leap')
  const stomp = climbLightsOn(run, lights.steps, lights.pearl)
  assert.equal(run.deaths, 0)
  assert.ok(run.pearls.has('3-3'), 'Lights On Pearl')
  assert.equal(run.wildwaterActive, false)
  assert.ok(run.darknessActive, 'dark again')
  assert.equal(hares().length, before, 'the hares sleep again')
  for (const step of lights.steps)
    assert.equal(run.solidAt(step.from, step.row), 0)
  console.log('Firefly Canopies Lights On hares:', JSON.stringify(stomp))
}

// 5. The secret: the single blue firefly leads her up the hidden branches and
// through the gap in the leaf roof, off the top of the screen, to the treetop
// Bypass Valve. Down there clears by the secret exit and opens the sky-2
// spout; 3-3 itself stays uncleared.
{
  const run = enterFromNode()
  const led = followBlueFirefly(run)
  assert.ok(
    led.pathCamera >= (top.valve.row + 1) * TILE,
    'from the path the treetop valve is above the top of the screen',
  )
  assert.ok(
    led.pathCamera < top.roof.row * TILE,
    'while the leaf roof is in view',
  )
  assert.ok(
    led.landings.every(Boolean),
    'every branch the firefly lit held her',
  )
  assert.deepEqual(
    led.steps,
    [1, 2, 3, 5, 5],
    'the firefly flitted ahead at every move',
  )
  assert.equal(run.mode, 'clear', 'Down at the valve takes the secret exit')
  assert.equal(run.clearedExit, 'secret')
  toMap(run)
  assert.ok(run.secrets.has('3-3'))
  assert.ok(!run.done.has('3-3'))
  assert.ok(nodeReachable('sky-2', run.progress), 'the treetop spout opens')
  assert.equal(stepFrom('3-3', 'up', run.progress)?.to.id, 'sky-2')
  assert.equal(worldCompletion(3, run.progress).secretsFound, 1)
  const reload = createSavePlumberPreview(options(run.save))
  assert.ok(reload.secrets.has('3-3'))
  assert.ok(nodeReachable('sky-2', reload.progress))
  console.log('Firefly Canopies treetop secret:', JSON.stringify(led))
}

// 6. The mid checkpoint: falling through a break in the lantern bridge after
// its tower respawns her on the tower.
{
  const run = enterFromNode()
  const tower = LANTERN_BRIDGE.checkpoint.col * TILE + TILE / 2
  pilotUntil(run, () => run.checkpoint.x === tower)
  assert.equal(run.mode, 'play')
  const gap = LANTERN_BRIDGE.breaks[1]
  walkTo(run, gap.from - 0.2)
  for (let i = 0; i < 200 && run.mode === 'play'; i++) frame(run, ['right'])
  assert.notEqual(run.mode, 'play', 'the break drops her into the chasm')
  for (let i = 0; i < 200 && run.mode !== 'play'; i++) run.update(emptyInput())
  assert.equal(run.mode, 'play')
  assert.ok(Math.abs(run.hero.x - tower) < 2, 'respawned on the bridge tower')
  assert.equal(feetRow(run), LANTERN_BRIDGE.tower.top)
  console.log('Firefly Canopies lantern bridge checkpoint: OK')
}
