// Save the Plumber Gen-2 4-3 Cottongear Coaster (conductor save-the-plumber
// t-050), first slice: the coaster yard east of the Gen-1 spine (stage code
// 4-2, map node 4-3). Ballast Boots wait on a prize shelf. The Cotton Line's
// fork is weighed: a booted rider sends the car down the lower track through
// the roofed maintenance tunnel, a light car climbs to the broken loop, and a
// jump at the apex reaches the snapped rail holding the Golden Gear.
// Cottongear Station is the mid checkpoint, and the Sugar Line runs on to the
// goal valve. Every beat is driven by real held inputs through run.update();
// the map entry is a real A press.
import assert from 'node:assert/strict'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import {
  CAMPAIGN,
  COTTONGEAR_ACTS,
  COTTONGEAR_ACT_WIDTH,
  COTTONGEAR_APPROACH_START,
  COTTONGEAR_FORK_SNAGS,
  COTTONGEAR_FORK_TEST,
  COTTONGEAR_GOAL,
  COTTONGEAR_LINE,
  COTTONGEAR_LOOP,
  COTTONGEAR_SHELF,
  COTTONGEAR_SPINE,
  COTTONGEAR_SPUN_SUGAR,
  COTTONGEAR_STATION,
  COTTONGEAR_SUGAR_LINE,
  COTTONGEAR_TUNNEL,
  SOLID_LEDGE,
  TILE,
  optionalCourseAtNode,
  parseStage,
  type StageDef,
} from '../arcade/games/savePlumberLevels'
import { nodeReachable, stageNode } from '../arcade/games/savePlumberOverworld'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { measureClearTime } from './reportSavePlumberClearTimes'
import {
  feetRow,
  frame,
  heroCol,
  jumpTo,
  pilotUntil,
  walkTo,
} from './savePlumberCanopiesRoute'

const modeOf = (run: PlumberRun): string => run.mode
const def = CAMPAIGN.find((course) => course.code === '4-2')!
const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}

// Wiring: the Gen-1 code 4-2 is the spine of node 4-3, and no separate
// node course replaces it.
assert.equal(def.name, 'Cottongear Coaster')
assert.equal(stageNode('4-2')?.id, '4-3')
assert.equal(optionalCourseAtNode('4-3'), undefined)
assert.deepEqual(def.autoScroll, { from: 310, to: 364, speed: 1.15 })
assert.deepEqual(def.cartLines, [COTTONGEAR_LINE, COTTONGEAR_SUGAR_LINE])
assert.equal(COTTONGEAR_LINE.switch?.weighed, true)
assert.equal(COTTONGEAR_LINE.switch?.lever, undefined, 'no lever: weight')

// Layout: one Gear (moved to the broken loop), one goal past the yard, the
// Gen-1 pennants kept and the station's pennant added.
const stage = parseStage(def)
const at = (col: number, row: number) => stage.solid[row * stage.cols + col]
const spawns = (kind: string) =>
  stage.spawns.filter((spawn) => spawn.kind === kind)
assert.equal(def.rows[0]!.length, COTTONGEAR_SPINE + 330)
assert.deepEqual(
  spawns('gear').map((s) => [s.col, s.row]),
  [[COTTONGEAR_LOOP.gear.col, COTTONGEAR_LOOP.gear.row]],
)
assert.deepEqual(
  spawns('goal').map((s) => [s.col, s.row]),
  [[COTTONGEAR_GOAL.col, COTTONGEAR_GOAL.row]],
)
assert.deepEqual(
  spawns('checkpoint')
    .map((s) => s.col)
    .sort((a, b) => a - b),
  [
    99,
    309,
    COTTONGEAR_APPROACH_START + COTTONGEAR_ACT_WIDTH + 104,
    COTTONGEAR_APPROACH_START + 3 * COTTONGEAR_ACT_WIDTH + 104,
    COTTONGEAR_STATION.checkpoint.col,
  ],
)
assert.deepEqual(
  spawns('power-ballast').map((s) => [s.col, s.row]),
  [
    [COTTONGEAR_SHELF.boots.col, COTTONGEAR_SHELF.boots.row],
    [COTTONGEAR_STATION.boots.col, COTTONGEAR_STATION.boots.row],
  ],
)
// The five themed maintenance sections form a connected approach, with
// two new checkpoints and actual open bridge gaps, not added wait timers.
assert.equal(
  COTTONGEAR_SPINE,
  COTTONGEAR_APPROACH_START + COTTONGEAR_ACTS.length * COTTONGEAR_ACT_WIDTH,
)
for (const [i, act] of COTTONGEAR_ACTS.entries()) {
  const start = COTTONGEAR_APPROACH_START + i * COTTONGEAR_ACT_WIDTH
  assert.ok(at(start, 21), act.name + ': entrance')
  assert.ok(at(start + COTTONGEAR_ACT_WIDTH - 1, 21), act.name + ': exit')
  assert.ok(
    stage.spawns.some(
      (s) =>
        s.col === start + 96 &&
        [
          'rivet-roller',
          'gasket-golem',
          'umbrella-mite',
          'paper-kite',
        ].includes(s.kind),
    ),
    act.name + ': enemy',
  )
  if ('pits' in act)
    for (const col of act.pits)
      for (let row = 21; row < 24; row++)
        assert.equal(at(start + col, row), 0, act.name + ': open gap')
}

