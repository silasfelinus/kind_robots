// Save the Plumber 3-4 Windfall Ridge (conductor save-the-plumber t-045): the
// course at map node 3-4 (code 3-windfall; 3-4 stays the legacy castle). The
// world combined on orchard carts that run downhill through a storm: the
// ridge-top orchard on foot, a first cart through a lantern tunnel whose wall
// moss lanterns light each snag, past the broken trestle whose high track
// holds the Golden Gear, to the depot checkpoint; a second cart with a switch
// to a lower track under the orchard roots, then the dark-tunnel jump
// sequence (the Test) to the lower station and the walk to the goal. The
// depot's Wild Tap, Orchard Takes Flight, raises seed sails on the second
// cart for a flying ride to the Pearl. Every beat is driven by real inputs
// from the map node (pilot on foot, real cart controls aboard); no teleport,
// fixture or clear injection.
import assert from 'node:assert/strict'
import {
  HERO_TALL,
  PlumberRun,
  createSavePlumberPreview,
} from '../arcade/games/savePlumberPreview'
import {
  CAMPAIGN,
  GEAR_COURSE_CODES,
  TILE,
  WILDWATER_COURSE_CODES,
  WINDFALL_DEPOT,
  WINDFALL_DOWN_LINE,
  WINDFALL_FLIGHT,
  WINDFALL_GOAL,
  WINDFALL_LOWER_HEART,
  WINDFALL_LOWER_SNAGS,
  WINDFALL_LOWER_TOKENS,
  WINDFALL_NODE_ID,
  WINDFALL_RIDGE,
  WINDFALL_RIDGE_LINE,
  WINDFALL_SCONCES,
  WINDFALL_TEST_SNAGS,
  WINDFALL_TRESTLE,
  WINDFALL_TUNNELS,
  optionalCourse,
  optionalCourseAtNode,
  parseStage,
  railRowAt,
} from '../arcade/games/savePlumberLevels'
import {
  mapNode,
  nodeBuilt,
  nodeReachable,
  stageNode,
} from '../arcade/games/savePlumberOverworld'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import {
  driveWindfallRoute,
  driveWindfallUntil,
} from './savePlumberWindfallRoute'

const def = WINDFALL_RIDGE
const code = def.code
const worldOne = ['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle']
const worldTwo = ['2-1', '2-2', '2-3', '2-h', '2-4', '2-f', '2-castle']
const worldThree = ['3-1', '3-2', '3-h', '3-3', '3-f']
const before = [...worldOne, ...worldTwo, ...worldThree]

// The course is bound to map node 3-4 without taking the castle's code.
assert.equal(WINDFALL_NODE_ID, '3-4')
assert.equal(optionalCourse(code), def)
assert.equal(optionalCourseAtNode(WINDFALL_NODE_ID), def)
assert.equal(stageNode(code)?.id, WINDFALL_NODE_ID)
assert.equal(stageNode('3-4')?.id, '3-castle')
assert.ok(nodeBuilt(mapNode(WINDFALL_NODE_ID)))
assert.ok(GEAR_COURSE_CODES.includes(code))
assert.ok(WILDWATER_COURSE_CODES.includes(code))

// Authored spine.
const stage = parseStage(def)
const flat = def.rows.join('')
assert.equal(flat.split('@').length - 1, 1, 'one start')
assert.equal(flat.split('G').length - 1, 1, 'one goal')
assert.equal(flat.split('*').length - 1, 1, 'one Golden Gear')
assert.equal(flat.split('K').length - 1, 1, 'the depot checkpoint')
assert.equal(def.rows[WINDFALL_GOAL.row]![WINDFALL_GOAL.col], 'G')
assert.ok(stage.cols > 700, 'a long downhill run')
const solidAt = (col: number, row: number) =>
  stage.solid[row * stage.cols + col]
