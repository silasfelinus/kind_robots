// Save the Plumber springfruit (conductor save-the-plumber t-005, GEN2-WORLDS.md
// world 3: "Bounce on springfruit", "Carry fruit to the switches"). Played
// through the real update loop: walking past a fruit does nothing, dropping
// onto it bounces her far higher than a jump, X lifts and tosses it, Down+X
// sets it at her feet, a fruit at rest weighs a scale plate, a hit drops it,
// one lost down a pit grows back home, and the Rootcellar tunnel now opens for
// a solo player who carries its fruit onto the plate. Apricot Slope's picker's
// ladder climbs from the mid checkpoint to a one-visit canopy shelf, and its
// canopy crown Gear is reached only by a chain of three springfruit.
import assert from 'node:assert/strict'
import {
  HARVEST_CANOPY_ROWS,
  HARVEST_DROP_FRAMES,
  HARVEST_FRUIT,
  HARVEST_PERIOD_FRAMES,
  HERO_TALL,
  PlumberRun,
} from '../arcade/games/savePlumberPreview'
import {
  APRICOT_CROWN,
  APRICOT_GROVE,
  CAMPAIGN,
  enclosedPipeRooms,
  ROOTCELLAR,
  SOLID_LADDER,
  SOLID_SLUICE,
  STAGE_GLYPHS,
  TILE,
  parseStage,
  type StageDef,
} from '../arcade/games/savePlumberLevels'
import { MAKER_TILES } from '../arcade/games/savePlumberMaker'
import { emptyInput, type ArcadeButton } from '../arcade/types'

const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}
const COLS = 60
const FLOOR = 21 * TILE
const SLUICE = 30

function lab(
  fruit: number,
  extra: (line: string[], row: number) => void = () => {},
): StageDef {
  const rows: string[] = []
  for (let row = 0; row < 24; row++) {
    const line = Array.from({ length: COLS }, () => '.')
    if (row >= 21) line.fill('#')
    if (row === 20) {
      line[3] = '@'
      line[fruit] = 'x'
      line[COLS - 3] = 'G'
    }
    extra(line, row)
    rows.push(line.join(''))
  }
  return { code: '3-1', name: 'Springfruit lab', rows }
}

function labRun(def: StageDef) {
  const run = new PlumberRun(options, { customLevel: def })
  run.heroineSeed = 2
  for (let i = 0; i < 70; i++) run.update(emptyInput())
  assert.equal(run.mode, 'play')
  return run
}
function frame(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
}
function walkTo(run: PlumberRun, col: number, frames = 400) {
  const centre = col * TILE + TILE / 2
  for (let i = 0; i < frames; i++) {
    if (Math.abs(run.hero.x - centre) < 3) break
    frame(run, [run.hero.x < centre ? 'right' : 'left'])
  }
  for (let i = 0; i < 10; i++) frame(run)
}
function settle(run: PlumberRun, frames = 60) {
  for (let i = 0; i < frames; i++) frame(run)
}
/** The highest point (smallest y) her head reaches during one full jump. */
function peakOfJump(run: PlumberRun) {
  let peak = run.hero.y
  frame(run, ['a'], ['a'])
  for (let i = 0; i < 120; i++) {
    frame(run, ['a'])
    peak = Math.min(peak, run.hero.y)
  }
  return peak
}

// 0. The glyph parses and the Maker offers it.
assert.ok(STAGE_GLYPHS.includes('x'), 'the parser accepts x as springfruit')
assert.ok(MAKER_TILES.has('x'), 'the Maker palette offers springfruit')
assert.ok(
  parseStage(lab(20)).spawns.some((spawn) => spawn.kind === 'springfruit'),
)

// 1. Walking past does nothing; a plain jump is the baseline.
const plainPeak = (() => {
  const run = labRun(lab(20))
  assert.equal(run.fruits.length, 1)
  walkTo(run, 26)
  assert.ok(run.hero.x > 25 * TILE, 'she walks straight past the fruit')
  assert.equal(run.fruits[0]!.state, 'resting')
  return peakOfJump(run)
})()