// The five-fork Test: five weighed forks on the Sugar Line, each with one
// snag on the track its sign does not point at.
const test = COTTONGEAR_FORK_TEST
assert.equal(COTTONGEAR_SUGAR_LINE.forks?.length, 5)
assert.equal(COTTONGEAR_SUGAR_LINE.switch, undefined)
assert.ok(COTTONGEAR_SUGAR_LINE.speed > COTTONGEAR_LINE.speed, 'at speed')
assert.deepEqual(def.snags, [...COTTONGEAR_FORK_SNAGS])
COTTONGEAR_SUGAR_LINE.forks!.forEach((fork, i) => {
  assert.equal(fork.rails[0]!.col, test.forks[i])
  assert.equal(fork.rails[0]!.row, test.line)
  assert.ok(fork.rails.some((point) => point.row === test.low))
  const snags = COTTONGEAR_FORK_SNAGS.filter(
    (snag) =>
      snag.col > fork.rails[0]!.col && snag.col < fork.rails.at(-1)!.col,
  )
  assert.equal(snags.length, 1, `one snag at fork ${i}`)
  assert.equal(snags[0]!.fork === i, !test.heavy[i], `fork ${i} snag side`)
})
assert.ok(test.heavy.includes(true) && test.heavy.includes(false))
assert.equal(at(COTTONGEAR_SHELF.from, COTTONGEAR_SHELF.row), SOLID_LEDGE)
for (const row of COTTONGEAR_TUNNEL.roof)
  assert.ok(at(COTTONGEAR_TUNNEL.from + 10, row), 'the tunnel has a roof')
assert.equal(
  at(COTTONGEAR_LOOP.ledge.from, COTTONGEAR_LOOP.ledge.row),
  SOLID_LEDGE,
)
assert.equal(at(COTTONGEAR_LINE.rails[0]!.col + 20, 22), 0, 'open air')

// Real-input runs start at the yard gate; the Gen-1 spine is unchanged.
const yard: StageDef = {
  ...def,
  autoScroll: undefined,
  rows: def.rows.map((line, row) => {
    const cleared = line.replace('@', '.')
    if (row !== 20) return cleared
    const col = COTTONGEAR_SPINE + 2
    return cleared.slice(0, col) + '@' + cleared.slice(col + 1)
  }),
}

function freshRun() {
  const run = new PlumberRun(options, { customLevel: yard })
  for (let i = 0; i < 70; i++) run.update(emptyInput())
  assert.equal(run.mode, 'play')
  assert.ok(Math.abs(heroCol(run) - (COTTONGEAR_SPINE + 2.5)) < 1)
  return run
}