const lines = [WINDFALL_RIDGE_LINE, WINDFALL_DOWN_LINE]
assert.deepEqual(def.cartLines, lines)
for (const line of lines) {
  const first = line.rails[0]!
  const last = line.rails[line.rails.length - 1]!
  // Each cart waits beside station ground at deck height and stops beside
  // ground at the far end; rails run over open air in between.
  assert.ok(solidAt(first.col - 1, first.row), 'boarding platform')
  assert.ok(!solidAt(first.col - 1, first.row - 1))
  assert.ok(solidAt(last.col, last.row), 'end station ground')
  for (let col = first.col + 1; col < last.col - 3; col++)
    for (let row = Math.ceil(railRowAt(line.rails, col)); row < 24; row++)
      assert.ok(!solidAt(col, row), `no ground under the rails at ${col}`)
  assert.ok(last.row > first.row, 'downhill')
}
assert.ok(
  WINDFALL_DOWN_LINE.rails[0]!.row > WINDFALL_RIDGE_LINE.rails[0]!.row,
  'the second cart starts lower than the first',
)
assert.equal(WINDFALL_RIDGE_LINE.rails.at(-1)!.col, WINDFALL_DEPOT.from)
assert.equal(WINDFALL_DOWN_LINE.rails[0]!.col, WINDFALL_DEPOT.to + 1)
const depotK = WINDFALL_DEPOT.checkpoint
assert.equal(def.rows[depotK.row]![depotK.col], 'K')

// The lower track: a real branch off the second line that rejoins it.
const branch = WINDFALL_DOWN_LINE.switch!
const fork = branch.rails[0]!
const rejoin = branch.rails.at(-1)!
assert.equal(railRowAt(WINDFALL_DOWN_LINE.rails, fork.col), fork.row)
assert.equal(railRowAt(WINDFALL_DOWN_LINE.rails, rejoin.col), rejoin.row)
assert.ok(rejoin.col - fork.col > 60, 'a long lower track')
for (let col = fork.col + 8; col < rejoin.col - 12; col++)
  assert.ok(
    railRowAt(branch.rails, col) - railRowAt(WINDFALL_DOWN_LINE.rails, col) >=
      4,
    'the lower track runs well below the main line',
  )
const switchLever = branch.lever!
assert.ok(switchLever.col < fork.col && switchLever.col > WINDFALL_DEPOT.to)
for (const col of WINDFALL_LOWER_TOKENS) assert.equal(def.rows[20]![col], 'o')
assert.equal(def.rows[WINDFALL_LOWER_HEART.row]![WINDFALL_LOWER_HEART.col], '+')

// Lantern tunnels: rock overhead, a chasm under the rails, dark inside, and
// a wall moss lantern lighting every snag in the dark from the west.
for (const tunnel of WINDFALL_TUNNELS) {
  const rails = lines[tunnel.line]!.rails
  for (let col = tunnel.from; col <= tunnel.to; col++) {
    // At least six clear rows over the rails, rock just above them.
    const bore = Math.ceil(railRowAt(rails, col)) - 6
    for (let row = bore; row < 24; row++)
      assert.ok(!solidAt(col, row), `tunnel bore and chasm at ${col},${row}`)
    assert.ok(
      [bore - 3, bore - 2, bore - 1].some((row) => solidAt(col, row)),
      `tunnel roof at ${col}`,
    )
  }
  assert.ok(
    def.darkZones!.some(
      (zone) => zone.from <= tunnel.from && zone.to >= tunnel.to,
    ),
    'the tunnel is dark',
  )
}
const darkSnags = def.snags!.filter((snag) =>
  def.darkZones!.some((zone) => {
    const rails = snag.lower
      ? lines[snag.line]!.switch!.rails
      : lines[snag.line]!.rails
    const row = railRowAt(rails, snag.col)
    return (
      snag.col >= zone.from &&
      snag.col <= zone.to &&
      row - 1 >= zone.top &&
      row - 1 <= zone.bottom
    )
  }),
)
assert.ok(darkSnags.length >= 20, 'most snags wait in the dark')
for (const snag of darkSnags) {
  const rails = snag.lower
    ? lines[snag.line]!.switch!.rails
    : lines[snag.line]!.rails
  const deck = railRowAt(rails, snag.col + 0.5) * TILE
  const lit = WINDFALL_SCONCES.some((sconce) => {
    const dx = (snag.col - sconce.col) * TILE
    const dy = deck - 10 - (sconce.row * TILE + 8)
    return dx > 0 && Math.hypot(dx, dy) <= 64
  })
  assert.ok(lit, `a moss lantern lights the snag at ${snag.col}`)
}