// 2. Dropping onto it from above bounces her far higher than a jump.
{
  const run = labRun(lab(20))
  run.hero.x = 20 * TILE + TILE / 2
  run.hero.y = FLOOR - HERO_TALL - 48
  run.hero.vx = 0
  run.hero.vy = 0
  run.ground = false
  let peak = run.hero.y
  let bounced = false
  for (let i = 0; i < 120; i++) {
    frame(run, ['a'])
    if (run.hero.vy < -8) bounced = true
    peak = Math.min(peak, run.hero.y)
  }
  assert.ok(bounced, 'landing on springfruit launches her')
  assert.ok(
    peak < plainPeak - 32,
    `fruit bounce peak ${peak} clears a plain jump ${plainPeak} by two tiles`,
  )
  assert.equal(run.fruits[0]!.state, 'resting', 'the fruit stays put')
  assert.equal(run.hearts, 3)
}

// 3. X lifts it overhead, X tosses it ahead in an arc to land on the floor.
{
  const run = labRun(lab(20))
  walkTo(run, 18)
  assert.equal(run.facing, 1)
  frame(run, [], ['x'])
  assert.equal(run.heldFruit, run.fruits[0], 'X lifts the fruit')
  assert.equal(run.fruits[0]!.state, 'held')
  walkTo(run, 10)
  assert.equal(run.heldFruit, run.fruits[0], 'she carries it as she walks')
  assert.ok(run.fruits[0]!.y < run.hero.y + 2, 'it rides overhead')
  walkTo(run, 12)
  settle(run, 25)
  frame(run, [], ['x'])
  assert.equal(run.heldFruit, null)
  settle(run)
  const fruit = run.fruits[0]!
  assert.equal(fruit.state, 'resting')
  assert.equal(fruit.y, FLOOR, 'the tossed fruit comes to rest on the floor')
  assert.ok(
    fruit.x > run.hero.x + TILE * 2,
    'a toss carries it well ahead of her',
  )
}

// 4. Down+X sets it gently at her feet, and a wall stops a toss.
{
  const run = labRun(
    lab(20, (line, row) => {
      if (row >= 17 && row <= 20) line[26] = 'B'
    }),
  )
  walkTo(run, 18)
  frame(run, [], ['x'])
  assert.ok(run.heldFruit)
  walkTo(run, 23)
  settle(run, 25)
  frame(run, ['down'], ['x'])
  settle(run)
  const fruit = run.fruits[0]!
  assert.equal(fruit.state, 'resting')
  assert.ok(
    Math.abs(fruit.x - (run.hero.x + TILE * 0.75)) < 2,
    'Down+X sets it just ahead of her feet',
  )
  walkTo(run, 22)
  frame(run, ['right'])
  settle(run, 10)
  assert.equal(run.facing, 1)
  frame(run, [], ['x'])
  assert.ok(run.heldFruit)
  walkTo(run, 25)
  settle(run, 25)
  frame(run, [], ['x'])
  settle(run)
  assert.equal(fruit.state, 'resting')
  assert.ok(fruit.x < 26 * TILE, 'the wall stops the toss on her side')
  assert.equal(fruit.y, FLOOR)
}

// 5. A fruit at rest weighs a scale plate and lifts the sluice.
{
  const run = labRun(
    lab(8, (line, row) => {
      if (row >= 15 && row <= 20) line[SLUICE] = 'Z'
      if (row === 20) line[20] = '_'
    }),
  )
  assert.equal(run.plates[0]!.down, false)
  walkTo(run, 6)
  frame(run, [], ['x'])
  assert.ok(run.heldFruit)
  assert.equal(run.plates[0]!.down, false, 'a held fruit weighs nothing')
  walkTo(run, 19)
  settle(run, 25)
  frame(run, ['down'], ['x'])
  settle(run, 20)
  assert.equal(run.plates[0]!.down, true, 'the fruit holds the plate down')
  assert.equal(run.sluiceOpen, true)
  assert.equal(run.solidAt(SLUICE, 20), 0, 'the sluice lifts')
  for (let i = 0; i < 240; i++) frame(run, ['right'])
  assert.ok(run.hero.x > (SLUICE + 1) * TILE, 'she walks on through')
  assert.equal(run.sluiceOpen, true, 'the fruit keeps it open behind her')
}