/** A run that starts on Cottongear Station's platform (optionally bootless). */
function stationRun(boots = true) {
  const col = COTTONGEAR_STATION.from + 2
  const level: StageDef = {
    ...yard,
    rows: yard.rows.map((line, row) => {
      let out = line.replace('@', '.')
      if (row === 20) out = out.slice(0, col) + '@' + out.slice(col + 1)
      if (!boots && row === COTTONGEAR_STATION.boots.row) {
        const at = COTTONGEAR_STATION.boots.col
        out = out.slice(0, at) + '.' + out.slice(at + 1)
      }
      return out
    }),
  }
  const run = new PlumberRun(options, { customLevel: level })
  for (let i = 0; i < 70; i++) run.update(emptyInput())
  assert.equal(run.mode, 'play')
  assert.ok(Math.abs(heroCol(run) - (col + 0.5)) < 1)
  return run
}

/**
 * Board the Sugar Line and ride the five-fork Test: before each fork whose
 * `plan` entry is false (light), jump so she is in the air as the car
 * reaches it; otherwise sit aboard. Stops once `forks` forks are decided
 * and passed, she leaves the car, or the car stops.
 */
function forkTest(run: PlumberRun, plan: readonly boolean[], forks = 5) {
  const cart = run.orchardCarts[1]!
  walkTo(run, cart.deck.x / TILE + 1.5)
  assert.equal(run.riding, cart.deck, 'aboard the Sugar Line')
  const stats = { hits: 0, minFeet: 99, maxLowFeet: 0, routes: [] as boolean[] }
  const lastFork = COTTONGEAR_SUGAR_LINE.forks![forks - 1]!.rails
  const doneCol = lastFork.at(-1)!.col
  let hold = 0
  let immune = run.immune
  for (let i = 0; i < 6000 && run.mode === 'play'; i++) {
    const center = (cart.deck.x + cart.deck.w / 2) / TILE
    if (cart.deck.x >= cart.endX || center > doneCol) break
    if (run.riding !== cart.deck && run.ground) break
    const held: ArcadeButton[] = []
    const pressed: ArcadeButton[] = []
    const mid = cart.deck.x + cart.deck.w / 2
    if (run.hero.x < mid - 3) held.push('right')
    else if (run.hero.x > mid + 3) held.push('left')
    const next = cart.forkRoutes.findIndex((route) => route === null)
    if (next >= 0 && next < plan.length && !plan[next]) {
      const fork = COTTONGEAR_FORK_TEST.forks[next]!
      if (run.riding === cart.deck && center >= fork - 0.6 && center < fork) {
        pressed.push('a')
        hold = 10
      }
    }
    if (hold > 0) {
      held.push('a')
      hold--
    }
    frame(run, held, pressed)
    if (run.immune > immune) stats.hits++
    immune = run.immune
    if (run.riding === cart.deck) {
      stats.minFeet = Math.min(stats.minFeet, feetRow(run))
      stats.maxLowFeet = Math.max(stats.maxLowFeet, feetRow(run))
    }
  }
  stats.routes = cart.forkRoutes.slice(0, forks).map((route) => route === true)
  if (run.riding === cart.deck && run.mode === 'play') {
    for (let i = 0; i < 2000 && cart.deck.x < cart.endX; i++)
      frame(run, run.hero.x < cart.deck.x + 6 ? ['right'] : [])
    walkTo(run, cart.endX / TILE + 5)
  }
  return stats
}

/**
 * Board line `index`'s waiting cart and ride it to its end station, keeping
 * to the deck's middle; `leap` may press A once on the way.
 */
function ride(run: PlumberRun, index: number, leap?: (col: number) => boolean) {
  const cart = run.orchardCarts[index]!
  walkTo(run, cart.deck.x / TILE + 1.5)
  assert.equal(run.riding, cart.deck, `aboard cart ${index}`)
  const stats = { minFeet: 99, lowestCol: 0, leapt: false, ticks: 0 }
  let hold = 0
  for (let i = 0; i < 4000 && run.mode === 'play'; i++) {
    const held: ArcadeButton[] = []
    const pressed: ArcadeButton[] = []
    if (run.riding !== cart.deck && run.ground) break
    if (run.riding === cart.deck && cart.deck.x >= cart.endX) break
    if (run.riding === cart.deck) {
      const center = cart.deck.x + cart.deck.w / 2
      if (run.hero.x < center - 3) held.push('right')
      else if (run.hero.x > center + 3) held.push('left')
      if (!stats.leapt && leap?.(heroCol(run))) {
        pressed.push('a')
        hold = 18
        stats.leapt = true
      }
    } else if (stats.leapt) held.push('right')
    if (hold > 0) {
      held.push('a')
      hold--
    }
    frame(run, held, pressed)
    stats.ticks++
    if (run.riding === cart.deck)
      stats.minFeet = Math.min(stats.minFeet, feetRow(run))
  }
  // Step off the stopped car onto its end platform.
  if (run.riding === cart.deck) walkTo(run, cart.endX / TILE + 5)
  return { cart, ...stats }
}