// The Test: a long dark-tunnel jump sequence, mostly boughs to jump, with
// hanging boughs to duck read only by their lanterns.
const testTunnel = WINDFALL_TUNNELS[1]
assert.ok(WINDFALL_TEST_SNAGS.length >= 12)
assert.ok(
  WINDFALL_TEST_SNAGS.filter((snag) => snag.kind === 'bough').length >= 8,
)
assert.ok(WINDFALL_TEST_SNAGS.some((snag) => snag.kind === 'hanging'))
for (const snag of WINDFALL_TEST_SNAGS) {
  assert.equal(snag.line, 1)
  assert.ok(snag.col > testTunnel.from && snag.col < testTunnel.to)
}

// The broken trestle: a one-way high track whose snapped west end overhangs
// the first line, the Gear above it, out of plain reach. A full jump rises
// about 5.4 tiles; the rails come within 4.5 rows of the track only in the
// trestle window, and every standable static surface near it lies at least
// six rows lower.
const { ledge, gear, window: trestleWindow } = WINDFALL_TRESTLE
for (let col = ledge.from; col <= ledge.to; col++)
  assert.equal(def.rows[ledge.row]![col], '=', 'high track')
assert.equal(def.rows[ledge.row]![ledge.from - 1], '.', 'the broken end')
assert.equal(def.rows[gear.row]![gear.col], '*')
assert.equal(gear.row, ledge.row - 1)
// Rails more than six tiles west of the snapped end are out of a jump's
// sideways reach of it.
for (let col = ledge.from - 12; col <= ledge.to + 12; col++) {
  const rail = railRowAt(WINDFALL_RIDGE_LINE.rails, col)
  if (rail - ledge.row <= 4.5 && col >= ledge.from - 6)
    assert.ok(
      col >= trestleWindow.from && col <= trestleWindow.to + 1,
      `rails reach the trestle only in the window (${col})`,
    )
  for (let row = ledge.row + 1; row < 24; row++)
    if (solidAt(col, row) && !solidAt(col, row - 1))
      assert.ok(row - ledge.row >= 6, `ground at ${col},${row} is far below`)
}
for (let col = ledge.from; col <= ledge.to; col++)
  for (let row = 0; row < ledge.row; row++)
    assert.ok(!solidAt(col, row), 'open sky over the high track')

const options = (resume?: unknown) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  ...(resume ? { resume } : {}),
})
function press(run: PlumberRun, b: ArcadeButton) {
  const input = emptyInput()
  input.pressed[b] = true
  run.update(input)
}
function frame(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of [...held, ...pressed]) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
}

/** A save that has cleared 3-f stands on the 3-4 node and plays it. */
function enterFromNode(): PlumberRun {
  const run = createSavePlumberPreview(
    options({
      v: 3,
      active: 0,
      slots: [
        {
          heroine: 3,
          stage: CAMPAIGN.findIndex((course) => course.code === '3-3'),
          node: WINDFALL_NODE_ID,
          done: before,
          score: 0,
          lives: 5,
          tokens: 0,
        },
        null,
        null,
      ],
    }),
  ) as PlumberRun
  press(run, 'start')
  press(run, 'a')
  assert.equal(run.mode, 'map')
  assert.equal(run.mapNodeId, WINDFALL_NODE_ID)
  assert.ok(!nodeReachable('3-castle', run.progress), 'the castle waits')
  press(run, 'a')
  press(run, 'a')
  assert.equal(run.mode, 'play')
  assert.equal(run.stage.code, code)
  assert.equal(run.world, 3, 'World 3 palette, tiles and foes')
  return run
}