// 6. A fruit tossed down a pit grows back where it started.
{
  const run = labRun(
    lab(8, (line, row) => {
      if (row >= 21) for (let col = 16; col <= 20; col++) line[col] = '.'
    }),
  )
  walkTo(run, 6)
  frame(run, [], ['x'])
  walkTo(run, 13)
  settle(run, 25)
  frame(run, [], ['x'])
  settle(run, 120)
  const fruit = run.fruits[0]!
  assert.equal(fruit.state, 'resting', 'the lost fruit is back')
  assert.equal(fruit.x, 8 * TILE + TILE / 2)
  assert.equal(fruit.y, FLOOR)
}

// 7. A hit loosens her grip: the fruit drops where she is.
{
  const run = labRun(lab(8))
  walkTo(run, 6)
  frame(run, [], ['x'])
  assert.ok(run.heldFruit)
  ;(run as unknown as { hurt(dir: number): void }).hurt(1)
  assert.equal(run.heldFruit, null)
  settle(run, 120)
  assert.equal(run.fruits[0]!.state, 'resting')
  assert.equal(run.fruits[0]!.y, FLOOR)
}

// 8. Rootcellar: a solo player carries the tunnel's fruit onto the plate.
{
  const rootcellar = CAMPAIGN.find((stage) => stage.code === '3-2')!
  const run = labRun(rootcellar)
  walkTo(run, 9)
  frame(run, [], ['down'])
  assert.ok(run.activePipeRoom)
  assert.equal(
    run.fruits.filter(
      (fruit) => !fruit.lantern && fruit.homeX < ROOTCELLAR.spine * TILE,
    ).length,
    1,
    'one springfruit in the spine (the cellars grow their own)',
  )
  assert.equal(run.solidAt(78, 7), SOLID_SLUICE)
  walkTo(run, 66)
  frame(run, [], ['x'])
  assert.ok(run.heldFruit, 'she lifts the tunnel fruit')
  walkTo(run, 69)
  settle(run, 25)
  frame(run, ['down'], ['x'])
  settle(run, 20)
  assert.equal(run.plates[0]!.down, true)
  assert.equal(run.sluiceOpen, true)
  const before = run.tokens
  walkTo(run, 84)
  assert.equal(run.tokens, before + 2, 'the opened route reaches both tokens')
  walkTo(run, 65)
  frame(run, [], ['down'])
  assert.equal(run.activePipeRoom, undefined, 'she leaves safely')
  assert.equal(run.deaths, 0)
  assert.equal(run.hearts, 3)
}

// 9. Apricot Slope (3-1) keeps its promise: springfruit grows up the hillside,
// each resting on solid ground, and the checkpoint fruit bounces her onto the
// row-14 terrace that a plain jump from the same spot cannot reach.
{
  const apricot = CAMPAIGN.find((stage) => stage.code === '3-1')!
  const homes = parseStage(apricot)
    .spawns.filter(
      (spawn) => spawn.kind === 'springfruit' && spawn.col < APRICOT_CROWN.left,
    )
    .sort((a, b) => a.col - b.col)
  assert.deepEqual(
    homes.map((spawn) => spawn.col),
    [60, 116, 166, ...[66, 395, 525].map((col) => APRICOT_GROVE.start + col)],
    'three fruits on the hillside and three in the groves (the crown grows its own three)',
  )
  for (const { col, row } of homes)
    assert.equal(
      apricot.rows[row + 1]![col],
      '#',
      `fruit ${col} rests on ground`,
    )
  const climb = (bounce: boolean) => {
    const run = labRun(apricot)
    assert.equal(run.fruits.length, 9)
    if (!bounce) run.fruits.length = 0
    run.hero.x = 116 * TILE + TILE / 2
    run.hero.y = 17 * TILE - HERO_TALL - (bounce ? 48 : 0)
    run.hero.vx = 0
    run.hero.vy = 0
    run.ground = !bounce
    frame(run, ['a'], ['a'])
    for (let i = 0; i < 5; i++) frame(run, ['a'])
    for (let i = 0; i < 200; i++) frame(run, ['a', 'right'])
    assert.ok(run.ground, 'she lands')
    assert.equal(run.hearts, 3)
    return (run.hero.y + HERO_TALL) / TILE
  }
  assert.equal(climb(false), 16, 'a plain jump only tops the first step')
  assert.equal(climb(true), 14, 'the fruit bounce lands her on the terrace')
}