const station = COTTONGEAR_STATION

// 1. Heavy: the shelf boots weigh the car onto the lower track, through the
//    maintenance tunnel and into Cottongear Station.
{
  const run = freshRun()
  walkTo(run, COTTONGEAR_SHELF.from - 3)
  assert.ok(
    jumpTo(run, COTTONGEAR_SHELF.boots.col + 0.5, COTTONGEAR_SHELF.row),
    'up onto the prize shelf',
  )
  assert.equal(run.power, 'ballast', 'Ballast Boots from the prize shelf')
  const tokens = run.tokens
  const lives = run.lives
  const trip = ride(run, 0)
  assert.equal(run.mode, 'play')
  assert.equal(trip.cart.lower, true, 'the booted car takes the lower track')
  assert.ok(run.tokens - tokens >= COTTONGEAR_TUNNEL.tokens.length)
  assert.ok(run.lives >= lives)
  assert.ok(trip.minFeet >= 15, 'never climbs to the broken loop')
  assert.ok(heroCol(run) >= station.from && heroCol(run) <= station.to)
  assert.ok(!run.gears.has(def.code), 'no Gear on the lower track')
  walkTo(run, station.checkpoint.col + 2)
  assert.ok(
    Math.abs(run.checkpoint.x - station.checkpoint.col * TILE) < 2 * TILE,
    'Cottongear Station pennant reached',
  )
}

// 2. Light: without the boots the car climbs to the apex; staying aboard
//    misses the Gear but still arrives at the station.
{
  const run = freshRun()
  const trip = ride(run, 0)
  assert.equal(run.mode, 'play')
  assert.equal(run.power, null, 'walked under the shelf')
  assert.equal(trip.cart.lower, false, 'the light car stays on the line')
  assert.ok(trip.minFeet <= 8, 'rides over the broken loop apex')
  assert.ok(heroCol(run) >= station.from)
  assert.ok(!run.gears.has(def.code))
}

// 3. The Gear: a jump from the light car at the apex lands on the broken
//    rail, which runs past the Golden Gear and drops her at the station.
//    Then the Sugar Line and a walk to the goal valve clear the course.
{
  const run = freshRun()
  const window = COTTONGEAR_LOOP.window
  const trip = ride(run, 0, (col) => col >= window.from + 2 && col < window.to)
  assert.ok(trip.leapt)
  assert.equal(feetRow(run), COTTONGEAR_LOOP.ledge.row, 'on the broken rail')
  for (let i = 0; i < 30; i++) frame(run, ['right'])
  assert.ok(run.gears.has(def.code), 'the Golden Gear at the loop apex')
  walkTo(run, COTTONGEAR_LOOP.ledge.to + 3)
  for (let i = 0; i < 90 && !run.ground; i++) frame(run)
  assert.equal(run.mode, 'play')
  assert.equal(feetRow(run), 21, 'dropped onto the station platform')
  walkTo(run, station.boots.col + 0.5)
  assert.equal(run.power, 'ballast', 'station boots for the Test')
  const sugar = forkTest(run, test.heavy)
  assert.equal(run.mode, 'play')
  assert.equal(sugar.hits, 0, 'all five forks read and taken clean')
  assert.deepEqual(sugar.routes, [...test.heavy], 'heavy low, light high')
  assert.ok(sugar.minFeet <= test.line, 'the Sugar Line climbs')
  assert.ok(sugar.maxLowFeet >= test.low, 'and drops onto the lower tracks')
  for (let i = 0; i < 1200 && modeOf(run) === 'play'; i++) frame(run, ['right'])
  assert.ok(run.cleared.includes(def.code), 'Cottongear Coaster cleared')
}