/** Watch every tick of a run: hits, darkness at each snag, cart rides. */
function watch(run: PlumberRun) {
  const record = {
    hits: 0,
    boughs: [] as { col: number; airborne: boolean; dark: boolean }[],
    hanging: [] as { col: number; ducking: boolean; dark: boolean }[],
    darkTicks: 0,
    rode: new Set<number>(),
    peakFlight: Infinity,
  }
  const crossed = new Set<object>()
  const update = run.update.bind(run)
  run.update = (input) => {
    // A hit (snag, cloud, gull or foe) restarts her mercy blink.
    const immune = run.immune
    const mode = run.mode
    update(input)
    if (mode === 'play' && run.immune > immune) record.hits++
    if (run.mode !== 'play') return
    if (run.darknessActive) record.darkTicks++
    run.orchardCarts.forEach((cart, i) => {
      if (run.riding === cart.deck) {
        record.rode.add(i)
        if (cart.flying)
          record.peakFlight = Math.min(record.peakFlight, cart.deck.y)
      }
    })
    for (const snag of run.cartSnags) {
      if (crossed.has(snag)) continue
      const box = run.snagBox(snag)
      const center = (box.x0 + box.x1) / 2
      const feet = run.hero.y + HERO_TALL
      if (Math.abs(run.hero.x - center) > 2) continue
      if (Math.abs(feet - box.y1) > 80) continue
      crossed.add(snag)
      const dark = run.darknessActive
      if (snag.kind === 'bough')
        record.boughs.push({ col: snag.col, airborne: feet <= box.y0, dark })
      else
        record.hanging.push({
          col: snag.col,
          ducking: run.heroTop >= box.y1,
          dark,
        })
    }
  }
  return record
}

// Main route from the node: the pilot crosses the ridge-top orchard, real
// cart controls ride both carts on the main line through both lantern
// tunnels and the Test, and the pilot walks from the lower station to the
// goal. Clean: no hits, no deaths.
const run = enterFromNode()
const seen = watch(run)
assert.equal(run.orchardCarts.length, 2)
for (const cart of run.orchardCarts) assert.equal(cart.launched, false)
assert.equal(run.darknessActive, false, 'storm light on the ridge')
const start = run.tick
const route = driveWindfallRoute(run)
assert.equal(
  run.mode,
  'clear',
  'cleared at col ' + Math.round(run.hero.x / TILE),
)
assert.equal(run.clearedExit, 'normal')
const seconds = (run.tick - start) / 60
assert.equal(run.deaths, 0)
assert.equal(seen.hits, 0, 'not one snag, gull or foe touched her')
assert.deepEqual([...seen.rode].sort(), [0, 1], 'rode both carts')
assert.ok(run.checkpoints[0]?.reached, 'reached the depot')
assert.ok(route.rideTicks > 60 * 80, 'most of the run is on the carts')
assert.ok(route.darkRideTicks > 60 * 20, 'long rides through dark tunnels')
assert.equal(route.rodeLower, false)
assert.ok(route.gullJumps >= 2, 'hopped the diving storm gulls')
const mainSnags = def.snags!.filter((snag) => !snag.lower)
assert.equal(seen.boughs.length + seen.hanging.length, mainSnags.length)
for (const bough of seen.boughs)
  assert.ok(bough.airborne, `jumped the bough at ${bough.col}`)
for (const hanging of seen.hanging)
  assert.ok(hanging.ducking, `ducked the hanging bough at ${hanging.col}`)
// The Test: every snag of the dark-tunnel sequence met in the dark.
for (const snag of WINDFALL_TEST_SNAGS) {
  const met = [...seen.boughs, ...seen.hanging].find((s) => s.col === snag.col)
  assert.ok(met?.dark, `the Test snag at ${snag.col} was met in the dark`)
}
assert.ok(seen.darkTicks > 60 * 20)
assert.ok(!run.gears.has(code), 'the Gear stays on the high track')
assert.ok(seconds >= 120 && seconds <= 150, `expert clear ${seconds}s`)
const tokens = run.tokens
for (let i = 0; i < 1200 && String(run.mode) !== 'map'; i++)
  run.update(emptyInput())
assert.equal(run.mode, 'map')
assert.ok(run.done.has(WINDFALL_NODE_ID))
assert.ok(nodeReachable('3-castle', run.progress), '3-4 opens the castle')
console.log(
  'Windfall Ridge (3-4) real-input clear:',
  JSON.stringify({
    seconds: Math.round(seconds * 10) / 10,
    deaths: run.deaths,
    hits: seen.hits,
    tokens,
    boughs: seen.boughs.length,
    ducked: seen.hanging.length,
    gullJumps: route.gullJumps,
    darkRideSeconds: Math.round(route.darkRideTicks / 6) / 10,
  }),
)