// 10. Apricot Slope's hollow trunk is a sealed optional climb, with a
// canopy reward and a bidirectional pipe back to the main road.
{
  const apricot = CAMPAIGN.find((stage) => stage.code === '3-1')!
  const stage = parseStage(apricot)
  assert.equal(stage.doors.length, 6)
  const [entrance, trunk] = stage.doors
  assert.ok(entrance && trunk)
  assert.equal(entrance.col, 9)
  assert.equal(trunk.col, 32)
  assert.equal(trunk.row, 12)
  const rooms = enclosedPipeRooms(stage)
  assert.equal(rooms.length, 3)

  const run = labRun(apricot)
  walkTo(run, entrance.col)
  frame(run, [], ['down'])
  assert.equal(run.hero.x, trunk.col * TILE + TILE / 2)
  assert.deepEqual(run.activePipeRoom, rooms[0])
  for (let row = 4; row <= 11; row++)
    assert.equal(run.solidAt(42, row), SOLID_LADDER)

  walkTo(run, 42)
  frame(run, ['up'])
  assert.ok(run.climbing)
  for (let tick = 0; tick < 120 && run.climbing; tick++) frame(run, ['up'])
  assert.ok(run.ground)
  assert.equal(run.hero.y + HERO_TALL, 4 * TILE)
  const before = run.tokens
  walkTo(run, 48)
  assert.equal(run.tokens, before + 3, 'the canopy rewards the climb')

  walkTo(run, 42)
  frame(run, ['down'])
  assert.ok(run.climbing)
  for (let tick = 0; tick < 120 && run.climbing; tick++) frame(run, ['down'])
  assert.ok(run.ground)
  assert.equal(run.hero.y + HERO_TALL, 12 * TILE)
  walkTo(run, trunk.col)
  frame(run, [], ['down'])
  assert.equal(run.hero.x, entrance.col * TILE + TILE / 2)
  assert.equal(run.activePipeRoom, undefined)
  assert.equal(run.deaths, 0)

  frame(run, [], ['down'])
  walkTo(run, 42)
  frame(run, ['up'])
  for (let tick = 0; tick < 120 && run.climbing; tick++) frame(run, ['up'])
  walkTo(run, 48)
  assert.equal(run.tokens, before + 3, 'the reward cannot be farmed')
}

console.log('save-the-plumber springfruit ok')

/** Harvest Wind: activate a rolling fruit wave, bounce, claim and restore. */
{
  const apricot = CAMPAIGN.find((stage) => stage.code === '3-1')!
  const wind = apricot.wildwater!
  assert.equal(wind.name, 'Harvest Wind')
  const run = labRun(apricot)
  const ordinarySprings = run.springs.length
  walkTo(run, 12)
  frame(run, [], ['down'])
  assert.ok(run.activePipeRoom)
  assert.equal(run.hero.x, 77 * TILE + TILE / 2)
  walkTo(run, wind.tap.col)
  frame(run, [], ['x'])
  assert.ok(run.wildwaterActive)
  assert.equal(run.springs.length, ordinarySprings + HARVEST_FRUIT)
  const wave = run.springs.filter((spring) => spring.harvest !== undefined)
  // Every fruit lets go at once: the whole canopy hangs on one row, spread
  // across the chute, above the slope.
  const canopyY = (wind.harvestWind!.top - HARVEST_CANOPY_ROWS) * TILE
  for (const fruit of wave) assert.equal(fruit.y, canopyY, 'one canopy row')
  const xs = wave.map((fruit) => fruit.x)
  assert.equal(new Set(xs).size, HARVEST_FRUIT, 'spread along the chute')
  const first = wave[0]!
  const initial = { x: first.x, y: first.y }
  settle(run, HARVEST_DROP_FRAMES / 2)
  for (const fruit of wave) {
    assert.ok(fruit.y > canopyY, 'every fruit is falling together')
    assert.equal(fruit.x, xs[wave.indexOf(fruit)], 'they drop straight down')
  }
  settle(run, HARVEST_DROP_FRAMES)
  assert.ok(first.x > initial.x, 'fruit rolls downhill')
  assert.ok(first.y > initial.y, 'fruit descends')
  // The avalanche keeps rolling: across a full period every fruit travels
  // the slope, hops on the way down and the slope never empties.
  let hopped = false
  for (let i = 0; i < HARVEST_PERIOD_FRAMES; i++) {
    const before = wave.map((fruit) => fruit.y)
    settle(run, 1)
    if (wave.some((fruit, k) => fruit.y < before[k]! && fruit.x > before[k]!))
      hopped = true
    const onSlope = wave.filter(
      (fruit) => fruit.x < (wind.harvestWind!.from + 12) * TILE,
    )
    assert.ok(onSlope.length > 0, 'the upper slope never empties')
  }
  assert.ok(hopped, 'fruit hops as it rolls downhill')
  assert.ok(!run.pearls.has('3-1'))
  const waitX = 96 * TILE + TILE / 2
  for (let i = 0; i < 800 && run.harvestBounces === 0; i++) {
    const error = waitX - run.hero.x - run.hero.vx * 5
    frame(run, error > 3 ? ['right'] : error < -3 ? ['left'] : [])
    assert.equal(run.mode, 'play')
  }
  assert.ok(run.harvestBounces > 0, 'rolling fruit launches the heroine')
  const pearlX = wind.pearl.col * TILE + TILE / 2
  for (let i = 0; i < 1600 && run.wildwaterActive; i++) {
    const error = pearlX - run.hero.x - run.hero.vx * 5
    frame(run, error > 3 ? ['right'] : error < -3 ? ['left'] : [])
    assert.equal(run.mode, 'play')
  }
  assert.ok(run.pearls.has('3-1'))
  assert.equal(run.wildwaterActive, false)
  assert.equal(run.springs.length, ordinarySprings)
  assert.equal(run.fruits.length, 9, 'the ordinary orchard fruit survives')
  assert.equal(run.deaths, 0)
}