// 4. The Test punishes a wrong read: sitting heavy through a light fork
//    rolls her into its low bough (forks 0 heavy, 1 light).
{
  const run = stationRun()
  walkTo(run, station.boots.col + 0.5)
  assert.equal(run.power, 'ballast')
  const trip = forkTest(run, [true, true, true, true, true], 2)
  assert.equal(trip.routes[0], true)
  assert.equal(trip.routes[1], true, 'sat heavy: the low track')
  assert.ok(trip.hits >= 1, 'the bough on the lower track hits')
}

// 5. ...and without the boots, the first (heavy) fork keeps the car on the
//    line, under the hanging bough.
{
  const run = stationRun(false)
  assert.equal(run.power, null)
  const trip = forkTest(run, [true], 1)
  assert.equal(trip.routes[0], false, 'no boots: the car rides light')
  assert.ok(trip.hits >= 1, 'the hanging bough over the line hits')
}

// Spun Sugar replaces the five-fork rails with a genuine spring-cloud
// crossing. Each rebound is driven by ordinary directional input.
{
  const run = stationRun(false)
  const wild = COTTONGEAR_SPUN_SUGAR
  const sugar = run.orchardCarts[1]!
  assert.equal(def.wildwater, wild)
  walkTo(run, wild.tap.col + 0.5)
  frame(run, [], ['x'])
  assert.ok(run.wildwaterActive, 'turn the station Wild Tap')
  assert.ok(!run.platforms.includes(sugar.deck), 'the Sugar Line dissolves')
  assert.ok(run.platforms.includes(run.orchardCarts[0]!.deck))
  const clouds = run.springs.filter((spring) => spring.sugar)
  assert.equal(clouds.length, wild.spunSugar!.clouds.length)
  for (const [index, cloud] of clouds.entries()) {
    let bounced = false
    for (let tick = 0; tick < 140 && run.mode === 'play'; tick++) {
      const error = cloud.x - run.hero.x - run.hero.vx * 5
      frame(run, error > 3 ? ['right'] : error < -3 ? ['left'] : [])
      if (cloud.squash === 12 && run.hero.vy < 0) {
        bounced = true
        break
      }
    }
    assert.ok(bounced, 'bounced off cloud ' + index)
  }
  const pearlX = (wild.pearl.col + 0.5) * TILE
  for (let i = 0; i < 180 && run.mode === 'play' && run.wildwaterActive; i++) {
    const error = pearlX - run.hero.x - run.hero.vx * 5
    frame(run, error > 3 ? ['right'] : error < -3 ? ['left'] : [])
  }
  assert.ok(run.pearls.has(def.code), 'Spun Sugar Pearl collected')
  assert.equal(run.wildwaterActive, false)
  assert.ok(run.platforms.includes(sugar.deck), 'the Sugar Line returns')
  assert.ok(!run.springs.some((spring) => spring.sugar))
  for (let i = 0; i < 1200 && modeOf(run) === 'play'; i++) frame(run, ['right'])
  assert.ok(run.cleared.includes(def.code), 'clear after the cloud crossing')
  assert.equal(run.deaths, 0)
}