// Without the controls the snags bite: a rider who stands still on the first
// cart is swept off by the first bough over the open trestle and falls.
{
  const idle = enterFromNode()
  const watched = watch(idle)
  driveWindfallUntil(idle, () => idle.orchardCarts[0]!.launched)
  const firstBough = def.snags![0]!
  assert.equal(firstBough.kind, 'bough')
  for (let i = 0; i < 2000 && idle.mode === 'play'; i++) frame(idle)
  assert.equal(watched.hits, 1, 'the bough hit her')
  assert.equal(idle.mode, 'dying', 'knocked off the rails into the gorge')
  assert.ok(idle.hero.x < (firstBough.col + 3) * TILE)
}

// A hanging bough must be ducked: jumping it, or riding upright, hurts.
{
  const upright = enterFromNode()
  const watched = watch(upright)
  const hanging = def.snags!.find((snag) => snag.kind === 'hanging')!
  driveWindfallUntil(
    upright,
    () => upright.hero.x > (hanging.col - 4) * TILE && upright.riding !== null,
  )
  const hits = watched.hits
  for (let i = 0; i < 200 && upright.mode === 'play'; i++) {
    const cart = upright.orchardCarts[0]!
    const center = cart.deck.x + cart.deck.w / 2 - 4
    frame(upright, upright.hero.x < center - 3 ? ['right'] : [])
    if (upright.hero.x > (hanging.col + 2) * TILE) break
  }
  assert.equal(watched.hits, hits + 1, 'an upright rider meets the bough')
}

// Respawn: a rider who lets the Test's first bough take her falls into the
// chasm and wakes at the depot, the second cart back at its station. From
// there she rides again and clears.
{
  const fall = enterFromNode()
  const watched = watch(fall)
  driveWindfallUntil(
    fall,
    () => fall.hero.x > (testTunnel.from - 2) * TILE && fall.riding !== null,
  )
  assert.ok(fall.checkpoints[0]?.reached)
  const cart = fall.orchardCarts[1]!
  assert.ok(cart.launched)
  // She stands still on the deck and lets the cart carry her.
  for (let i = 0; i < 1500 && fall.mode === 'play'; i++) frame(fall)
  assert.equal(fall.mode, 'dying', 'the bough knocked her into the chasm')
  assert.ok(fall.hero.x < (WINDFALL_TEST_SNAGS[0]!.col + 3) * TILE)
  for (let i = 0; i < 200 && String(fall.mode) !== 'play'; i++)
    fall.update(emptyInput())
  assert.equal(fall.mode, 'play')
  assert.equal(fall.deaths, 1)
  assert.equal(
    Math.floor(fall.hero.x / TILE),
    depotK.col,
    'respawned at the depot',
  )
  const again = fall.orchardCarts[1]!
  assert.equal(again.launched, false, 'the second cart waits again')
  assert.equal(again.deck.x, WINDFALL_DOWN_LINE.rails[0]!.col * TILE)
  const hitsBefore = watched.hits
  driveWindfallRoute(fall)
  assert.equal(fall.mode, 'clear')
  assert.equal(fall.deaths, 1)
  assert.equal(watched.hits, hitsBefore)
  console.log('Windfall Ridge (3-4) respawn at the depot: OK')
}

// Sub: a jump from the second cart bonks the switch lever, the cart takes
// the lower track through the dark under the orchard roots (its tokens,
// heart and snags), rejoins the main line and rolls on into the Test.
{
  const sub = enterFromNode()
  const watched = watch(sub)
  const subRoute = driveWindfallRoute(sub, { lower: true })
  assert.equal(sub.mode, 'clear')
  assert.equal(sub.deaths, 0)
  assert.equal(watched.hits, 0)
  const cart = sub.orchardCarts[1]!
  assert.equal(cart.bonks, 1, 'one bonk threw the switch')
  assert.equal(cart.lower, true, 'took the lower track')
  assert.ok(subRoute.rodeLower)
  for (const snag of WINDFALL_LOWER_SNAGS) {
    const met = [...watched.boughs, ...watched.hanging].find(
      (s) => s.col === snag.col,
    )
    assert.ok(met?.dark, `met the lower-track snag at ${snag.col} in the dark`)
  }
  for (const bough of watched.boughs) assert.ok(bough.airborne)
  for (const hanging of watched.hanging) assert.ok(hanging.ducking)
  const trail = sub.tokensOnMap.filter(
    (token) =>
      token.y === 20 * TILE + 8 &&
      WINDFALL_LOWER_TOKENS.includes(Math.floor(token.x / TILE)),
  )
  assert.equal(trail.length, WINDFALL_LOWER_TOKENS.length)
  assert.ok(
    trail.every((token) => token.taken),
    'the whole lower-track token trail',
  )
  assert.ok(sub.tokens > tokens, 'the lower track pays better')
  console.log(
    'Windfall Ridge (3-4) lower track:',
    JSON.stringify({ tokens: sub.tokens, mainTokens: tokens }),
  )
}