/**
 * The picker's ladder (GEN2-WORLDS 3-1 mid): from the checkpoint she hops onto
 * the orchard step, climbs the rope ladder to a canopy shelf, picks its three
 * apricot tokens once, and walks off onto the hilltop without a hit.
 */
{
  const apricot = CAMPAIGN.find((stage) => stage.code === '3-1')!
  const LADDER = 120
  const SHELF = 6
  for (let row = SHELF; row <= 15; row++)
    assert.equal(apricot.rows[row]![LADDER], '|', `ladder rung ${row}`)
  assert.equal(
    apricot.rows[16]![114],
    'K',
    'the ladder stands at the checkpoint',
  )
  const run = labRun(apricot)
  for (let row = SHELF; row <= 15; row++)
    assert.equal(run.solidAt(LADDER, row), SOLID_LADDER)

  // Start on the checkpoint and hop up onto the orchard step.
  run.hero.x = 114 * TILE + TILE / 2
  run.hero.y = 17 * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  run.ground = true
  frame(run, ['right', 'a'], ['a'])
  for (let i = 0; i < 40; i++) frame(run, ['right', 'a'])
  walkTo(run, LADDER)
  assert.ok(run.ground)
  assert.equal(run.hero.y + HERO_TALL, 16 * TILE, 'she stands on the step')

  // A plain jump at the foot of the ladder never reaches the shelf.
  const jumpPeak = peakOfJump(run)
  assert.ok(jumpPeak > SHELF * TILE, 'the shelf is out of jump reach')
  settle(run)

  walkTo(run, LADDER)
  frame(run, ['up'])
  assert.ok(run.climbing, 'up grabs the picker ladder')
  for (let tick = 0; tick < 240 && run.climbing; tick++) frame(run, ['up'])
  assert.ok(run.ground)
  assert.equal(run.hero.y + HERO_TALL, SHELF * TILE, 'she tops the ladder')

  const before = run.tokens
  walkTo(run, LADDER + 5)
  assert.equal(run.tokens, before + 3, 'the canopy shelf holds three apricots')
  assert.equal(run.hero.y + HERO_TALL, SHELF * TILE)

  // Off the far end of the shelf she drops onto the hilltop.
  for (let i = 0; i < 120 && run.hero.x < 129 * TILE; i++) frame(run, ['right'])
  settle(run)
  assert.ok(run.ground)
  assert.equal(run.hero.y + HERO_TALL, 12 * TILE, 'she lands on the hilltop')

  // Climb again from the step: the apricots are not farmed on a second visit.
  const picked = run.tokens
  run.hero.x = LADDER * TILE + TILE / 2
  run.hero.y = 16 * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  settle(run, 10)
  frame(run, ['up'])
  assert.ok(run.climbing)
  for (let tick = 0; tick < 240 && run.climbing; tick++) frame(run, ['up'])
  assert.equal(run.hero.y + HERO_TALL, SHELF * TILE)
  walkTo(run, LADDER + 5)
  assert.equal(run.tokens, picked, 'the shelf apricots cannot be farmed')
  assert.equal(run.deaths, 0)
  assert.equal(run.hearts, 3)
}