// Connected saved-adventure replay: real map entry, live foes and camera,
// full approach, weighed Cotton Line, five-fork Sugar Line and saved exit.
{
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: CAMPAIGN.findIndex((course) => course.code === '4-2'),
        node: '4-3',
        done: [
          '1-1',
          '1-2',
          '1-h',
          '1-3',
          '1-f',
          '1-4',
          '1-castle',
          '2-1',
          '2-3',
          '2-2',
          '2-h',
          '2-4',
          '2-f',
          '2-castle',
          '3-1',
          '3-2',
          '3-h',
          '3-3',
          '3-f',
          '3-4',
          '3-castle',
          '4-1',
          '4-2',
        ],
        score: 0,
        lives: 5,
        tokens: 0,
      },
    ],
  })
  const run = new PlumberRun({ ...options, resume: file })
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && modeOf(run) !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let t = 0; t < 240 && modeOf(run) !== 'play'; t++) frame(run)
  }
  assert.equal(run.mode, 'play')
  assert.equal(run.stage.code, def.code, 'node 4-3 plays Cottongear Coaster')
  assert.equal(run.orchardCarts.length, 2, 'both coaster cars wait')
  assert.equal(run.autopilot, false, 'real gameplay, not fixed pilot platforms')
  assert.ok(!nodeReachable('4-h', run.progress))
  const start = run.tick
  // The low tunnel slows crouch-walking into the patrolling foe. Take the
  // roof with ordinary jump and movement inputs before rejoining the pilot.
  const tunnel = COTTONGEAR_APPROACH_START + COTTONGEAR_ACT_WIDTH
  pilotUntil(run, () => run.ground && heroCol(run) >= tunnel + 6)
  assert.ok(jumpTo(run, tunnel + 12.5, 19), 'jump onto the grease tunnel roof')
  for (
    let i = 0;
    i < 100 && modeOf(run) === 'play' && heroCol(run) < tunnel + 22;
    i++
  ) {
    frame(run, ['right', 'b'])
  }
  assert.ok(heroCol(run) >= tunnel + 22, 'cleared the grease tunnel roof')
  pilotUntil(run, () => run.ground && heroCol(run) >= COTTONGEAR_SPINE + 2)
  assert.equal(run.mode, 'play', 'alive at the end of the connected approach')
  assert.ok(
    heroCol(run) >= COTTONGEAR_SPINE,
    'reached the yard without teleporting',
  )
  assert.ok(heroCol(run) < COTTONGEAR_SHELF.from, 'before the prize shelf')
  const checkpoint = COTTONGEAR_APPROACH_START + 3 * COTTONGEAR_ACT_WIDTH + 104
  assert.ok(Math.abs(run.checkpoint.x / TILE - checkpoint) < 2)
  walkTo(run, COTTONGEAR_SHELF.from - 3)
  assert.ok(jumpTo(run, COTTONGEAR_SHELF.boots.col + 0.5, COTTONGEAR_SHELF.row))
  assert.equal(run.power, 'ballast')
  const cotton = ride(run, 0)
  assert.equal(
    cotton.cart.lower,
    true,
    'weighed car takes the maintenance tunnel',
  )
  walkTo(run, station.checkpoint.col + 2)
  assert.ok(Math.abs(run.checkpoint.x / TILE - station.checkpoint.col) < 2)
  walkTo(run, station.boots.col + 0.5)
  assert.equal(run.power, 'ballast')
  const sugar = forkTest(run, test.heavy)
  assert.deepEqual(sugar.routes, [...test.heavy])
  assert.equal(sugar.hits, 0, 'all five forks read cleanly')
  for (let i = 0; i < 1200 && modeOf(run) === 'play'; i++) frame(run, ['right'])
  assert.equal(run.mode, 'clear')
  assert.ok(run.cleared.includes(def.code))
  const seconds = (run.tick - start) / 60
  for (let i = 0; i < 3000 && modeOf(run) !== 'map'; i++) frame(run)
  for (let i = 0; i < 240 && (run.mapWalk || run.mapRevealTimer); i++)
    frame(run)
  assert.equal(run.mode, 'map')
  assert.ok(run.done.has('4-3'), 'cleared map node, not Gen-1 stage code')
  assert.ok(nodeReachable('4-h', run.progress))
  const reloaded = new PlumberRun({
    ...options,
    resume: readPlumberFile(JSON.parse(JSON.stringify(run.save))),
  })
  frame(reloaded, [], ['start'])
  frame(reloaded, [], ['a'])
  assert.equal(reloaded.mode, 'map')
  assert.ok(reloaded.done.has('4-3'))
  assert.ok(nodeReachable('4-h', reloaded.progress))
  console.log(
    `4-3 connected real-input clear: ${seconds.toFixed(2)} s; ${run.deaths} deaths`,
  )
}

// The full cold-start expert route also reaches the goal at medium pacing.
{
  const result = measureClearTime(CAMPAIGN.indexOf(def))
  assert.ok(result.cleared, JSON.stringify(result))
  assert.ok(
    result.seconds >= 115 && result.seconds <= 205,
    JSON.stringify(result),
  )
  console.log(
    `Cottongear Coaster expert autopilot: ${result.seconds}s, ${result.deaths} deaths, ${result.cols} columns`,
  )
}

console.log('Save the Plumber Cottongear Coaster: all checks passed')