// Without a bonk the cart keeps to the main line; a second bonk before the
// fork throws the switch back.
{
  const twice = enterFromNode()
  driveWindfallUntil(twice, () => twice.orchardCarts[1]!.launched)
  const cart = twice.orchardCarts[1]!
  const lever = branch.lever!
  const leverX = (lever.col + 0.5) * TILE
  let jumps = 0
  for (let i = 0; i < 2000 && cart.lower === null; i++) {
    // Stay under the flag while the deck passes beneath it (never off the
    // deck), and jump straight up into it twice.
    const deck = cart.deck
    const target = Math.max(deck.x + 12, Math.min(deck.x + deck.w - 12, leverX))
    const held: ArcadeButton[] = []
    if (twice.hero.x < target - 2) held.push('right')
    else if (twice.hero.x > target + 2) held.push('left')
    const pressed: ArcadeButton[] = []
    if (
      twice.riding === deck &&
      jumps < 2 &&
      !cart.leverRest &&
      Math.abs(leverX - twice.hero.x) < 6
    ) {
      pressed.push('a')
      jumps++
    }
    if (!twice.ground || pressed.length) held.push('a')
    frame(twice, held, pressed)
  }
  assert.equal(cart.bonks, 2, 'bonked the flag twice')
  assert.equal(cart.lower, false, 'thrown back: the main line')
  assert.equal(twice.deaths, 0)
}

// The secret: she leaps from the first cart in the broken-trestle window onto
// the high track, takes the Gear, drops to the depot and clears; the Gear is
// kept on the file.
{
  const secret = enterFromNode()
  const watched = watch(secret)
  const gearRoute = driveWindfallRoute(secret, { gear: true })
  assert.ok(gearRoute.trestleLanded, 'landed on the broken trestle')
  assert.ok(secret.gears.has(code), 'the Golden Gear by a leap from the cart')
  assert.equal(secret.mode, 'clear')
  assert.equal(secret.deaths, 0)
  assert.equal(watched.hits, 0)
  for (let i = 0; i < 1200 && String(secret.mode) !== 'map'; i++)
    secret.update(emptyInput())
  assert.ok(secret.done.has(WINDFALL_NODE_ID) && secret.gears.has(code))
  console.log('Windfall Ridge (3-4) broken-trestle Gear: OK')
}

// Out of plain reach: from the depot under the track's east end, a running
// full jump falls far short; and a leap from the cart after the window (the
// rails already dropping toward the depot) comes nowhere near the track.
{
  const reach = enterFromNode()
  driveWindfallUntil(reach, () => reach.checkpoints[0]?.reached === true)
  const under = (ledge.to - 1) * TILE
  for (let i = 0; i < 400 && Math.abs(reach.hero.x - under) > 2; i++)
    frame(reach, [reach.hero.x < under ? 'right' : 'left'])
  for (let i = 0; i < 20; i++) frame(reach)
  let peak = Infinity
  frame(reach, ['b', 'left', 'a'], ['a'])
  for (let i = 0; i < 80; i++) {
    frame(reach, ['b', 'left', 'a'])
    peak = Math.min(peak, reach.hero.y + HERO_TALL)
  }
  assert.ok(peak > (ledge.row + 2) * TILE, 'the depot is far below the track')
  assert.ok(!reach.gears.has(code))

  const late = enterFromNode()
  driveWindfallUntil(
    late,
    () => late.hero.x > (trestleWindow.to + 4) * TILE && late.riding !== null,
  )
  let top = Infinity
  frame(late, ['right', 'a'], ['a'])
  for (let i = 0; i < 60; i++) {
    frame(late, ['right', 'a'])
    top = Math.min(top, late.hero.y + HERO_TALL)
  }
  assert.ok(top > ledge.row * TILE, 'past the window the track is out of reach')
  assert.ok(!late.gears.has(code))
}