console.log('save-the-plumber picker ladder ok')

/**
 * The canopy crown (GEN2-WORLDS 3-1 secret): from the hilltop stump pipe she
 * enters a sealed crown. Each branch is six tiles above the last, past a plain
 * jump but inside a fruit bounce. She throws the first fruit onto the floor
 * plate, carries a second up and sets it on the low branch's plate, then
 * carries the third up the two-fruit chain to the high plate. Only with all
 * three plates weighed does the sluice lift from the Gear's nook, so even a
 * high jump cannot skip the chain; the third fruit's bounce takes the Gear.
 */
{
  const crown = APRICOT_CROWN
  const apricot = CAMPAIGN.find((stage) => stage.code === '3-1')!
  assert.equal(apricot.canopyGear, true)
  const stage = parseStage(apricot)
  const gear = stage.spawns.find((spawn) => spawn.kind === 'gear')!
  assert.deepEqual({ col: gear.col, row: gear.row }, crown.gear)
  const rooms = enclosedPipeRooms(stage)
  const room = rooms.find((r) => r.left === crown.left * TILE)
  assert.ok(room, 'the canopy crown is a sealed pipe room')
  const stump = stage.doors.find(
    (door) => door.col === crown.entry.col && door.row === crown.entry.row,
  )!
  assert.ok(stump, 'a hilltop stump pipe leads to the crown')
  assert.deepEqual(stage.doors[stump.to], {
    ...crown.exit,
    to: stage.doors.indexOf(stump),
  })

  const run = labRun(apricot)
  const fruits = run.fruits.filter((fruit) => fruit.x > crown.left * TILE)
  assert.equal(fruits.length, 3, 'three springfruit grow in the crown')
  const [first, second, third] = fruits as [
    (typeof fruits)[0],
    (typeof fruits)[0],
    (typeof fruits)[0],
  ]
  const feetRow = () => (run.hero.y + HERO_TALL) / TILE
  const lift = (
    fruit: (typeof fruits)[0],
    from: number,
    face: ArcadeButton,
  ) => {
    walkTo(run, from)
    frame(run, [face])
    settle(run, 25)
    frame(run, [], ['x'])
    settle(run, 25)
    assert.equal(run.heldFruit, fruit)
  }
  const setDown = () => {
    frame(run, ['right'])
    settle(run, 10)
    frame(run, ['down'], ['x'])
    settle(run, 25)
    assert.equal(run.heldFruit, null)
  }
  /** Hop onto the floor pad and ride the chain, steering to each next fruit. */
  const climb = (pads: (typeof fruits)[0][]) => {
    walkTo(run, Math.floor(first.x / TILE) - 3)
    frame(run, ['right', 'a'], ['a'])
    for (let i = 0; i < 8; i++) frame(run, ['right', 'a'])
    let bounces = 0
    let prevVy = run.hero.vy
    for (let i = 0; i < 300; i++) {
      const target = pads[Math.min(bounces, pads.length - 1)]!.x
      const gap = target - run.hero.x
      frame(run, Math.abs(gap) < 2.4 ? [] : [gap > 0 ? 'right' : 'left'])
      if (run.hero.vy < -11 && prevVy >= 0) bounces++
      prevVy = run.hero.vy
      if (i > 20 && run.ground) break
    }
    return bounces
  }

  // Stand on the hilltop stump (the main road passes it) and press down.
  run.hero.x = crown.entry.col * TILE + TILE / 2
  run.hero.y = crown.entry.row * TILE - HERO_TALL
  run.hero.vx = run.hero.vy = 0
  settle(run, 10)
  assert.ok(run.ground, 'she stands on the stump pipe')
  frame(run, [], ['down'])
  assert.equal(run.hero.x, crown.exit.col * TILE + TILE / 2)
  assert.deepEqual(run.activePipeRoom, room)
  settle(run, 20)

  // A plain jump on the crown floor never reaches the low branch.
  frame(run, ['a'], ['a'])
  let plainApex = feetRow()
  for (let i = 0; i < 90; i++) {
    frame(run, ['a'])
    plainApex = Math.min(plainApex, feetRow())
  }
  assert.ok(
    plainApex > crown.low.row + 0.5,
    `a plain jump tops out at row ${plainApex.toFixed(2)}`,
  )

  assert.equal(run.plates.length, 3, 'three plates climb the crown')
  assert.equal(run.sluiceOpen, false, 'the Gear starts sealed')
  for (const z of crown.sluice)
    assert.equal(run.solidAt(z.col, z.row), SOLID_SLUICE)
  const platesDown = () => run.plates.filter((plate) => plate.down).length
  const [firstFruitCol, , thirdFruitCol] = crown.fruits
  assert.ok(typeof firstFruitCol === 'number', 'the first fruit has a column')
  assert.ok(typeof thirdFruitCol === 'number', 'the third fruit has a column')

  // 1. Throw the first fruit east: it lands on the floor plate.
  lift(first, firstFruitCol - 1, 'right')
  frame(run, [], ['x'])
  settle(run, 60)
  assert.equal(first.state, 'resting')
  assert.equal(first.y, crown.floor * TILE)
  const firstCol = Math.floor(first.x / TILE)
  assert.ok(
    firstCol >= crown.low.from && firstCol <= crown.low.to,
    `the thrown fruit rests under the low branch (col ${firstCol})`,
  )
  assert.equal(platesDown(), 1, 'the thrown fruit weighs the floor plate')

  // 2. Carry the second up on the first bounce and set it on the low branch.
  lift(second, firstFruitCol, 'right')
  assert.equal(climb([first]), 1)
  assert.equal(feetRow(), crown.low.row, 'one bounce lands on the low branch')
  setDown()
  assert.equal(second.state, 'resting')
  assert.equal(second.y, crown.low.row * TILE, 'the fruit sits on the branch')
  assert.equal(platesDown(), 2, 'the low plate is down')
  assert.equal(run.sluiceOpen, false, 'two plates keep the sluice shut')

  // 3. Drop back down for the third, bounce the chain to the high branch.
  for (let i = 0; i < 200; i++) {
    frame(run, ['left'])
    if (run.ground && feetRow() === crown.floor) break
  }
  settle(run, 20)
  assert.equal(feetRow(), crown.floor)
  lift(third, thirdFruitCol + 1, 'left')
  assert.equal(climb([first, second]), 2)
  assert.equal(feetRow(), crown.high.row, 'two bounces reach the high branch')
  assert.equal(run.gear?.taken, false)

  // Two fruits are not enough: the nook is still sealed from the high branch.
  {
    frame(run, ['a'], ['a'])
    for (let i = 0; i < 70 && !run.gear?.taken; i++) frame(run, ['a'])
    assert.equal(run.gear?.taken, false, 'two fruits leave the Gear sealed')
    settle(run, 40)
    assert.equal(feetRow(), crown.high.row, 'she lands back on the branch')
  }

  // 4. Set the third fruit on the high branch; its bounce takes the Gear.
  setDown()
  assert.equal(third.y, crown.high.row * TILE)
  assert.equal(platesDown(), 3, 'all three plates hold a fruit')
  assert.equal(run.sluiceOpen, true, 'the nook sluice lifts')
  // Hop onto the fruit, then steer under the Gear on the way up.
  const gearX = crown.gear.col * TILE + TILE / 2
  frame(run, ['right'], ['a'])
  for (let i = 0; i < 120 && !run.gear?.taken; i++) {
    const target = run.hero.vy < -4 ? gearX : third.x
    const gap = target - run.hero.x
    frame(run, Math.abs(gap) < 2.4 ? [] : [gap > 0 ? 'right' : 'left'])
  }
  assert.equal(run.gear?.taken, true, 'the third springfruit reaches the Gear')
  settle(run, 120)
  assert.equal(run.deaths, 0)
  assert.equal(run.hearts, 3)

  // The crown pipe returns her to the hilltop stump.
  walkTo(run, crown.exit.col)
  frame(run, [], ['down'])
  assert.equal(run.hero.x, crown.entry.col * TILE + TILE / 2)
  assert.equal(run.activePipeRoom, undefined)
}

console.log('save-the-plumber canopy crown ok')