// Wildwater, Orchard Takes Flight: X turns the depot's Wild Tap; the second
// cart raises seed sails, lifts into the storm and floats east as a gentle
// flying ride. Ducking spills the sails to sink under the high thundercloud,
// letting go lifts her over the low ones, and a low pass takes the Pearl. The
// cart glides down to the lower station and she still clears.
{
  const flight = enterFromNode()
  const watched = watch(flight)
  const flightRoute = driveWindfallRoute(flight, { flight: true })
  assert.ok(flightRoute.tapped, 'turned the Wild Tap at the depot')
  const cart = flight.orchardCarts[1]!
  assert.equal(cart.flying, true, 'seed sails')
  assert.ok(flightRoute.flightTicks > 60 * 40, 'a long flying ride')
  const sails = WINDFALL_FLIGHT.sails
  assert.ok(
    watched.peakFlight <= sails.top * TILE,
    'floated up to the top of the band',
  )
  assert.ok(
    watched.peakFlight < WINDFALL_DOWN_LINE.rails[0]!.row * TILE - 160,
    'far above the rails',
  )
  assert.ok(flight.pearls.has(code), 'Orchard Takes Flight Pearl')
  assert.equal(flight.wildwaterActive, false, 'the Pearl ends Wildwater')
  assert.equal(flight.mode, 'clear')
  assert.equal(flight.deaths, 0)
  assert.equal(watched.hits, 0, 'steered clear of every storm cloud')
  assert.equal(cart.deck.x, cart.endX, 'the cart landed at the lower station')
  assert.equal(
    cart.deck.y,
    railRowAt(WINDFALL_DOWN_LINE.rails, cart.endX / TILE + 1.5) * TILE,
  )
  for (let i = 0; i < 1200 && String(flight.mode) !== 'map'; i++)
    flight.update(emptyInput())
  assert.ok(flight.pearls.has(code) && flight.done.has(WINDFALL_NODE_ID))
  console.log(
    'Windfall Ridge (3-4) Orchard Takes Flight:',
    JSON.stringify({
      flightSeconds: Math.round(flightRoute.flightTicks / 6) / 10,
    }),
  )
}

// The storm clouds are real: a flyer who never ducks drifts at the top of
// the band into the high thundercloud. Without Wildwater the cart keeps to
// its rails and there is no Pearl.
{
  const careless = enterFromNode()
  const watched = watch(careless)
  driveWindfallUntil(careless, () => careless.orchardCarts[1]!.launched, {
    flight: true,
  })
  const cart = careless.orchardCarts[1]!
  assert.ok(cart.flying)
  const high = WINDFALL_FLIGHT.sails.clouds.find((cloud) => cloud.top <= 3)!
  for (let i = 0; i < 6000 && careless.mode === 'play'; i++) {
    if (careless.hero.x > (high.col + 3) * TILE) break
    const center = cart.deck.x + cart.deck.w / 2 - 4
    frame(careless, careless.hero.x < center - 3 ? ['right'] : [])
  }
  assert.ok(watched.hits >= 1, 'the high thundercloud struck her')
  assert.ok(!careless.pearls.has(code))

  const dry = enterFromNode()
  driveWindfallUntil(dry, () => dry.orchardCarts[1]!.launched)
  assert.equal(dry.orchardCarts[1]!.flying, false)
  assert.equal(dry.stormClouds.length, 0)
}

// Boarding: the first cart waits until she stands on it, rolls downhill
// carrying her, and stops flush with the depot ground.
{
  const board = new PlumberRun(options(), { customLevel: def })
  const cart = board.orchardCarts[0]!
  const x = cart.deck.x
  for (let i = 0; i < 60; i++) frame(board)
  assert.equal(cart.launched, false)
  assert.equal(cart.deck.x, x)
  driveWindfallUntil(board, () => cart.launched)
  const boardY = cart.deck.y
  driveWindfallUntil(board, () => cart.deck.x >= cart.endX)
  assert.ok(board.riding === cart.deck, 'carried all the way')
  assert.ok(cart.deck.y - boardY >= 8 * TILE, 'nine rows downhill')
  assert.equal(cart.deck.x, cart.endX)
  assert.equal(cart.deck.y, WINDFALL_DEPOT.row * TILE, 'flush with the depot')
  assert.equal(board.mode, 'play')
}

console.log('Save the Plumber Windfall Ridge (3-4): OK')
